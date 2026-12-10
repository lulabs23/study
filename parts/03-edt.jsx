
// Ligne d'une liste à filets (paramètres, détails)
const Ligne = ({ label, children, onClick, icon: Icon }) => {
  const inner = (
    <>
      {Icon && <Icon size={16} className="t-muted shrink-0" />}
      <span className="flex-1 min-w-0 text-left t-ink">{label}</span>
      {children}
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} className="f-ln f-ln-btn">{inner}</button>
    : <div className="f-ln">{inner}</div>;
};

// ============================================================
// EMPLOI DU TEMPS
// ============================================================

const HEURE_PX = 46;

// Répartit les cours qui se chevauchent sur plusieurs colonnes
const placerCours = (liste) => {
  const tries = liste.slice().sort((a, b) => a.debut - b.debut || b.fin - a.fin);
  const out = [];
  let groupe = [], finGroupe = 0;
  const fermer = () => {
    const lanes = [];
    groupe.forEach(c => {
      let l = lanes.findIndex(f => f <= c.debut.getTime());
      if (l < 0) { l = lanes.length; lanes.push(0); }
      lanes[l] = c.fin.getTime();
      out.push({ c, lane: l });
    });
    const n = lanes.length;
    out.slice(out.length - groupe.length).forEach(o => { o.lanes = n; });
    groupe = []; finGroupe = 0;
  };
  tries.forEach(c => {
    if (groupe.length && c.debut.getTime() >= finGroupe) fermer();
    groupe.push(c);
    finGroupe = Math.max(finGroupe, c.fin.getTime());
  });
  if (groupe.length) fermer();
  return out;
};

const CoursLigne = ({ c, onClick, enCours }) => (
  <button type="button" className={`edt-row ${c.examen ? 'exam' : ''} ${enCours ? 'now' : ''} ${c.masque ? 'masque' : ''}`} style={{ '--c': c.couleur }} onClick={onClick}>
    <span className="edt-h f-num"><b>{heure(c.debut)}</b><span>{heure(c.fin)}</span></span>
    <span className="edt-bar" />
    <span className="edt-c">
      <span className="edt-t">
        <span className="truncate">{c.titre}</span>
        {c.type && <span className="f-badge f-b-n">{c.type}</span>}
        {c.examen && <span className="f-badge f-b-wait">Examen</span>}
      </span>
      {(c.salle || c.enseignant) && (
        <span className="edt-m">
          {c.salle && <span><MapPin size={12} />{c.salle}</span>}
          {c.enseignant && <span className="truncate"><UserIcon size={12} />{c.enseignant}</span>}
        </span>
      )}
    </span>
  </button>
);

const CoursModal = ({ cours: c, onClose, onGoto, compteurs, onEdit }) => {
  if (!c) return null;
  const n = c.code ? compteurs(c.code) : null;
  return (
    <Modal open onClose={onClose} title={c.titre} size="sm"
      footer={<Button variant="secondary" onClick={onEdit}><Pencil size={14} /> Modifier</Button>}>
      <div className="flex flex-col gap-4">
        <div className="f-box">
          <Ligne label="Date"><span className="t-ink3">{dateLongue(c.debut)}</span></Ligne>
          <Ligne label="Horaire"><span className="t-ink3 f-num">{heure(c.debut)} – {heure(c.fin)} · {duree(c.minutes)}</span></Ligne>
          {(c.type || c.examen) && (
            <Ligne label="Type">
              <span className="flex gap-1">
                {c.type && <span className="f-badge f-b-n">{c.type}</span>}
                {c.examen && <span className="f-badge f-b-wait">Examen</span>}
              </span>
            </Ligne>
          )}
          {c.salle && <Ligne label="Salle"><span className="t-ink3">{c.salle}</span></Ligne>}
          {c.enseignant && <Ligne label="Enseignant"><span className="t-ink3 text-right">{c.enseignant}</span></Ligne>}
          {c.groupes && <Ligne label="Groupes"><span className="t-ink3 text-right">{c.groupes}</span></Ligne>}
          {c.code && <Ligne label="Ressource"><span className="t-ink3 f-num">{c.code}</span></Ligne>}
          {c.titreBrut && c.titreBrut !== c.titre && <Ligne label="Intitulé"><span className="t-muted text-right text-xs">{c.titreBrut}</span></Ligne>}
          {(c.modifie || c.masque) && (
            <Ligne label="Modifié">
              <span className="flex gap-1">
                {c.regle && <span className="f-badge f-b-n">Tous les cours de cet intitulé</span>}
                {c.masque && <span className="f-badge f-b-n">Masqué</span>}
              </span>
            </Ligne>
          )}
        </div>
        {n && (
          <div className="edt-liens">
            <button type="button" className="f-chip" onClick={() => onGoto('notes', c.code)}>
              <GraduationCap size={14} /> Notes <span className="t-muted f-num">{fmtNote(n.moyenne)}</span>
            </button>
            <button type="button" className="f-chip" onClick={() => onGoto('fiches', c.code)}>
              <FileText size={14} /> Fiches <span className="t-muted f-num">{n.fiches}</span>
            </button>
            <button type="button" className="f-chip" onClick={() => onGoto('qcm', c.code)}>
              <ListChecks size={14} /> QCM <span className="t-muted f-num">{n.qcms}</span>
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};

const TYPES_COURS = [{ id: '', label: '—' }, { id: 'CM', label: 'CM' }, { id: 'TD', label: 'TD' }, { id: 'TP', label: 'TP' }, { id: 'CC', label: 'CC' }];

const CoursEdit = ({ cours: c, ressources, modifs, onSave, onClose }) => {
  const [portee, setPortee] = useState('id');
  const [f, setF] = useState(null);
  useEffect(() => {
    if (!c) return;
    setPortee('id');
    setF({ titre: c.titre, code: c.code, type: c.type, examen: c.examen, salle: c.salle, masque: c.masque });
  }, [c, modifs]);
  if (!c || !f) return null;
  const cle = portee === 'id' ? `id:${c.id}` : cleModifTitre(c.titreBrut);
  const existant = modifs[cle];
  const brut = nettoyerCours({ id: c.id, debut: c.debut.toISOString(), fin: c.fin.toISOString(), ...(c.source || { titre: c.titreBrut, lieu: c.salle }) }, ressources, {});
  const enregistrer = () => {
    const ressource = ressources.find(r => r.code === f.code);
    const m = {};
    if (f.code !== brut.code) m.code = f.code;
    const titreDefaut = ressource ? ressource.nom : brut.titre;
    if (f.titre.trim() && f.titre.trim() !== titreDefaut) m.titre = f.titre.trim();
    if (f.type !== brut.type || (existant && existant.type !== undefined)) m.type = f.type;
    if (f.examen !== c.examen || existant?.examen !== undefined) m.examen = f.examen;
    if (portee === 'id' && f.salle !== brut.salle) m.salle = f.salle;
    if (f.masque) m.masque = true;
    onSave(cle, Object.keys(m).length ? m : null, portee === 'titre' ? `id:${c.id}` : null);
  };
  return (
    <Modal open onClose={onClose} title="Modifier le cours" size="sm"
      footer={(
        <>
          {existant && <Button variant="ghost" onClick={() => onSave(cle, null)} style={{ marginRight: 'auto' }}><RotateCcw size={14} /> Rétablir</Button>}
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button onClick={enregistrer}>Enregistrer</Button>
        </>
      )}>
      <div className="flex flex-col gap-4">
        <Field label="Appliquer à" as="div">
          <Seg fill label="Portée" value={portee} onChange={setPortee}
            options={[{ id: 'id', label: 'Ce cours' }, { id: 'titre', label: 'Tous les cours identiques' }]} />
        </Field>
        <p className="t-muted text-xs f-mono">{c.titreBrut}</p>
        <Field label="Matière">
          <Select value={f.code} onChange={(e) => {
            const r = ressources.find(x => x.code === e.target.value);
            setF(p => ({ ...p, code: e.target.value, titre: r ? r.nom : brut.titre }));
          }}>
            <option value="">Aucune</option>
            {ressources.map(r => <option key={r.code} value={r.code}>{r.code} · {r.nom}</option>)}
          </Select>
        </Field>
        <Field label="Intitulé affiché"><Input value={f.titre} onChange={(e) => setF(p => ({ ...p, titre: e.target.value }))} /></Field>
        <Field label="Type" as="div">
          <Seg fill label="Type" value={f.type} onChange={(v) => setF(p => ({ ...p, type: v, examen: v === 'CC' ? true : p.examen }))} options={TYPES_COURS} />
        </Field>
        {portee === 'id' && <Field label="Salle"><Input value={f.salle} onChange={(e) => setF(p => ({ ...p, salle: e.target.value }))} /></Field>}
        <div className="f-box">
          <Ligne label="Examen"><Switch on={f.examen} onChange={(v) => setF(p => ({ ...p, examen: v }))} label="Examen" /></Ligne>
          <Ligne label="Masquer"><Switch on={f.masque} onChange={(v) => setF(p => ({ ...p, masque: v }))} label="Masquer" /></Ligne>
        </div>
      </div>
    </Modal>
  );
};

const EdtView = ({ cours: tousCours, majLe, onRefresh, refreshing, onImportIcs, onOpenSettings, onGoto, compteurs, ressources, modifs, onModif }) => {
  const [lundi, setLundi] = useState(() => { const t = new Date(); return startOfWeek(t.getDay() === 0 ? addDays(t, 1) : t); });
  const [jour, setJour] = useState(() => { const t = new Date(); return t.getDay() === 0 ? 0 : jourIdx(t); });
  const [mode, setMode] = useState(() => LS.get('etudes_edt_mode', typeof window !== 'undefined' && window.innerWidth < 768 ? 'jour' : 'semaine'));
  const [detailId, setDetailId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [voirMasques, setVoirMasques] = useState(false);
  const [sansCM, setSansCM] = useState(() => LS.get('etudes_edt_cm') === '1');
  useEffect(() => { LS.set('etudes_edt_cm', sansCM ? '1' : ''); }, [sansCM]);
  const cours = useMemo(() => tousCours.filter(c => (voirMasques || !c.masque) && !(sansCM && c.type === 'CM' && !c.examen)), [tousCours, voirMasques, sansCM]);
  const aDesCM = useMemo(() => tousCours.some(c => c.type === 'CM'), [tousCours]);
  // Un seul bouton, à chaque appui : CM masqués → tous les cours (masqués compris) → affichage normal
  const affichage = voirMasques ? 'tout' : sansCM ? 'sansCM' : 'normal';
  const changerAffichage = () => {
    if (voirMasques) { setVoirMasques(false); setSansCM(false); }
    else if (sansCM) { setSansCM(false); setVoirMasques(true); }
    else setSansCM(true);
  };
  const detail = detailId ? tousCours.find(c => c.id === detailId) : null;
  const enEdition = editId ? tousCours.find(c => c.id === editId) : null;
  const setDetail = (c) => setDetailId(c ? c.id : null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  useEffect(() => { LS.set('etudes_edt_mode', mode); }, [mode]);

  const semaine = useMemo(() => {
    const fin = addDays(lundi, 7);
    return cours.filter(c => c.debut >= lundi && c.debut < fin);
  }, [cours, lundi]);
  const nbJours = semaine.some(c => jourIdx(c.debut) >= 5) ? (semaine.some(c => jourIdx(c.debut) === 6) ? 7 : 6) : 5;
  const jourAff = Math.min(jour, nbJours - 1);
  const jours = Array.from({ length: nbJours }, (_, i) => addDays(lundi, i));
  const parJour = jours.map((_, i) => semaine.filter(c => jourIdx(c.debut) === i).sort((a, b) => a.debut - b.debut));
  const totalMin = semaine.reduce((s, c) => s + c.minutes, 0);
  const aujourdhui = startOfDay(now);

  const allerSemaine = (n) => setLundi(l => addDays(l, 7 * n));
  const allerAujourdhui = () => {
    const t = new Date();
    setLundi(startOfWeek(t.getDay() === 0 ? addDays(t, 1) : t));
    setJour(t.getDay() === 0 ? 0 : jourIdx(t));
  };
  const changerJour = (delta) => {
    let j = jourAff + delta;
    if (j < 0) { allerSemaine(-1); j = 4; } else if (j >= nbJours) { allerSemaine(1); j = 0; }
    setJour(j);
  };

  // Balayage horizontal sur la liste du jour
  const touche = useRef(null);
  const onTouchStart = (e) => { const t = e.touches[0]; touche.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e) => {
    if (!touche.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touche.current.x, dy = t.clientY - touche.current.y;
    touche.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) changerJour(dx < 0 ? 1 : -1);
  };

  const nbMasques = useMemo(() => {
    const fin = addDays(lundi, 7);
    return tousCours.filter(c => c.masque && c.debut >= lundi && c.debut < fin).length;
  }, [tousCours, lundi]);

  const examens = useMemo(() => {
    const limite = addDays(now, 60);
    return cours.filter(c => c.examen && c.fin >= now && c.debut <= limite).slice(0, 8);
  }, [cours, now]);

  const titreMaj = `Actualiser · ${horodatage(majLe)}`;

  if (!tousCours.length) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Emploi du temps">
          <IconButton label={titreMaj} onClick={onRefresh} className="f-ibtn-bd">
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          </IconButton>
        </PageHeader>
        <Card>
          <Vide action={(
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" onClick={onImportIcs}><Upload size={15} /> Importer un .ics</Button>
              <Button variant="secondary" onClick={onOpenSettings}><CircleUser size={15} /> Profil</Button>
            </div>
          )}>Aucun cours</Vide>
        </Card>
      </div>
    );
  }

  // Grille semaine : de 8 h à 19 h, élargie si un cours déborde
  const minsSemaine = semaine.flatMap(c => [minutesDuJour(c.debut), sameDay(c.debut, c.fin) ? minutesDuJour(c.fin) : 24 * 60]);
  const debutG = Math.min(8 * 60, ...minsSemaine.filter((_, i) => i % 2 === 0).map(m => Math.floor(m / 60) * 60));
  const finG = Math.max(19 * 60, ...minsSemaine.filter((_, i) => i % 2 === 1).map(m => Math.ceil(m / 60) * 60));
  const heures = [];
  for (let h = debutG / 60; h <= finG / 60; h++) heures.push(h);
  const posNow = (minutesDuJour(now) - debutG) / 60 * HEURE_PX;

  const listeJour = parJour[jourAff] || [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Emploi du temps" meta={totalMin ? duree(totalMin) : null} actionsClassName="edt-outils">
        <div className="edt-nav">
          <IconButton label="Semaine précédente" onClick={() => allerSemaine(-1)} className="f-ibtn-bd"><ChevronLeft size={16} /></IconButton>
          <button type="button" className="edt-sem f-num" onClick={allerAujourdhui} title="Revenir à aujourd'hui">
            <span className="edt-sem-l">{libelleSemaine(lundi, nbJours)}</span>
            <span className="edt-sem-c">{`${lundi.getDate()}/${lundi.getMonth() + 1}\u2009–\u2009${addDays(lundi, nbJours - 1).getDate()}/${addDays(lundi, nbJours - 1).getMonth() + 1}`}</span>
          </button>
          <IconButton label="Semaine suivante" onClick={() => allerSemaine(1)} className="f-ibtn-bd"><ChevronRight size={16} /></IconButton>
        </div>
        <Seg label="Affichage" value={mode} onChange={setMode} options={[{ id: 'jour', label: 'Jour' }, { id: 'semaine', label: 'Semaine' }]} />
        {(() => {
          const titre = affichage === 'normal' ? 'Masquer les CM'
            : affichage === 'sansCM' ? `Afficher tous les cours${nbMasques ? `, masqués compris (${nbMasques})` : ''}`
            : 'Revenir à l’affichage habituel';
          return (
            <button type="button" onClick={changerAffichage} title={titre} aria-label={titre}
              className={`f-ibtn f-ibtn-bd edt-cm ${affichage === 'sansCM' ? 'off' : ''} ${affichage === 'tout' ? 'f-ibtn-on' : ''} ${aDesCM || nbMasques > 0 || affichage !== 'normal' ? '' : 'edt-vide'}`}>
              {affichage === 'tout' ? <Eye size={15} /> : 'CM'}
            </button>
          );
        })()}
        <IconButton label={titreMaj} onClick={onRefresh} className="f-ibtn-bd only-desk">
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
        </IconButton>
      </PageHeader>

      {mode === 'jour' ? (
        <>
          <div className="edt-days" style={{ gridTemplateColumns: `repeat(${nbJours}, minmax(0, 1fr))` }}>
            {jours.map((d, i) => {
              const liste = parJour[i];
              return (
                <button key={i} type="button" onClick={() => setJour(i)}
                  className={`edt-day no-touch-grow ${i === jourAff ? 'on' : ''} ${sameDay(d, aujourdhui) ? 'today' : ''}`}>
                  <span className="edt-day-l">{JOURS_COURTS[i]}</span>
                  <b className="f-num">{d.getDate()}</b>
                  <span className="edt-dots">
                    {liste.slice(0, 5).map(c => <i key={c.id} style={{ background: c.examen ? 'var(--m-wait)' : c.couleur }} />)}
                  </span>
                </button>
              );
            })}
          </div>
          <Card className="overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div className="f-ph">
              <h2 className="first-up">{dateLongue(jours[jourAff])}</h2>
              <span className="t-muted f-num text-xs">{listeJour.length ? duree(listeJour.reduce((s, c) => s + c.minutes, 0)) : ''}</span>
            </div>
            {listeJour.length === 0 ? <Vide>Aucun cours</Vide> : listeJour.map((c, i) => {
              const pause = i > 0 ? (c.debut - listeJour[i - 1].fin) / 60000 : 0;
              return (
                <React.Fragment key={c.id}>
                  {pause >= 30 && <div className="edt-pause f-num"><span>{duree(pause)}</span></div>}
                  <CoursLigne c={c} enCours={now >= c.debut && now < c.fin} onClick={() => setDetail(c)} />
                </React.Fragment>
              );
            })}
          </Card>
        </>
      ) : (
        <Card className="overflow-hidden">
          <div className="edt-wk" style={{ '--cols': nbJours }}>
            <div className="edt-wh">
              <span />
              {jours.map((d, i) => (
                <button key={i} type="button" className={`edt-wd no-touch-grow ${sameDay(d, aujourdhui) ? 'today' : ''}`}
                  onClick={() => { setJour(i); setMode('jour'); }}>
                  <span>{JOURS_COURTS[i]}</span><b className="f-num">{d.getDate()}</b>
                </button>
              ))}
            </div>
            <div className="edt-wb" style={{ height: (finG - debutG) / 60 * HEURE_PX }}>
              <div className="edt-axis">
                {heures.map(h => <span key={h} className="f-num" style={{ top: (h * 60 - debutG) / 60 * HEURE_PX }}>{h}h</span>)}
              </div>
              {jours.map((d, i) => (
                <div key={i} className={`edt-col ${sameDay(d, aujourdhui) ? 'today' : ''}`}>
                  {placerCours(parJour[i]).map(({ c, lane, lanes }) => {
                    const top = (minutesDuJour(c.debut) - debutG) / 60 * HEURE_PX;
                    const h = Math.max(18, c.minutes / 60 * HEURE_PX - 2);
                    return (
                      <button key={c.id} type="button" onClick={() => setDetail(c)}
                        className={`edt-blk no-touch-grow ${c.examen ? 'exam' : ''} ${c.masque ? 'masque' : ''}`}
                        style={{ '--c': c.couleur, top, height: h, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}>
                        <b>{c.titre}</b>
                        {h > 34 && <span className="f-num">{heure(c.debut)}{c.salle ? ` · ${c.salle}` : ''}</span>}
                        {h > 54 && c.type && <span>{c.examen ? 'Examen' : c.type}</span>}
                      </button>
                    );
                  })}
                  {sameDay(d, aujourdhui) && posNow > 0 && posNow < (finG - debutG) / 60 * HEURE_PX && <span className="edt-now" style={{ top: posNow }} />}
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {examens.length > 0 && (
        <Card className="overflow-hidden">
          <PanelHead title="Examens à venir"><span className="t-muted f-num text-xs">{examens.length}</span></PanelHead>
          {examens.map(c => (
            <button key={c.id} type="button" className="edt-ex f-row" onClick={() => setDetail(c)}>
              <span className="f-sq" style={{ background: c.couleur }} />
              <span className="truncate t-ink font-medium">{c.titre}</span>
              <span className="t-muted f-num text-right">{dateCourte(c.debut)} · {heure(c.debut)}</span>
            </button>
          ))}
        </Card>
      )}

      <CoursModal cours={enEdition ? null : detail} onClose={() => setDetail(null)} compteurs={compteurs}
        onEdit={() => setEditId(detail.id)}
        onGoto={(v, code) => { setDetail(null); onGoto(v, code); }} />
      <CoursEdit cours={enEdition} ressources={ressources} modifs={modifs} onClose={() => setEditId(null)}
        onSave={(cle, valeur, aRetirer) => { onModif(cle, valeur, aRetirer); setEditId(null); setDetailId(null); }} />
    </div>
  );
};
