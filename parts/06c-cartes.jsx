
// ============================================================
// FLASHCARDS — paquets recto / verso, révision espacée (boîtes de Leitner)
// ============================================================

// Délai avant la prochaine révision selon la boîte (en jours)
const DELAIS_BOITES = [0, 0, 1, 3, 7, 16];
const BOITE_MAX = 5;
const finDuJour = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };
const aReviser = (c, maintenant = new Date()) => !c.prochaine || new Date(c.prochaine) <= finDuJour(maintenant);
const nbAReviser = (p) => (p.cartes || []).filter(c => aReviser(c)).length;
const nbSues = (p) => (p.cartes || []).filter(c => (c.boite || 0) >= 4).length;
const carteVide = () => ({ id: uid('carte'), recto: '', verso: '' });

// « recto ; verso », « recto<TAB>verso », « recto :: verso » ou « recto — verso », une carte par ligne
const lireCartesTexte = (texte) => String(texte || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
  const m = l.split(/\t| :: | ; |;| — | – | -> | → /);
  if (m.length < 2) return null;
  return { id: uid('carte'), recto: m[0].trim(), verso: m.slice(1).join(' ; ').trim() };
}).filter(c => c && c.recto && c.verso);

// JSON : { titre, matiere, cartes: [{ recto, verso }] } ou liste de paquets ; sinon texte ligne à ligne
const lirePaquets = (texte) => {
  const t = String(texte || '').trim();
  if (!t) return [];
  if (/^[[{]|```/.test(t)) {
    const obj = extraireJSON(t);
    const liste = Array.isArray(obj) ? (obj.length && (obj[0].cartes || obj[0].cards) ? obj : [{ titre: 'Flashcards', cartes: obj }]) : (obj.paquets || obj.decks || [obj]);
    return liste.map(p => ({
      titre: String(p.titre ?? p.title ?? p.nom ?? 'Flashcards').trim(),
      matiere: String(p.matiere ?? p['matière'] ?? p.subject ?? '').trim(),
      cartes: (p.cartes || p.cards || []).map(c => ({
        id: uid('carte'),
        recto: String(c.recto ?? c.front ?? c.question ?? c.terme ?? c.q ?? '').trim(),
        verso: String(c.verso ?? c.back ?? c.reponse ?? c['réponse'] ?? c.definition ?? c['définition'] ?? c.r ?? '').trim(),
      })).filter(c => c.recto && c.verso),
    })).filter(p => p.cartes.length);
  }
  const cartes = lireCartesTexte(t);
  return cartes.length ? [{ titre: 'Flashcards', matiere: '', cartes }] : [];
};

const exporterPaquet = (p) => JSON.stringify({ titre: p.titre, matiere: p.matiere, cartes: p.cartes.map(({ recto, verso }) => ({ recto, verso })) }, null, 2);

// ---------- Révision ----------
const OPTIONS_CARTES_DEFAUT = { selection: 'dues', sens: 'recto', nombre: 'tout' };

const CartesSession = ({ paquet, ressources, onNoter, onClose }) => {
  const [etape, setEtape] = useState('depart');
  const [opts, setOpts] = useState(() => ({ ...OPTIONS_CARTES_DEFAUT, ...(LS.getJSON('etudes_cartes_opts') || {}) }));
  const [file, setFile] = useState([]);
  const [pos, setPos] = useState(0);
  const [retournee, setRetournee] = useState(false);
  const [bilan, setBilan] = useState({ su: 0, difficile: 0, rate: 0 });
  const majOpt = (k, v) => setOpts(o => { const n = { ...o, [k]: v }; LS.setJSON('etudes_cartes_opts', n); return n; });
  const cartes = (paquet && paquet.cartes) || [];
  const dues = cartes.filter(c => aReviser(c));
  const difficiles = cartes.filter(c => (c.boite || 0) <= 2 && c.vu);

  const lancer = (liste) => {
    let base = melanger(liste);
    if (opts.nombre !== 'tout') base = base.slice(0, Number(opts.nombre));
    setFile(base.map(c => ({ c, inverse: opts.sens === 'verso' || (opts.sens === 'melange' && Math.random() < 0.5), repasse: false })));
    setPos(0); setRetournee(false); setBilan({ su: 0, difficile: 0, rate: 0 }); setEtape('jeu');
  };
  const courant = file[pos];
  const noter = (note) => {
    if (!courant) return;
    onNoter(courant.c.id, note);
    setBilan(b => ({ ...b, [note]: b[note] + 1 }));
    // Une carte ratée repasse une fois en fin de séance
    const suite = note === 'rate' && !courant.repasse ? [...file, { ...courant, repasse: true }] : file;
    setFile(suite);
    setRetournee(false);
    if (pos + 1 < suite.length) setPos(pos + 1);
    else setEtape('fin');
  };

  useEffect(() => {
    if (etape !== 'jeu') return undefined;
    const onKey = (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!retournee) setRetournee(true); else noter('su'); }
      if (retournee && (e.key === '1')) noter('rate');
      if (retournee && (e.key === '2')) noter('difficile');
      if (retournee && (e.key === '3')) noter('su');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!paquet) return null;
  const info = infoMatiere(ressources, paquet.matiere);
  let corps, pied;
  if (etape === 'depart') {
    const dispo = opts.selection === 'dues' ? dues : opts.selection === 'difficiles' ? difficiles : cartes;
    const nb = opts.nombre === 'tout' ? dispo.length : Math.min(dispo.length, Number(opts.nombre));
    const parBoite = [0, 1, 2, 3, 4, 5].map(b => cartes.filter(c => (c.vu ? (c.boite || 1) : 0) === b).length);
    corps = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {paquet.matiere && <Matiere info={info} />}
          <span className="t-muted f-num">{pluriel(cartes.length, 'carte')}</span>
          <span className="t-muted f-num">{cartes.filter(c => !c.vu).length} nouvelles</span>
        </div>
        <div className="fc-boites">
          {parBoite.map((n, i) => (
            <div key={i} className="fc-boite">
              <span className="fc-barre"><span style={{ height: `${cartes.length ? Math.max(4, (n / cartes.length) * 100) : 4}%` }} /></span>
              <span className="f-num t-ink text-xs">{n}</span>
              <span className="t-muted text-xs">{['Nouv.', 'Jour', '1 j', '3 j', '7 j', '16 j'][i]}</span>
            </div>
          ))}
        </div>
        <div className="f-box qs-opts">
          <Ligne label="Cartes">
            <Seg label="Cartes" value={opts.selection} onChange={(v) => majOpt('selection', v)}
              options={[{ id: 'dues', label: 'À réviser', count: dues.length }, ...(difficiles.length ? [{ id: 'difficiles', label: 'Difficiles', count: difficiles.length }] : []), { id: 'toutes', label: 'Toutes' }]} />
          </Ligne>
          <Ligne label="Sens">
            <Seg label="Sens" value={opts.sens} onChange={(v) => majOpt('sens', v)}
              options={[{ id: 'recto', label: 'Recto → verso' }, { id: 'verso', label: 'Verso → recto' }, { id: 'melange', label: 'Mélangé' }]} />
          </Ligne>
          <Ligne label="Nombre">
            <Seg label="Nombre" value={opts.nombre} onChange={(v) => majOpt('nombre', v)}
              options={[{ id: '10', label: '10' }, { id: '20', label: '20' }, { id: '50', label: '50' }, { id: 'tout', label: 'Tout' }]} />
          </Ligne>
        </div>
      </div>
    );
    pied = <Button size="lg" onClick={() => lancer(dispo)} disabled={!nb}><Play size={15} /> {nb ? `Réviser · ${pluriel(nb, 'carte')}` : 'Rien à réviser'}</Button>;
  } else if (etape === 'jeu' && courant) {
    const face = courant.inverse ? courant.c.verso : courant.c.recto;
    const dos = courant.inverse ? courant.c.recto : courant.c.verso;
    corps = (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="f-num t-muted text-xs shrink-0">{pos + 1} / {file.length}</span>
          <span className="flex-1"><Track value={pos} max={file.length} /></span>
          {courant.repasse && <span className="f-badge f-b-wait">Repasse</span>}
        </div>
        <button type="button" className={`fc-carte ${retournee ? 'dos' : ''}`} onClick={() => setRetournee(r => !r)} aria-label={retournee ? 'Voir le recto' : 'Retourner la carte'}>
          <span className="fc-face"><span className="fc-txt">{enLigne(face, 'f')}</span></span>
          {retournee && (
            <>
              <span className="fc-sep" />
              <span className="fc-face fc-verso"><span className="fc-txt">{enLigne(dos, 'd')}</span></span>
            </>
          )}
        </button>
      </div>
    );
    pied = retournee ? (
      <div className="fc-notes">
        <button type="button" className="fc-note rate" onClick={() => noter('rate')}>Pas su</button>
        <button type="button" className="fc-note difficile" onClick={() => noter('difficile')}>Difficile</button>
        <button type="button" className="fc-note su" onClick={() => noter('su')}>Su</button>
      </div>
    ) : <Button size="lg" onClick={() => setRetournee(true)}>Retourner</Button>;
  } else {
    const total = bilan.su + bilan.difficile + bilan.rate;
    corps = (
      <div className="flex flex-col gap-4">
        <div className="qz-score">
          <span className="f-num"><b>{bilan.su}</b>/{total}</span>
          <span className="t-muted text-xs">cartes sues</span>
        </div>
        <div className="f-box">
          <Ligne label="Su"><span className="f-num t-pos">{bilan.su}</span></Ligne>
          <Ligne label="Difficile"><span className="f-num t-ink">{bilan.difficile}</span></Ligne>
          <Ligne label="Pas su"><span className="f-num t-neg">{bilan.rate}</span></Ligne>
          <Ligne label="Encore à réviser aujourd’hui"><span className="f-num t-ink">{nbAReviser(paquet)}</span></Ligne>
        </div>
      </div>
    );
    pied = (
      <>
        <Button variant="secondary" onClick={() => setEtape('depart')}><SlidersHorizontal size={14} /> Options</Button>
        <Button onClick={onClose}>Fermer</Button>
      </>
    );
  }
  return (
    <Modal open onClose={onClose} title={paquet.titre} size="lg" footer={pied}>
      {corps}
    </Modal>
  );
};

// ---------- Édition ----------
const PaquetEditeur = ({ open, initial, matieres, onSave, onClose }) => {
  const [f, setF] = useState(null);
  const [vrac, setVrac] = useState('');
  const [erreur, setErreur] = useState('');
  useEffect(() => {
    if (open) {
      setF({ titre: '', matiere: '', ...initial, cartes: initial?.cartes?.length ? initial.cartes.map(c => ({ ...c })) : [carteVide(), carteVide()] });
      setVrac(''); setErreur('');
    }
  }, [open, initial]);
  if (!open || !f) return null;
  const majC = (i, champ, v) => setF(p => ({ ...p, cartes: p.cartes.map((c, j) => (j === i ? { ...c, [champ]: v } : c)) }));
  const ajouterVrac = () => {
    const nouvelles = lireCartesTexte(vrac);
    if (!nouvelles.length) { setErreur('Une carte par ligne : recto ; verso'); return; }
    setF(p => ({ ...p, cartes: [...p.cartes.filter(c => c.recto.trim() || c.verso.trim()), ...nouvelles] }));
    setVrac(''); setErreur('');
  };
  const enregistrer = () => {
    const cartes = f.cartes.map(c => ({ ...c, recto: c.recto.trim(), verso: c.verso.trim() })).filter(c => c.recto || c.verso);
    if (!f.titre.trim()) { setErreur('Titre manquant'); return; }
    if (!cartes.length) { setErreur('Aucune carte'); return; }
    const incompletes = cartes.map((c, i) => (!c.recto || !c.verso ? i + 1 : 0)).filter(Boolean);
    if (incompletes.length) { setErreur(`Carte${incompletes.length > 1 ? 's' : ''} ${incompletes.join(', ')} : recto et verso`); return; }
    const maintenant = new Date().toISOString();
    onSave({ ...f, id: f.id || uid('paquet'), titre: f.titre.trim(), cartes, creeLe: f.creeLe || maintenant, modifieLe: maintenant });
  };
  return (
    <Modal open onClose={onClose} title={f.id ? 'Modifier les flashcards' : 'Nouvelles flashcards'} size="lg"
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
        {f.cartes.map((c, i) => (
          <div key={c.id} className="fc-edit">
            <span className="f-num t-muted text-xs fc-num">{i + 1}</span>
            <textarea className="f-field" rows={2} value={c.recto} placeholder="Recto" onChange={(e) => majC(i, 'recto', e.target.value)} />
            <textarea className="f-field" rows={2} value={c.verso} placeholder="Verso" onChange={(e) => majC(i, 'verso', e.target.value)} />
            <IconButton label="Supprimer la carte" danger onClick={() => setF(p => ({ ...p, cartes: p.cartes.filter((_, j) => j !== i) }))}><Trash2 size={14} /></IconButton>
          </div>
        ))}
        <Button variant="secondary" onClick={() => setF(p => ({ ...p, cartes: [...p.cartes, carteVide()] }))}><Plus size={15} /> Carte</Button>
        <div className="f-inset">
          <textarea className="f-field f-mono" rows={4} value={vrac} onChange={(e) => setVrac(e.target.value)} placeholder={'Bilan ; Photographie du patrimoine à une date\nActif ; Ce que possède l’entreprise'} style={{ fontSize: 12 }} />
          <Button variant="secondary" size="sm" className="self-start" onClick={ajouterVrac} disabled={!vrac.trim()}><Plus size={14} /> Ajouter ces cartes</Button>
        </div>
      </div>
    </Modal>
  );
};

const ImportCartes = ({ open, matieres, ressources, onImport, onClose }) => {
  const [texte, setTexte] = useState('');
  const [matiere, setMatiere] = useState('');
  useEffect(() => { if (open) { setTexte(''); setMatiere(''); } }, [open]);
  const analyse = useMemo(() => {
    if (!texte.trim()) return { paquets: [], erreur: '' };
    try { const paquets = lirePaquets(texte); return { paquets, erreur: paquets.length ? '' : 'Aucune carte exploitable' }; } catch (e) { return { paquets: [], erreur: e.message }; }
  }, [texte]);
  if (!open) return null;
  const choisir = async (e) => {
    const liste = Array.from(e.target.files || []);
    e.target.value = '';
    const textes = [];
    for (const f of liste) textes.push(await lireFichierTexte(f));
    setTexte(textes.join('\n'));
  };
  const importer = () => {
    const maintenant = new Date().toISOString();
    onImport(analyse.paquets.map(p => {
      const r = trouverRessource(ressources, p.matiere);
      return { ...p, id: uid('paquet'), matiere: matiere || (r ? r.code : p.matiere), creeLe: maintenant, modifieLe: maintenant };
    }));
  };
  const nb = analyse.paquets.reduce((s, p) => s + p.cartes.length, 0);
  return (
    <Modal open onClose={onClose} title="Importer des flashcards" size="md"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={importer} disabled={!analyse.paquets.length}>Importer {nb ? pluriel(nb, 'carte') : ''}</Button></>}>
      <div className="flex flex-col gap-4">
        <label className="f-drop">
          <FolderOpen size={16} /> Fichiers .json, .txt, .csv
          <input type="file" accept=".json,application/json,.txt,.csv,.tsv" multiple onChange={choisir} hidden />
        </label>
        <Field label="Cartes">
          <textarea className="f-field f-mono" rows={9} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={'recto ; verso\nou { "titre": "…", "cartes": [ { "recto": "…", "verso": "…" } ] }'} style={{ fontSize: 12 }} />
        </Field>
        {analyse.erreur && <p className="text-xs t-neg">{analyse.erreur}</p>}
        <Field label="Matière" as="div">
          <SelectMatiere value={matiere} onChange={setMatiere} ressources={matieres.ressources} libres={matieres.libres} />
        </Field>
        {analyse.paquets.length > 0 && (
          <div className="f-box">
            {analyse.paquets.map((p, i) => (
              <div key={i} className="f-ln">
                <Layers size={15} className="t-muted shrink-0" />
                <span className="flex-1 min-w-0 truncate t-ink">{p.titre}</span>
                <span className="t-muted f-num text-xs">{pluriel(p.cartes.length, 'carte')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

