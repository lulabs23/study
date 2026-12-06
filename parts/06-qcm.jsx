
// ============================================================
// QCM
// ============================================================

const LETTRES = 'ABCDEFGHIJ';

// Lecture tolérante d'un QCM JSON (format { titre, matiere, questions: [{ enonce, propositions, reponses, explication, theme }] })
const extraireJSON = (texte) => {
  const t = String(texte || '').trim();
  const bloc = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const src = bloc ? bloc[1] : t;
  try { return JSON.parse(src); } catch { /* on tente d'isoler le JSON */ }
  const debut = src.search(/[[{]/);
  const fin = Math.max(src.lastIndexOf('}'), src.lastIndexOf(']'));
  if (debut >= 0 && fin > debut) return JSON.parse(src.slice(debut, fin + 1));
  throw new Error('JSON illisible');
};

const normaliserQuestion = (x) => {
  const enonce = String(x.enonce ?? x['énoncé'] ?? x.question ?? x.intitule ?? x.texte ?? x.text ?? '').trim();
  let props = x.propositions ?? x.choix ?? x.options ?? x.choices ?? x.answers ?? x.reponses_possibles ?? [];
  let objCorrects = [];
  if (props && !Array.isArray(props) && typeof props === 'object') props = Object.values(props);
  props = (props || []).map((p, i) => {
    if (p && typeof p === 'object') {
      if (p.correct || p.bonne || p.vrai || p.isCorrect) objCorrects.push(i);
      return String(p.texte ?? p.text ?? p.label ?? p.proposition ?? '').trim();
    }
    return String(p).trim();
  });
  let rep = x.reponses ?? x['réponses'] ?? x.bonnes_reponses ?? x.bonnesReponses ?? x.correct ?? x.answer ?? x.reponse ?? x.bonne_reponse ?? x.solution;
  if (rep === undefined || rep === null) rep = objCorrects;
  if (!Array.isArray(rep)) rep = [rep];
  let idx = rep.map(r => {
    if (typeof r === 'number') return r;
    const s = String(r).trim();
    if (/^\d+$/.test(s)) return parseInt(s, 10);
    if (/^[A-J]$/i.test(s)) return LETTRES.indexOf(s.toUpperCase());
    const i = props.findIndex(p => norm(p) === norm(s));
    return i;
  }).filter(i => i >= 0);
  // Indices comptés à partir de 1 ?
  if (idx.length && idx.every(i => i >= 1) && idx.some(i => i === props.length)) idx = idx.map(i => i - 1);
  idx = Array.from(new Set(idx.filter(i => i < props.length))).sort((a, b) => a - b);
  return {
    id: uid('q'),
    enonce,
    propositions: props,
    reponses: idx,
    explication: String(x.explication ?? x.explanation ?? x.justification ?? x.correction ?? '').trim(),
    theme: String(x.theme ?? x['thème'] ?? x.chapitre ?? x.notion ?? '').trim(),
  };
};

const lireQcms = (texte) => {
  const obj = extraireJSON(texte);
  let liste;
  if (Array.isArray(obj)) liste = obj.length && obj[0] && Array.isArray(obj[0].questions) ? obj : [{ titre: 'QCM importé', questions: obj }];
  else if (obj && Array.isArray(obj.qcms)) liste = obj.qcms;
  else liste = [obj];
  return liste.map(q => ({
    titre: String(q.titre ?? q.title ?? q.nom ?? 'QCM').trim(),
    matiere: String(q.matiere ?? q['matière'] ?? q.subject ?? '').trim(),
    questions: (q.questions || []).map(normaliserQuestion).filter(x => x.enonce && x.propositions.length >= 2 && x.reponses.length),
  })).filter(q => q.questions.length);
};

const exporterQcm = (q) => JSON.stringify({
  titre: q.titre, matiere: q.matiere,
  questions: q.questions.map(({ enonce, propositions, reponses, explication, theme }) => ({ enonce, propositions, reponses, explication, theme })),
}, null, 2);

const meilleurScore = (q) => {
  const t = q.tentatives || [];
  if (!t.length) return null;
  return Math.max(...t.map(x => (x.total ? x.score / x.total : 0)));
};
const aRevoir = (q) => q.questions.filter(x => q.stats?.[x.id] && q.stats[x.id].dernier === false);
const toneScore = (r) => (r === null ? 'f-b-n' : r >= 0.75 ? 'f-b-ok' : r >= 0.5 ? 'f-b-n' : 'f-b-wait');
const pct = (r) => `${Math.round(r * 100)} %`;

// Questions maîtrisées : dernière réponse juste
const maitrise = (stats, questions) => questions.filter(x => stats?.[x.id]?.dernier === true).length;
const fmtDuree = (s) => { const m = Math.floor(s / 60); const r = Math.round(s % 60); return m ? `${m} min ${String(r).padStart(2, '0')}` : `${r} s`; };

const OPTIONS_QCM_DEFAUT = { selection: 'toutes', nombre: 'tout', ordre: 'melange', mode: 'entrainement', chrono: 0 };

const QcmJoueur = ({ qcm, ressources, onFinish, onClose }) => {
  const [etape, setEtape] = useState('depart');
  const [opts, setOpts] = useState(() => ({ ...OPTIONS_QCM_DEFAUT, ...(LS.getJSON('etudes_qcm_opts') || {}), selection: 'toutes' }));
  const [themes, setThemes] = useState([]);
  const [serie, setSerie] = useState([]);
  const [pos, setPos] = useState(0);
  const [reponses, setReponses] = useState({});
  const [valides, setValides] = useState({});
  const [debut, setDebut] = useState(0);
  const [duree, setDuree] = useState(0);
  const [reste, setReste] = useState(0);
  const [voir, setVoir] = useState('erreurs');
  const majOpt = (k, v) => setOpts(o => { const n = { ...o, [k]: v }; LS.setJSON('etudes_qcm_opts', { ...n, selection: undefined }); return n; });

  const stats = (qcm && qcm.stats) || {};
  const questions = (qcm && qcm.questions) || [];
  const tousThemes = useMemo(() => Array.from(new Set(questions.map(x => x.theme).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'fr')), [questions]);
  const revoir = questions.filter(x => stats[x.id] && stats[x.id].dernier === false);
  const nouvelles = questions.filter(x => !stats[x.id]);
  const examen = opts.mode === 'examen';

  const choisies = () => {
    let base = opts.selection === 'revoir' ? revoir : opts.selection === 'nouvelles' ? nouvelles : questions;
    if (themes.length) base = base.filter(x => themes.includes(x.theme));
    return base;
  };
  const lancer = (liste) => {
    let base = opts.ordre === 'melange' ? melanger(liste) : [...liste];
    if (opts.nombre !== 'tout') base = base.slice(0, Number(opts.nombre));
    setSerie(base.map(q => ({ q, perm: opts.ordre === 'melange' ? melanger(q.propositions.map((_, i) => i)) : q.propositions.map((_, i) => i) })));
    setPos(0); setReponses({}); setValides({}); setDebut(Date.now()); setReste(opts.chrono); setVoir('erreurs'); setEtape('jeu');
  };

  const courant = serie[pos];
  const multiple = courant && courant.q.reponses.length > 1;
  const sel = (courant && reponses[pos]) || [];
  const valide = !!valides[pos];
  const juste = (i) => { const s = reponses[i] || []; const b = new Set(serie[i].q.reponses); return s.length === b.size && s.every(x => b.has(x)); };

  const basculer = (i) => {
    if (valide) return;
    setReponses(r => {
      const prev = r[pos] || [];
      return { ...r, [pos]: multiple ? (prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]) : [i] };
    });
  };
  const terminer = () => {
    const fin = Date.now();
    const res = serie.map((s, i) => ({ id: s.q.id, src: s.q._src, juste: juste(i) }));
    setDuree(Math.round((fin - debut) / 1000));
    onFinish({ date: new Date(fin).toISOString(), score: res.filter(r => r.juste).length, total: res.length, duree: Math.round((fin - debut) / 1000) }, res);
    setEtape('fin');
  };
  const valider = () => { setValides(v => ({ ...v, [pos]: true })); };
  const aller = (i) => { if (i >= 0 && i < serie.length) { setPos(i); setReste(opts.chrono); } };
  const suivante = () => { if (pos + 1 < serie.length) aller(pos + 1); else terminer(); };

  // Chrono par question
  useEffect(() => {
    if (etape !== 'jeu' || !opts.chrono || valide) return undefined;
    if (reste <= 0) { if (examen) suivante(); else valider(); return undefined; }
    const t = setTimeout(() => setReste(r => r - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etape, reste, valide, opts.chrono]);

  // Clavier : 1-9 ou A-J pour choisir, Entrée pour valider / continuer, flèches en mode examen
  useEffect(() => {
    if (etape !== 'jeu' || !courant) return undefined;
    const onKey = (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      const k = e.key.toUpperCase();
      const idx = /^[1-9]$/.test(k) ? Number(k) - 1 : LETTRES.indexOf(k);
      if (idx >= 0 && idx < courant.perm.length && k.length === 1) { e.preventDefault(); basculer(courant.perm[idx]); return; }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (examen) suivante();
        else if (valide) suivante();
        else if (sel.length) valider();
      }
      if (examen && e.key === 'ArrowRight') aller(pos + 1);
      if (examen && e.key === 'ArrowLeft') aller(pos - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!qcm) return null;
  const info = infoMatiere(ressources, qcm.matiere);
  const best = meilleurScore(qcm);
  const nbMaitrise = maitrise(stats, questions);
  let corps, pied;

  if (etape === 'depart') {
    const dispo = choisies();
    const nbLance = opts.nombre === 'tout' ? dispo.length : Math.min(dispo.length, Number(opts.nombre));
    corps = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {qcm.matiere && <Matiere info={info} />}
          <span className="t-muted f-num">{pluriel(questions.length, 'question')}</span>
          {best !== null && <span className={`f-badge ${toneScore(best)}`}>Meilleur {pct(best)}</span>}
        </div>
        <div className="qs-maitrise">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="t-ink3">Maîtrise</span>
            <span className="f-num t-ink font-medium">{nbMaitrise} / {questions.length}</span>
          </div>
          <Track value={nbMaitrise} max={questions.length || 1} color="var(--m-ok)" />
          <div className="flex gap-3 text-xs t-muted f-num">
            <span>{revoir.length} à revoir</span><span>{nouvelles.length} jamais vues</span>
          </div>
        </div>
        <div className="f-box qs-opts">
          <Ligne label="Questions">
            <Seg label="Questions" value={opts.selection} onChange={(v) => majOpt('selection', v)}
              options={[
                { id: 'toutes', label: 'Toutes' },
                ...(revoir.length ? [{ id: 'revoir', label: 'À revoir', count: revoir.length }] : []),
                ...(nouvelles.length && nouvelles.length < questions.length ? [{ id: 'nouvelles', label: 'Nouvelles', count: nouvelles.length }] : []),
              ]} />
          </Ligne>
          <Ligne label="Nombre">
            <Seg label="Nombre" value={opts.nombre} onChange={(v) => majOpt('nombre', v)}
              options={[{ id: '5', label: '5' }, { id: '10', label: '10' }, { id: '20', label: '20' }, { id: 'tout', label: 'Tout' }]} />
          </Ligne>
          <Ligne label="Mode">
            <Seg label="Mode" value={opts.mode} onChange={(v) => majOpt('mode', v)}
              options={[{ id: 'entrainement', label: 'Entraînement' }, { id: 'examen', label: 'Examen' }]} />
          </Ligne>
          <Ligne label="Chrono">
            <Seg label="Chrono" value={String(opts.chrono)} onChange={(v) => majOpt('chrono', Number(v))}
              options={[{ id: '0', label: 'Sans' }, { id: '30', label: '30 s' }, { id: '60', label: '1 min' }, { id: '120', label: '2 min' }]} />
          </Ligne>
          <Ligne label="Ordre">
            <Seg label="Ordre" value={opts.ordre} onChange={(v) => majOpt('ordre', v)} options={[{ id: 'melange', label: 'Mélangé' }, { id: 'original', label: 'Original' }]} />
          </Ligne>
        </div>
        {tousThemes.length > 1 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs t-ink3">Thèmes</span>
            <div className="qs-chips">
              {tousThemes.map(t => {
                const on = themes.includes(t);
                return (
                  <button key={t} type="button" className={`qs-chip ${on ? 'on' : ''}`} aria-pressed={on}
                    onClick={() => setThemes(x => (on ? x.filter(y => y !== t) : [...x, t]))}>
                    {t}<span className="f-num">{questions.filter(x => x.theme === t).length}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {(qcm.tentatives || []).length > 0 && (
          <div className="f-box">
            {qcm.tentatives.slice(-5).reverse().map((t, i) => (
              <div key={i} className="f-ln">
                <span className="flex-1 t-ink3 f-num">{horodatage(t.date)}</span>
                {t.duree ? <span className="t-muted f-num text-xs">{fmtDuree(t.duree)}</span> : null}
                <span className="f-num t-ink font-medium">{t.score}/{t.total}</span>
                <span className={`f-badge ${toneScore(t.total ? t.score / t.total : 0)}`}>{pct(t.total ? t.score / t.total : 0)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
    pied = <Button size="lg" onClick={() => lancer(dispo)} disabled={!nbLance}><Play size={15} /> {nbLance ? `Commencer · ${pluriel(nbLance, 'question')}` : 'Aucune question'}</Button>;
  } else if (etape === 'jeu' && courant) {
    const bonnes = new Set(courant.q.reponses);
    const corrige = !examen && valide;
    const nbRepondues = Object.keys(reponses).filter(k => (reponses[k] || []).length).length;
    corps = (
      <div className="flex flex-col gap-4 qz">
        <div className="flex items-center gap-3">
          <span className="f-num t-muted text-xs shrink-0">{pos + 1} / {serie.length}</span>
          <span className="flex-1"><Track value={examen ? nbRepondues : pos + (valide ? 1 : 0)} max={serie.length} /></span>
          {opts.chrono > 0 && !corrige && <span className={`f-num text-xs qs-chrono ${reste <= 5 ? 'urgent' : ''}`}><Clock size={12} /> {reste} s</span>}
        </div>
        {(courant.q.theme || multiple) && (
          <div className="flex flex-wrap gap-2">
            {courant.q.theme && <span className="f-badge f-b-n">{courant.q.theme}</span>}
            {multiple && <span className="f-badge f-b-wait">{courant.q.reponses.length} réponses</span>}
          </div>
        )}
        <p className="qz-q">{enLigne(courant.q.enonce, 'qe')}</p>
        <div className="flex flex-col gap-2">
          {courant.perm.map((i, k) => {
            const choisi = sel.includes(i);
            const etat = !corrige ? (choisi ? 'sel' : '') : bonnes.has(i) ? (choisi ? 'ok' : 'manque') : (choisi ? 'ko' : 'off');
            return (
              <button key={i} type="button" className={`qz-opt ${etat}`} onClick={() => basculer(i)} aria-pressed={choisi}>
                <span className="qz-l">{corrige && bonnes.has(i) ? <Check size={13} strokeWidth={3} /> : corrige && choisi ? <X size={13} strokeWidth={3} /> : LETTRES[k]}</span>
                <span className="qz-t">{enLigne(courant.q.propositions[i], `p${i}`)}</span>
              </button>
            );
          })}
        </div>
        {corrige && (
          <div className={`qz-exp ${juste(pos) ? 'ok' : 'ko'}`}>
            <b>{juste(pos) ? 'Bonne réponse' : (sel.length ? 'Mauvaise réponse' : 'Temps écoulé')}</b>
            {courant.q.explication && <span>{enLigne(courant.q.explication, 'qx')}</span>}
          </div>
        )}
        {examen && (
          <div className="qs-grille">
            {serie.map((_, i) => (
              <button key={i} type="button" className={`qs-case f-num ${i === pos ? 'on' : ''} ${(reponses[i] || []).length ? 'rep' : ''}`} onClick={() => aller(i)}>{i + 1}</button>
            ))}
          </div>
        )}
      </div>
    );
    pied = examen ? (
      <>
        <Button variant="secondary" onClick={() => aller(pos - 1)} disabled={pos === 0}><ChevronLeft size={15} /> Précédente</Button>
        {pos + 1 < serie.length
          ? <Button size="lg" onClick={() => aller(pos + 1)}>Suivante <ArrowRight size={15} /></Button>
          : <Button size="lg" onClick={terminer}>Terminer{nbRepondues < serie.length ? ` (${serie.length - nbRepondues} sans réponse)` : ''}</Button>}
      </>
    ) : valide
      ? <Button size="lg" onClick={suivante}>{pos + 1 < serie.length ? <>Suivante <ArrowRight size={15} /></> : 'Résultat'}</Button>
      : <Button size="lg" onClick={valider} disabled={!sel.length}>Valider</Button>;
  } else {
    const res = serie.map((s, i) => ({ ...s, i, juste: juste(i), sel: reponses[i] || [] }));
    const score = res.filter(r => r.juste).length;
    const total = res.length || 1;
    const erreurs = res.filter(r => !r.juste);
    const parTheme = {};
    res.forEach(r => { const t = r.q.theme || 'Sans thème'; parTheme[t] = parTheme[t] || { ok: 0, n: 0 }; parTheme[t].n++; if (r.juste) parTheme[t].ok++; });
    const listeThemes = Object.entries(parTheme).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);
    const affiches = voir === 'erreurs' ? erreurs : res;
    corps = (
      <div className="flex flex-col gap-4">
        <div className="qz-score">
          <span className="f-num"><b>{score}</b>/{res.length}</span>
          <span className={`f-badge ${toneScore(score / total)}`}>{pct(score / total)}</span>
          {duree > 0 && <span className="t-muted f-num text-xs ml-auto"><Clock size={12} /> {fmtDuree(duree)}</span>}
        </div>
        <Track value={score} max={total} color={score / total >= 0.75 ? 'var(--m-ok)' : score / total >= 0.5 ? 'var(--ink)' : 'var(--m-wait)'} />
        {listeThemes.length > 1 && (
          <div className="f-box">
            {listeThemes.map(([t, v]) => (
              <div key={t} className="qs-theme">
                <span className="truncate t-ink3">{t}</span>
                <Track value={v.ok} max={v.n} color={v.ok / v.n >= 0.75 ? 'var(--m-ok)' : v.ok / v.n >= 0.5 ? 'var(--ink)' : 'var(--m-wait)'} />
                <span className="f-num t-ink text-xs">{v.ok}/{v.n}</span>
              </div>
            ))}
          </div>
        )}
        <Seg label="Correction" value={voir} onChange={setVoir}
          options={[{ id: 'erreurs', label: 'Erreurs', count: erreurs.length }, { id: 'toutes', label: 'Toutes', count: res.length }]} />
        {affiches.length > 0 ? (
          <div className="f-box">
            {affiches.map(r => (
              <div key={r.i} className="qz-err">
                <span className="flex items-start gap-2 t-ink font-medium">
                  <span className={`qs-mark ${r.juste ? 'ok' : 'ko'}`}>{r.juste ? <Check size={11} strokeWidth={3} /> : <X size={11} strokeWidth={3} />}</span>
                  <span>{enLigne(r.q.enonce, `e${r.i}`)}</span>
                </span>
                {!r.juste && r.sel.length > 0 && r.sel.map(i => <span key={`s${i}`} className="t-neg qs-rep"><X size={12} strokeWidth={3} /> {enLigne(r.q.propositions[i], `s${r.i}${i}`)}</span>)}
                {r.q.reponses.map(i => <span key={i} className="t-pos qs-rep"><Check size={12} strokeWidth={3} /> {enLigne(r.q.propositions[i], `c${r.i}${i}`)}</span>)}
                {r.q.explication && <span className="t-muted text-xs">{enLigne(r.q.explication, `x${r.i}`)}</span>}
              </div>
            ))}
          </div>
        ) : <p className="t-muted text-xs">Aucune erreur</p>}
      </div>
    );
    pied = (
      <>
        <Button variant="secondary" onClick={() => setEtape('depart')}><SlidersHorizontal size={14} /> Options</Button>
        <Button variant="secondary" onClick={() => lancer(serie.map(s => s.q))}><RotateCcw size={14} /> Recommencer</Button>
        {erreurs.length > 0 ? <Button onClick={() => lancer(erreurs.map(r => r.q))}>Refaire les erreurs</Button> : <Button onClick={onClose}>Fermer</Button>}
      </>
    );
  }

  return (
    <Modal open onClose={onClose} title={qcm.titre} size="lg" footer={pied}>
      {corps}
    </Modal>
  );
};

const qVide = () => ({ id: uid('q'), enonce: '', propositions: ['', ''], reponses: [], explication: '', theme: '' });

const QcmEditeur = ({ open, initial, matieres, onSave, onClose }) => {
  const [f, setF] = useState(null);
  const [erreur, setErreur] = useState('');
  useEffect(() => {
    if (open) {
      setF({ titre: '', matiere: '', tentatives: [], stats: {}, ...initial, questions: initial?.questions?.length ? JSON.parse(JSON.stringify(initial.questions)) : [qVide()] });
      setErreur('');
    }
  }, [open, initial]);
  if (!open || !f) return null;
  const majQ = (i, fn) => setF(p => ({ ...p, questions: p.questions.map((q, j) => (j === i ? fn(q) : q)) }));
  const enregistrer = () => {
    const questions = f.questions.map(q => {
      const garde = q.propositions.map((p, i) => ({ p: p.trim(), i })).filter(x => x.p);
      return { ...q, enonce: q.enonce.trim(), propositions: garde.map(x => x.p), reponses: garde.map((x, k) => (q.reponses.includes(x.i) ? k : -1)).filter(k => k >= 0) };
    }).filter(q => q.enonce || q.propositions.length);
    const invalides = questions.map((q, i) => (!q.enonce || q.propositions.length < 2 || !q.reponses.length ? i + 1 : 0)).filter(Boolean);
    if (!f.titre.trim()) { setErreur('Titre manquant'); return; }
    if (!questions.length) { setErreur('Aucune question'); return; }
    if (invalides.length) { setErreur(`Question${invalides.length > 1 ? 's' : ''} ${invalides.join(', ')} : énoncé, deux propositions et une bonne réponse`); return; }
    onSave({ ...f, id: f.id || uid('qcm'), titre: f.titre.trim(), questions, modifieLe: new Date().toISOString(), creeLe: f.creeLe || new Date().toISOString() });
  };
  return (
    <Modal open onClose={onClose} title={f.id ? 'Modifier le QCM' : 'Nouveau QCM'} size="lg"
      footer={(
        <>
          {erreur && <span className="text-xs t-neg" style={{ marginRight: 'auto' }}>{erreur}</span>}
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button onClick={enregistrer}>Enregistrer</Button>
        </>
      )}>
      <div className="flex flex-col gap-4">
        <div className="f-grid2">
          <Field label="Titre"><Input value={f.titre} onChange={(e) => setF(p => ({ ...p, titre: e.target.value }))} placeholder="Titre" /></Field>
          <Field label="Matière" as="div"><MatiereChamp value={f.matiere} onChange={(v) => setF(p => ({ ...p, matiere: v }))} matieres={matieres} /></Field>
        </div>
        {f.questions.map((q, i) => (
          <div key={q.id} className="f-inset">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold t-ink f-num">Question {i + 1}</span>
              <IconButton label="Supprimer la question" danger onClick={() => setF(p => ({ ...p, questions: p.questions.filter((_, j) => j !== i) }))}><Trash2 size={14} /></IconButton>
            </div>
            <textarea className="f-field" rows={2} value={q.enonce} placeholder="Énoncé" onChange={(e) => majQ(i, x => ({ ...x, enonce: e.target.value }))} />
            <div className="flex flex-col gap-2">
              {q.propositions.map((p, k) => {
                const juste = q.reponses.includes(k);
                return (
                  <div key={k} className="qe-prop">
                    <button type="button" className={`qe-ok no-touch-grow ${juste ? 'on' : ''}`} aria-pressed={juste} title={juste ? 'Bonne réponse' : 'Marquer comme bonne réponse'}
                      onClick={() => majQ(i, x => ({ ...x, reponses: juste ? x.reponses.filter(r => r !== k) : [...x.reponses, k].sort((a, b) => a - b) }))}>
                      {juste ? <Check size={13} strokeWidth={3} /> : LETTRES[k]}
                    </button>
                    <Input value={p} placeholder={`Proposition ${LETTRES[k]}`} onChange={(e) => majQ(i, x => ({ ...x, propositions: x.propositions.map((y, j) => (j === k ? e.target.value : y)) }))} />
                    <IconButton label="Retirer" danger disabled={q.propositions.length <= 2}
                      onClick={() => majQ(i, x => ({ ...x, propositions: x.propositions.filter((_, j) => j !== k), reponses: x.reponses.filter(r => r !== k).map(r => (r > k ? r - 1 : r)) }))}>
                      <X size={14} />
                    </IconButton>
                  </div>
                );
              })}
              {q.propositions.length < LETTRES.length && (
                <Button variant="ghost" size="sm" className="self-start" onClick={() => majQ(i, x => ({ ...x, propositions: [...x.propositions, ''] }))}><Plus size={14} /> Proposition</Button>
              )}
            </div>
            <div className="f-grid2">
              <Field label="Explication"><textarea className="f-field" rows={2} value={q.explication || ''} onChange={(e) => majQ(i, x => ({ ...x, explication: e.target.value }))} /></Field>
              <Field label="Thème"><Input value={q.theme || ''} onChange={(e) => majQ(i, x => ({ ...x, theme: e.target.value }))} /></Field>
            </div>
          </div>
        ))}
        <Button variant="secondary" onClick={() => setF(p => ({ ...p, questions: [...p.questions, qVide()] }))}><Plus size={15} /> Question</Button>
      </div>
    </Modal>
  );
};

const ImportQcm = ({ open, matieres, ressources, onImport, onClose }) => {
  const [texte, setTexte] = useState('');
  const [matiere, setMatiere] = useState('');
  useEffect(() => { if (open) { setTexte(''); setMatiere(''); } }, [open]);
  const analyse = useMemo(() => {
    if (!texte.trim()) return { qcms: [], erreur: '' };
    try { const qcms = lireQcms(texte); return { qcms, erreur: qcms.length ? '' : 'Aucune question exploitable' }; } catch (e) { return { qcms: [], erreur: e.message }; }
  }, [texte]);
  if (!open) return null;
  const choisir = async (e) => {
    const liste = Array.from(e.target.files || []);
    e.target.value = '';
    const textes = [];
    for (const f of liste) textes.push(await lireFichierTexte(f));
    if (textes.length === 1) setTexte(textes[0]);
    else {
      const tous = textes.flatMap(t => { try { const o = extraireJSON(t); return Array.isArray(o) && o[0]?.questions ? o : (o.qcms || [o]); } catch { return []; } });
      setTexte(JSON.stringify(tous));
    }
  };
  const importer = () => {
    const maintenant = new Date().toISOString();
    onImport(analyse.qcms.map(q => {
      const r = trouverRessource(ressources, q.matiere);
      return { ...q, id: uid('qcm'), matiere: matiere || (r ? r.code : q.matiere), tentatives: [], stats: {}, creeLe: maintenant, modifieLe: maintenant };
    }));
  };
  const nbQ = analyse.qcms.reduce((s, q) => s + q.questions.length, 0);
  return (
    <Modal open onClose={onClose} title="Importer des QCM" size="md"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={importer} disabled={!analyse.qcms.length}>Importer {nbQ ? pluriel(nbQ, 'question') : ''}</Button></>}>
      <div className="flex flex-col gap-4">
        <label className="f-drop">
          <FolderOpen size={16} /> Fichiers .json
          <input type="file" accept=".json,application/json,.txt" multiple onChange={choisir} hidden />
        </label>
        <Field label="JSON">
          <textarea className="f-field f-mono" rows={9} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder='{ "titre": "…", "questions": [ … ] }' style={{ fontSize: 12 }} />
        </Field>
        {analyse.erreur && <p className="text-xs t-neg">{analyse.erreur}</p>}
        <Field label="Matière" as="div">
          <SelectMatiere value={matiere} onChange={setMatiere} ressources={matieres.ressources} libres={matieres.libres} />
        </Field>
        {analyse.qcms.length > 0 && (
          <div className="f-box">
            {analyse.qcms.map((q, i) => (
              <div key={i} className="f-ln">
                <ListChecks size={15} className="t-muted shrink-0" />
                <span className="flex-1 min-w-0 truncate t-ink">{q.titre}</span>
                <span className="t-muted f-num text-xs">{pluriel(q.questions.length, 'question')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};
