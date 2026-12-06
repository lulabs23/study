
// ============================================================
// NOTES
// ============================================================

const clsNote = (m) => (m === null ? 't-faint' : m >= 10 ? 't-ink' : m >= 8 ? 't-warn' : 't-neg');

const texteObjectif = (st) => {
  if (st.complet) return null;
  if (st.objectif === null) return null;
  if (st.objectif <= 0) return 'Acquise';
  if (st.objectif > 20) return 'Hors d’atteinte';
  return `À viser : ${fmtNote(st.objectif)}`;
};

// Absence ou non-évaluation : l'évaluation ne compte pas dans la moyenne
const MENTIONS_EVAL = [
  { id: 'aucune', label: 'Notée' },
  { id: 'absence', label: 'Absence', badge: 'Absence' },
  { id: 'non_evaluee', label: 'Non évaluée', badge: 'Non évaluée' },
];

const EvalForm = ({ open, initial, sem, ressources, onSave, onDelete, onClose }) => {
  const [f, setF] = useState(null);
  useEffect(() => {
    if (open) setF({ ...initial,
      libelle: (initial && initial.libelle) || '',
      ressource: (initial && initial.ressource) || '',
      date: (initial && initial.date) || toISODate(new Date()),
      note: initial && initial.note != null && initial.note !== '' ? fmtNum(parseNum(initial.note)) : '',
      sur: initial && initial.sur != null && initial.sur !== '' ? fmtNum(parseNum(initial.sur)) : '20',
      coef: initial && initial.coef != null && initial.coef !== '' ? fmtNum(parseNum(initial.coef)) : '1',
      mention: (initial && initial.mention) || 'aucune' });
  }, [open, initial]);
  if (!open || !f) return null;
  const set = (k) => (e) => setF(prev => ({ ...prev, [k]: e.target.value }));
  const note = parseNum(f.note), sur = parseNum(f.sur) || 20, coef = parseNum(f.coef);
  const dispense = f.mention !== 'aucune';
  const sansNote = dispense || String(f.note ?? '').trim() === '';
  const erreur = !sansNote && (note === null || note < 0 || note > sur) ? `Note entre 0 et ${fmtNum(sur)}` : '';
  const ok = f.ressource && !erreur && (coef === null || coef >= 0);
  const vus = new Set();
  const groupes = sem.ues.map(ue => ({
    ue,
    res: ue.ressources.filter(r => !vus.has(r.code) && vus.add(r.code)).map(r => ressources.find(x => x.code === r.code) || { code: r.code, nom: r.code }),
  })).filter(g => g.res.length);
  const enregistrer = () => {
    if (!ok) return;
    onSave({
      ...(f.source ? { source: f.source, libelleAuto: !!f.libelleAuto && f.libelle.trim() === String(initial.libelle || '').trim() } : {}),
      id: f.id || uid('ev'),
      semestreId: f.semestreId || sem.id,
      ressource: f.ressource,
      libelle: f.libelle.trim(),
      note: sansNote ? null : note,
      sur,
      coef: coef === null ? 1 : coef,
      date: f.date,
      ...(dispense ? { mention: f.mention } : {}),
    });
  };
  return (
    <Modal open onClose={onClose} title={f.id ? 'Modifier la note' : 'Nouvelle note'} size="md"
      footer={(
        <>
          {f.id && <Button variant="ghost" onClick={() => onDelete(f)} style={{ color: 'var(--neg)', marginRight: 'auto' }}>Supprimer</Button>}
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button onClick={enregistrer} disabled={!ok}>Enregistrer</Button>
        </>
      )}>
      <div className="flex flex-col gap-4">
        <Field label="Ressource">
          <Select value={f.ressource} onChange={set('ressource')}>
            <option value="">Choisir…</option>
            {groupes.map(g => (
              <optgroup key={g.ue.id} label={`${g.ue.code} · ${g.ue.nom}`}>
                {g.res.map(r => <option key={r.code} value={r.code}>{r.code} · {r.nom}</option>)}
              </optgroup>
            ))}
          </Select>
        </Field>
        <Field label="Évaluation">
          <Input value={f.libelle} onChange={set('libelle')} placeholder="Contrôle continu 1" />
        </Field>
        <Seg fill label="Mention" value={f.mention} onChange={(v) => setF(p => ({ ...p, mention: v }))}
          options={MENTIONS_EVAL.map(m => ({ id: m.id, label: m.label }))} />
        {!dispense && <div className="f-grid3">
          <Field label="Note">
            <Input value={f.note} onChange={set('note')} inputMode="decimal" placeholder="À venir" />
          </Field>
          <Field label="Sur">
            <Input value={f.sur} onChange={set('sur')} inputMode="decimal" />
          </Field>
          <Field label="Coefficient">
            <Input value={f.coef} onChange={set('coef')} inputMode="decimal" />
          </Field>
        </div>}
        {erreur && <p className="text-xs t-neg">{erreur}</p>}
        <Field label="Date">
          <Input type="date" value={f.date} onChange={set('date')} />
        </Field>
      </div>
    </Modal>
  );
};

const NotesView = ({ data, commit, focus, signal }) => {
  const sem = data.semestres.find(s => s.id === data.semestreActif) || data.semestres[0];
  const evalsMap = useMemo(() => evalsParRessource(data.evaluations, sem.id), [data.evaluations, sem.id]);
  const resParCode = useMemo(() => Object.fromEntries(data.ressources.map(r => [r.code, r])), [data.ressources]);
  const stats = sem.ues.map(ue => ({ ue, ...statsUE(ue, evalsMap, sem.malus) }));
  const moyennes = stats.map(s => s.moyenne).filter(m => m !== null);
  const moyGen = moyennes.length ? moyennes.reduce((a, b) => a + b, 0) / moyennes.length : null;
  const validees = stats.filter(s => s.moyenne !== null && s.moyenne >= 10).length;

  const absences = useMemo(() => ((data.gea && data.gea.absences) || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date))), [data.gea]);
  const [ouverts, setOuverts] = useState(() => new Set(focus && focus.view === 'notes' && focus.matiere ? [focus.matiere] : []));
  const [form, setForm] = useState(null);
  const [maquette, setMaquette] = useState(false);
  const [reglerSem, setReglerSem] = useState(false);
  const [suppr, setSuppr] = useState(null);

  const vu = useRef(signal.n);
  useEffect(() => {
    if (signal.n === vu.current) return;
    vu.current = signal.n;
    if (signal.type === 'add') setForm({});
  }, [signal]);
  useEffect(() => {
    if (focus && focus.view === 'notes' && focus.matiere) {
      const el = document.querySelector(`[data-res="${focus.matiere}"]`);
      if (el) setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
    }
  }, [focus]);

  const basculer = (code) => setOuverts(prev => { const n = new Set(prev); if (n.has(code)) n.delete(code); else n.add(code); return n; });
  const enregistrer = (ev) => {
    commit(d => ({ ...d, evaluations: d.evaluations.some(e => e.id === ev.id) ? d.evaluations.map(e => (e.id === ev.id ? ev : e)) : [...d.evaluations, ev] }));
    setOuverts(prev => new Set(prev).add(ev.ressource));
    setForm(null);
  };
  const supprimer = () => {
    const { id, source } = suppr;
    commit(d => ({
      ...d,
      evaluations: d.evaluations.filter(e => e.id !== id),
      examensIgnores: source ? Array.from(new Set([...(d.examensIgnores || []), source])) : (d.examensIgnores || []),
    }));
    setSuppr(null); setForm(null);
  };
  const choisirSemestre = (id) => commit(d => ({ ...d, semestreActif: id }));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Notes" meta={(
        <button type="button" className="n-sem no-touch-grow" onClick={() => setReglerSem(true)} title="Dates du semestre">
          <CalendarDays size={14} />
          <span>{sem.nom}{sem.debut && sem.fin ? ` · ${periodeSemestre(sem)}` : sem.annee ? ` · ${sem.annee}` : ''}</span>
          {parseNum(sem.malus) ? <span className="t-neg">· malus {fmtNote(parseNum(sem.malus))}</span> : null}
        </button>
      )}>
        {data.semestres.length > 1 && (
          <Seg label="Semestre" value={sem.id} onChange={choisirSemestre} options={data.semestres.map(s => ({ id: s.id, label: s.nom }))} />
        )}
        <Button variant="secondary" onClick={() => setMaquette(true)}><Layers size={15} /> Maquette</Button>
        <Button className="only-desk" onClick={() => setForm({})}><Plus size={15} /> Note</Button>
      </PageHeader>

      <Strip min={150}>
        <Kpi label="Moyenne" value={fmtNote(moyGen)} valueClass={clsNote(moyGen)}
          sub={stats.length ? `${validees}/${stats.length} UE ≥ 10` : null} />
        {stats.map(s => {
          const st = s.complet ? statutUE(s.moyenne) : null;
          return (
            <Kpi key={s.ue.id} label={s.ue.code} value={fmtNote(s.moyenne)} valueClass={clsNote(s.moyenne)}
              extra={st && <span className={`f-badge ${st.cls}`}>{st.label}</span>}
              sub={texteObjectif(s)}
              onClick={() => document.getElementById(`ue-${s.ue.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
          );
        })}
      </Strip>

      {stats.length === 0 && (
        <Card><Vide action={<Button variant="secondary" onClick={() => setMaquette(true)}><Layers size={15} /> Maquette</Button>}>Aucune UE</Vide></Card>
      )}

      {stats.map(s => {
        const { ue } = s;
        const st = s.complet ? statutUE(s.moyenne) : null;
        return (
          <Card key={ue.id} id={`ue-${ue.id}`} className="overflow-hidden n-ue">
            <div className="f-ph">
              <h2 className="min-w-0"><span className="t-muted f-num">{ue.code}</span> <span>{ue.nom}</span></h2>
              <span className="flex items-center gap-2 shrink-0">
                {st && <span className={`f-badge ${st.cls}`}>{st.label}</span>}
                <span className={`f-num n-moy ${clsNote(s.moyenne)}`}>{fmtNote(s.moyenne)}</span>
              </span>
            </div>
            {(parseNum(ue.bonus) || parseNum(sem.malus)) ? (
              <div className="n-bm f-num">
                {parseNum(ue.bonus) ? <span>Bonus {fmtNote(parseNum(ue.bonus))}</span> : null}
                {parseNum(sem.malus) ? <span>Malus {fmtNote(parseNum(sem.malus))}</span> : null}
              </div>
            ) : null}
            {ue.ressources.map((r, i) => {
              const res = resParCode[r.code] || { code: r.code, nom: r.code, couleur: '#a8a29e' };
              const evs = (evalsMap[r.code] || []).slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
              const moy = moyenneEvals(evs);
              const ouvert = ouverts.has(r.code);
              const aVenir = evs.filter(e => noteSur20(e) === null && !e.mention).length;
              const notees = evs.filter(e => noteSur20(e) !== null).length;
              return (
                <div key={r.code} className={i > 0 ? 'f-line' : ''} data-res={r.code}>
                  <button type="button" className="n-row f-row" onClick={() => basculer(r.code)} aria-expanded={ouvert}>
                    <span className="f-sq" style={{ background: res.couleur }} />
                    <span className="n-lib">
                      <span className="truncate t-ink font-medium">{res.nom}</span>
                      <span className="t-muted text-xs f-num truncate">
                        {res.code} · coef. {fmtNum(parseNum(r.coef))}{notees ? ` · ${pluriel(notees, 'note')}` : ''}{aVenir ? ` · ${aVenir} à venir` : ''}
                      </span>
                    </span>
                    <span className="n-track"><Track value={moy || 0} color={res.couleur} /></span>
                    <span className={`f-num font-semibold text-right ${clsNote(moy)}`}>{fmtNote(moy)}</span>
                    <ChevronDown size={15} className={`t-faint n-chev ${ouvert ? 'on' : ''}`} />
                  </button>
                  {ouvert && (
                    <div className="n-evals">
                      {evs.map(e => {
                        const v = parseNum(e.note);
                        return (
                          <div key={e.id} className="n-ev">
                            <span className="min-w-0 flex flex-col">
                              <span className="flex items-center gap-2 min-w-0">
                                {e.source && <CalendarDays size={13} className="t-faint shrink-0" />}
                                <span className="truncate t-ink">{e.libelle || 'Évaluation'}</span>
                              </span>
                              <span className="t-muted text-xs f-num">{dateCourteISO(e.date)}{coefEval(e) !== 1 ? ` · coef. ${fmtNum(coefEval(e))}` : ''}</span>
                            </span>
                            {e.mention
                              ? <span className="f-badge f-b-n">{(MENTIONS_EVAL.find(m => m.id === e.mention) || {}).badge || 'Dispensé'}</span>
                              : v === null
                              ? <span className="f-badge f-b-wait">À venir</span>
                              : <span className="f-num font-medium t-ink">{fmtNum(v)}<span className="t-muted">/{fmtNum(parseNum(e.sur) || 20)}</span></span>}
                            <RowActions onEdit={() => setForm(e)} onDelete={() => setSuppr(e)} />
                          </div>
                        );
                      })}
                      <button type="button" className="n-add" onClick={() => setForm({ ressource: r.code })}>
                        <Plus size={14} /> Ajouter une note
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
        );
      })}

      {absences.length > 0 && (
        <Card className="overflow-hidden">
          <PanelHead title="Absences">
            <span className="flex flex-wrap gap-1 justify-end">
              {Object.entries(absences.reduce((m, a) => { const k = a.statut.split(' ')[0]; m[k] = (m[k] || 0) + 1; return m; }, {}))
                .map(([k, n]) => <span key={k} className="f-badge f-b-n f-num">{k} {n}</span>)}
            </span>
          </PanelHead>
          {absences.map((a, i) => {
            const c = nettoyerCours({ id: `abs${i}`, debut: a.date, fin: a.date, titre: a.seance }, data.ressources);
            return (
              <div key={i} className={`n-abs ${i > 0 ? 'f-line' : ''}`}>
                <span className="f-sq" style={{ background: c.couleur }} />
                <span className="min-w-0 flex flex-col">
                  <span className="truncate t-ink font-medium">{c.titre}</span>
                  <span className="t-muted text-xs f-num">{a.date ? `${dateCourte(new Date(a.date))} · ${heure(new Date(a.date))}` : ''}</span>
                </span>
                <span className={`f-badge ${a.niveau === 'neg' ? 'f-b-neg' : a.niveau === 'ok' ? 'f-b-ok' : a.niveau === 'wait' ? 'f-b-wait' : 'f-b-n'} n-abs-st`} title={a.statut}>
                  {a.statut.length > 28 ? a.statut.split(' ')[0] : a.statut}
                </span>
              </div>
            );
          })}
        </Card>
      )}

      <EvalForm open={!!form} initial={form} sem={sem} ressources={data.ressources}
        onSave={enregistrer} onDelete={(e) => setSuppr(e)} onClose={() => setForm(null)} />
      <Confirm open={!!suppr} title="Supprimer la note" onClose={() => setSuppr(null)} onConfirm={supprimer}
        message={suppr ? `Supprimer « ${suppr.libelle || 'Évaluation'} » ?` : ''} />
      <MaquetteModal open={maquette} data={data} commit={commit} onClose={() => setMaquette(false)} />
      <SemestreModal open={reglerSem} sem={sem} onClose={() => setReglerSem(false)}
        onSave={(v) => { commit(d => ({ ...d, semestres: d.semestres.map(s => (s.id === sem.id ? { ...s, ...v } : s)) })); setReglerSem(false); }} />
    </div>
  );
};

const periodeSemestre = (s) => {
  const f = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return s.debut && s.fin ? `${f(s.debut)} – ${f(s.fin)}` : '';
};

// Dates et malus du semestre, modifiables depuis l'en-tête des notes
const SemestreModal = ({ open, sem, onSave, onClose }) => {
  const [f, setF] = useState(null);
  useEffect(() => { if (open) setF({ debut: sem.debut || '', fin: sem.fin || '', malus: sem.malus ?? '' }); }, [open, sem]);
  if (!open || !f) return null;
  const malus = String(f.malus).trim() === '' ? '' : parseNum(f.malus);
  const erreur = (f.debut && f.fin && f.fin < f.debut) || malus === null;
  return (
    <Modal open onClose={onClose} title={sem.nom || 'Semestre'} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={() => onSave({ debut: f.debut, fin: f.fin, malus: malus === '' ? '' : malus })} disabled={erreur}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <div className="f-grid2">
          <Field label="Début"><Input type="date" value={f.debut} onChange={(e) => setF(p => ({ ...p, debut: e.target.value }))} /></Field>
          <Field label="Fin"><Input type="date" value={f.fin} min={f.debut || undefined} onChange={(e) => setF(p => ({ ...p, fin: e.target.value }))} /></Field>
        </div>
        <Field label="Malus"><Input value={f.malus} inputMode="decimal" placeholder="0" onChange={(e) => setF(p => ({ ...p, malus: e.target.value }))} /></Field>
      </div>
    </Modal>
  );
};

// ============================================================
// MAQUETTE — semestres, UE, ressources et coefficients
// ============================================================

const MaquetteModal = ({ open, data, commit, onClose }) => {
  const [d, setD] = useState(null);
  const [onglet, setOnglet] = useState('ue');
  useEffect(() => {
    if (open) setD({ semestres: JSON.parse(JSON.stringify(data.semestres)), ressources: JSON.parse(JSON.stringify(data.ressources)), actif: data.semestreActif });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open || !d) return null;
  const sem = d.semestres.find(s => s.id === d.actif) || d.semestres[0];
  const majSem = (fn) => setD(prev => ({ ...prev, semestres: prev.semestres.map(s => (s.id === sem.id ? fn(s) : s)) }));
  const majUE = (ueId, fn) => majSem(s => ({ ...s, ues: s.ues.map(u => (u.id === ueId ? fn(u) : u)) }));
  const majRes = (i, k, v) => setD(prev => ({ ...prev, ressources: prev.ressources.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));

  const nouveauSemestre = (copie) => {
    const n = d.semestres.length + 1;
    const s = copie
      ? { ...JSON.parse(JSON.stringify(sem)), id: uid('sem'), nom: `S${n}`, ues: sem.ues.map(u => ({ ...JSON.parse(JSON.stringify(u)), id: uid('ue') })) }
      : { id: uid('sem'), nom: `S${n}`, annee: sem.annee || '', malus: '', ues: [] };
    setD(prev => ({ ...prev, semestres: [...prev.semestres, s], actif: s.id }));
  };
  const supprimerSemestre = () => {
    if (d.semestres.length < 2) return;
    if (!window.confirm(`Supprimer ${sem.nom} et toutes ses notes ?`)) return;
    setD(prev => { const reste = prev.semestres.filter(s => s.id !== sem.id); return { ...prev, semestres: reste, actif: reste[reste.length - 1].id }; });
  };
  const enregistrer = () => {
    const ids = new Set(d.semestres.map(s => s.id));
    const ressources = d.ressources.filter(r => String(r.code || '').trim()).map(r => ({
      ...r, code: r.code.trim(), nom: String(r.nom || '').trim() || r.code.trim(),
      alias: Array.isArray(r.alias) ? r.alias : String(r.alias || '').split(',').map(a => a.trim()).filter(Boolean),
    }));
    commit(x => ({ ...x, semestres: d.semestres, ressources, semestreActif: ids.has(d.actif) ? d.actif : d.semestres[0].id,
      evaluations: x.evaluations.filter(e => ids.has(e.semestreId)) }));
    onClose();
  };
  const aliasTexte = (r) => (Array.isArray(r.alias) ? r.alias.join(', ') : r.alias || '');

  return (
    <Modal open onClose={onClose} title="Maquette" size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4">
        <div className="f-tabs">
          <button type="button" className={`f-tab ${onglet === 'ue' ? 'on' : ''}`} onClick={() => setOnglet('ue')}>Semestres et UE</button>
          <button type="button" className={`f-tab ${onglet === 'res' ? 'on' : ''}`} onClick={() => setOnglet('res')}>Ressources</button>
        </div>

        {onglet === 'ue' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Seg label="Semestre" value={sem.id} onChange={(id) => setD(p => ({ ...p, actif: id }))} options={d.semestres.map(s => ({ id: s.id, label: s.nom || '—' }))} />
              <Button variant="ghost" size="sm" onClick={() => nouveauSemestre(false)}><Plus size={14} /> Semestre</Button>
              <Button variant="ghost" size="sm" onClick={() => nouveauSemestre(true)}><Copy size={14} /> Dupliquer</Button>
              {d.semestres.length > 1 && <Button variant="ghost" size="sm" onClick={supprimerSemestre} style={{ color: 'var(--neg)' }}><Trash2 size={14} /> Supprimer</Button>}
            </div>
            <div className="f-grid2">
              <Field label="Nom"><Input value={sem.nom} onChange={(e) => majSem(s => ({ ...s, nom: e.target.value }))} /></Field>
              <Field label="Année"><Input value={sem.annee || ''} onChange={(e) => majSem(s => ({ ...s, annee: e.target.value }))} placeholder="2026-2027" /></Field>
              <Field label="Début"><Input type="date" value={sem.debut || ''} onChange={(e) => majSem(s => ({ ...s, debut: e.target.value }))} /></Field>
              <Field label="Fin"><Input type="date" value={sem.fin || ''} onChange={(e) => majSem(s => ({ ...s, fin: e.target.value }))} /></Field>
              <Field label="Malus"><Input value={sem.malus ?? ''} inputMode="decimal" placeholder="0" onChange={(e) => majSem(s => ({ ...s, malus: e.target.value }))} /></Field>
            </div>
            {sem.ues.map(ue => {
              const somme = ue.ressources.reduce((t, r) => t + (parseNum(r.coef) || 0), 0);
              return (
                <div key={ue.id} className="f-inset">
                  <div className="mq-ue">
                    <Field label="Code"><Input value={ue.code} onChange={(e) => majUE(ue.id, u => ({ ...u, code: e.target.value }))} /></Field>
                    <Field label="Intitulé"><Input value={ue.nom} onChange={(e) => majUE(ue.id, u => ({ ...u, nom: e.target.value }))} /></Field>
                    <Field label="Bonus"><Input value={ue.bonus ?? ''} inputMode="decimal" onChange={(e) => majUE(ue.id, u => ({ ...u, bonus: e.target.value }))} /></Field>
                    <IconButton label="Supprimer l'UE" danger className="mq-del"
                      onClick={() => { if (window.confirm(`Supprimer ${ue.code || 'cette UE'} ?`)) majSem(s => ({ ...s, ues: s.ues.filter(u => u.id !== ue.id) })); }}>
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                  <div className="f-box">
                    {ue.ressources.map((r, j) => (
                      <div key={j} className="mq-res">
                        <Select value={r.code} onChange={(e) => majUE(ue.id, u => ({ ...u, ressources: u.ressources.map((x, k) => (k === j ? { ...x, code: e.target.value } : x)) }))} className="f-field-sm">
                          {!d.ressources.some(x => x.code === r.code) && <option value={r.code}>{r.code || 'Choisir…'}</option>}
                          {d.ressources.map(x => <option key={x.code} value={x.code}>{x.code} · {x.nom}</option>)}
                        </Select>
                        <Input value={r.coef ?? ''} inputMode="decimal" className="f-field-sm text-right" aria-label="Coefficient"
                          onChange={(e) => majUE(ue.id, u => ({ ...u, ressources: u.ressources.map((x, k) => (k === j ? { ...x, coef: e.target.value } : x)) }))} />
                        <IconButton label="Retirer" danger onClick={() => majUE(ue.id, u => ({ ...u, ressources: u.ressources.filter((_, k) => k !== j) }))}><X size={14} /></IconButton>
                      </div>
                    ))}
                    <div className="mq-foot">
                      <Button variant="ghost" size="sm" onClick={() => majUE(ue.id, u => ({ ...u, ressources: [...u.ressources, { code: d.ressources[0]?.code || '', coef: 1 }] }))}>
                        <Plus size={14} /> Ressource
                      </Button>
                      <span className="t-muted f-num text-xs">Σ coef. {fmtNum(somme)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            <Button variant="secondary" onClick={() => majSem(s => ({ ...s, ues: [...s.ues, { id: uid('ue'), code: `UE${(s.nom || 'S').replace(/\D/g, '') || ''}.${s.ues.length + 1}`, nom: '', ects: 10, bonus: 0, ressources: [] }] }))}>
              <Plus size={15} /> UE
            </Button>
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="f-box">
              {d.ressources.map((r, i) => (
                <div key={i} className="mq-r">
                  <input type="color" value={r.couleur || '#a8a29e'} onChange={(e) => majRes(i, 'couleur', e.target.value)} className="f-color" aria-label="Couleur" />
                  <Input value={r.code} onChange={(e) => majRes(i, 'code', e.target.value)} className="f-field-sm" aria-label="Code" placeholder="R1.01" />
                  <Input value={r.nom} onChange={(e) => majRes(i, 'nom', e.target.value)} className="f-field-sm" aria-label="Intitulé" placeholder="Intitulé" />
                  <Input value={aliasTexte(r)} onChange={(e) => majRes(i, 'alias', e.target.value)} className="f-field-sm mq-alias" aria-label="Alias" placeholder="Alias" />
                  <IconButton label="Supprimer" danger onClick={() => setD(p => ({ ...p, ressources: p.ressources.filter((_, j) => j !== i) }))}><Trash2 size={14} /></IconButton>
                </div>
              ))}
            </div>
            <Button variant="secondary" onClick={() => setD(p => ({ ...p, ressources: [...p.ressources, { code: '', nom: '', alias: [], couleur: PALETTE[p.ressources.length % PALETTE.length] }] }))}>
              <Plus size={15} /> Ressource
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
};
