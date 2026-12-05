
// ============================================================
// FICHES DE COURS
// ============================================================

// Matières proposées : ressources du semestre actif, puis matières libres déjà utilisées
const useMatieres = (data) => useMemo(() => {
  const sem = data.semestres.find(s => s.id === data.semestreActif) || data.semestres[0];
  const codes = new Set(sem ? sem.ues.flatMap(u => u.ressources.map(r => r.code)) : []);
  const duSemestre = data.ressources.filter(r => codes.has(r.code));
  const autresRes = data.ressources.filter(r => !codes.has(r.code));
  const liste = [...duSemestre, ...autresRes];
  const libres = Array.from(new Set([...data.fiches, ...data.qcms, ...(data.podcasts || []), ...(data.flashcards || [])].map(x => String(x.matiere || '').trim())
    .filter(v => v && !trouverRessource(data.ressources, v)))).sort((a, b) => a.localeCompare(b, 'fr'));
  return { ressources: liste, libres };
}, [data.semestres, data.semestreActif, data.ressources, data.fiches, data.qcms, data.podcasts, data.flashcards]);

// Regroupe des éléments par matière, dans l'ordre des ressources
const grouperParMatiere = (items, ressources) => {
  const groupes = new Map();
  items.forEach(x => {
    const info = infoMatiere(ressources, x.matiere);
    if (!groupes.has(info.cle)) groupes.set(info.cle, { info, items: [] });
    groupes.get(info.cle).items.push(x);
  });
  const ordre = (g) => { const i = ressources.findIndex(r => r.code === g.info.code); return i < 0 ? 999 : i; };
  return Array.from(groupes.values()).sort((a, b) => ordre(a) - ordre(b) || a.info.nom.localeCompare(b.info.nom, 'fr'));
};

const MatiereChamp = ({ value, onChange, matieres }) => {
  const connue = !value || matieres.ressources.some(r => r.code === value) || matieres.libres.includes(value);
  const [libre, setLibre] = useState(!connue);
  if (libre) {
    return (
      <div className="flex gap-2">
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Matière" autoFocus />
        <Button variant="secondary" className="f-btn-icon" title="Liste" aria-label="Liste" onClick={() => { setLibre(false); onChange(''); }}><ListIcon size={15} /></Button>
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <SelectMatiere value={value || ''} onChange={onChange} ressources={matieres.ressources} libres={matieres.libres} />
      <Button variant="secondary" className="f-btn-icon" title="Autre matière" aria-label="Autre matière" onClick={() => setLibre(true)}><Pencil size={14} /></Button>
    </div>
  );
};

const OUTILS_MD = [
  { label: 'Titre', icon: Heading, avant: '## ', ligne: true },
  { label: 'Gras', icon: Bold, avant: '**', apres: '**' },
  { label: 'Surligner', icon: Highlighter, avant: '==', apres: '==' },
  { label: 'Liste', icon: ListIcon, avant: '- ', ligne: true },
  { label: 'Encadré', icon: TextQuote, avant: '> ', ligne: true },
  { label: 'Tableau', icon: TableIcon, bloc: '\n| Colonne | Colonne |\n| --- | --- |\n|  |  |\n' },
];

const FicheEditor = ({ open, initial, matieres, onSave, onClose }) => {
  const [f, setF] = useState(null);
  const [vue, setVue] = useState('ecrire');
  const zone = useRef(null);
  useEffect(() => {
    if (open) { setF({ titre: '', matiere: '', contenu: '', ...initial }); setVue('ecrire'); }
  }, [open, initial]);
  if (!open || !f) return null;

  const outil = (o) => {
    const ta = zone.current;
    if (!ta) return;
    const { selectionStart: s, selectionEnd: e, value } = ta;
    let v, curseur;
    if (o.bloc) {
      v = value.slice(0, e) + o.bloc + value.slice(e);
      curseur = e + o.bloc.length;
    } else if (o.ligne) {
      const deb = value.lastIndexOf('\n', s - 1) + 1;
      const bloc = value.slice(deb, e).split('\n').map(l => o.avant + l).join('\n');
      v = value.slice(0, deb) + bloc + value.slice(e);
      curseur = deb + bloc.length;
    } else {
      const sel = value.slice(s, e);
      v = value.slice(0, s) + o.avant + sel + o.apres + value.slice(e);
      curseur = sel ? s + o.avant.length + sel.length + o.apres.length : s + o.avant.length;
    }
    setF(p => ({ ...p, contenu: v }));
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(curseur, curseur); });
  };

  const ok = f.titre.trim() || f.contenu.trim();
  const enregistrer = () => {
    if (!ok) return;
    const maintenant = new Date().toISOString();
    const titre = f.titre.trim() || (f.contenu.match(/^#{1,3}\s+(.+)$/m) || [])[1] || f.contenu.trim().split('\n')[0].slice(0, 60);
    onSave({ ...f, id: f.id || uid('fiche'), titre, creeLe: f.creeLe || maintenant, modifieLe: maintenant });
  };

  return (
    <Modal open onClose={onClose} title={f.id ? 'Modifier la fiche' : 'Nouvelle fiche'} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} disabled={!ok}>Enregistrer</Button></>}>
      <div className="flex flex-col gap-4 fe">
        <div className="f-grid2">
          <Field label="Titre"><Input value={f.titre} onChange={(e) => setF(p => ({ ...p, titre: e.target.value }))} placeholder="Titre" /></Field>
          <Field label="Matière" as="div"><MatiereChamp value={f.matiere} onChange={(v) => setF(p => ({ ...p, matiere: v }))} matieres={matieres} /></Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Seg label="Mode" value={vue} onChange={setVue} options={[{ id: 'ecrire', label: 'Écrire' }, { id: 'apercu', label: 'Aperçu' }]} />
          {vue === 'ecrire' && (
            <div className="flex flex-wrap" style={{ gap: 2 }}>
              {OUTILS_MD.map(o => { const Ic = o.icon; return <IconButton key={o.label} label={o.label} onClick={() => outil(o)} className="no-touch-grow fe-tool"><Ic size={15} /></IconButton>; })}
            </div>
          )}
        </div>
        {vue === 'ecrire' ? (
          <textarea ref={zone} className="f-field fe-zone" value={f.contenu} onChange={(e) => setF(p => ({ ...p, contenu: e.target.value }))}
            placeholder="## Notion&#10;- Point clé" spellCheck />
        ) : (
          <div className="fe-apercu">{f.contenu.trim() ? <Markdown texte={f.contenu} /> : <Vide>Fiche vide</Vide>}</div>
        )}
      </div>
    </Modal>
  );
};

// Impression : les fiches sont rendues dans une zone à part, seule visible sur papier
const ImpressionFiches = ({ fiches, ressources, onFini }) => {
  useEffect(() => {
    let fini = false;
    const terminer = () => { if (!fini) { fini = true; onFini(); } };
    window.addEventListener('afterprint', terminer);
    const t = setTimeout(() => { window.print(); setTimeout(terminer, 800); }, 150);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', terminer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <div className="f-print">
      {fiches.map(f => {
        const info = infoMatiere(ressources, f.matiere);
        return (
          <article key={f.id} className="f-print-fiche">
            <header className="f-print-tete">
              <h1>{f.titre}</h1>
              <p>{[f.matiere ? info.nom : '', f.modifieLe ? dateCourte(new Date(f.modifieLe)) : ''].filter(Boolean).join(' · ')}</p>
            </header>
            <Markdown texte={f.contenu} />
          </article>
        );
      })}
    </div>,
    document.body,
  );
};

const FicheLecteur = ({ fiche, ressources, onEdit, onDelete, onTogglePin, onClose, onGenererQcm, onImprimer }) => {
  const [masquer, setMasquer] = useState(false);
  if (!fiche) return null;
  const info = infoMatiere(ressources, fiche.matiere);
  return (
    <Modal open onClose={onClose} title={fiche.titre} size="lg"
      headExtra={(
        <>
          <IconButton label={masquer ? 'Tout afficher' : 'Masquer pour réviser'} onClick={() => setMasquer(m => !m)} className={masquer ? 'f-ibtn-on' : ''}>
            {masquer ? <EyeOff size={16} /> : <Eye size={16} />}
          </IconButton>
          <IconButton label={fiche.epinglee ? 'Désépingler' : 'Épingler'} onClick={onTogglePin} className={fiche.epinglee ? 'f-ibtn-on' : ''}><Pin size={15} /></IconButton>
          {onImprimer && fiche.contenu.trim() && <IconButton label="Imprimer" onClick={onImprimer}><Printer size={15} /></IconButton>}
        </>
      )}
      footer={(
        <>
          <Button variant="ghost" onClick={onDelete} style={{ color: 'var(--neg)', marginRight: 'auto' }}><Trash2 size={14} /> Supprimer</Button>
          <Button variant="secondary" onClick={() => telecharger(`${nomFichier(fiche.titre)}.md`, `# ${fiche.titre}\n\n${fiche.contenu}`, 'text/markdown')}><Download size={14} /> .md</Button>
          {onGenererQcm && fiche.contenu.trim().length > 80 && (
            <>
              <Button variant="secondary" onClick={() => onGenererQcm({ type: 'qcm', titre: fiche.titre, matiere: fiche.matiere, contenu: fiche.contenu, source: `fiche:${fiche.id}` })}><Sparkles size={14} /> QCM</Button>
              <Button variant="secondary" onClick={() => onGenererQcm({ type: 'cartes', titre: fiche.titre, matiere: fiche.matiere, contenu: fiche.contenu, source: `fiche:${fiche.id}` })}><Sparkles size={14} /> Cartes</Button>
            </>
          )}
          <Button onClick={onEdit}><Pencil size={14} /> Modifier</Button>
        </>
      )}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Matiere info={info} />
          <span className="t-muted f-num">{fiche.modifieLe ? dateCourte(new Date(fiche.modifieLe)) : ''}</span>
        </div>
        {fiche.contenu.trim() ? <Markdown texte={fiche.contenu} masquer={masquer} /> : <Vide>Fiche vide</Vide>}
      </div>
    </Modal>
  );
};

// Fiches à importer : markdown (une fiche par fichier) ou JSON (objet ou liste)
const lireFiches = (texte, nomFich = '') => {
  const t = String(texte || '').trim();
  if (!t) return [];
  if (/^[[{]/.test(t)) {
    try {
      const obj = JSON.parse(t);
      const liste = Array.isArray(obj) ? obj : (obj.fiches || [obj]);
      return liste.map(x => ({
        titre: String(x.titre || x.title || x.nom || '').trim(),
        matiere: String(x.matiere || x['matière'] || x.subject || '').trim(),
        contenu: String(x.contenu || x.content || x.markdown || x.texte || x.text || '').trim(),
      })).filter(x => x.titre || x.contenu);
    } catch { /* pas du JSON : traité comme texte */ }
  }
  const h1 = t.match(/^#\s+(.+)$/m);
  const titre = h1 ? h1[1].trim() : (nomFich.replace(/\.[^.]+$/, '') || t.split('\n')[0].replace(/^#+\s*/, '').slice(0, 80));
  const contenu = h1 && t.indexOf(h1[0]) < 3 ? t.replace(h1[0], '').trim() : t;
  return [{ titre, matiere: '', contenu }];
};

const ImportFiches = ({ open, matieres, ressources, onImport, onClose }) => {
  const [texte, setTexte] = useState('');
  const [fichiers, setFichiers] = useState([]);
  const [matiere, setMatiere] = useState('');
  useEffect(() => { if (open) { setTexte(''); setFichiers([]); setMatiere(''); } }, [open]);
  if (!open) return null;
  const fiches = [...fichiers, ...lireFiches(texte)];
  const choisir = async (e) => {
    const liste = Array.from(e.target.files || []);
    e.target.value = '';
    const lues = [];
    for (const f of liste) lues.push(...lireFiches(await lireFichierTexte(f), f.name));
    setFichiers(prev => [...prev, ...lues]);
  };
  const importer = () => {
    const maintenant = new Date().toISOString();
    onImport(fiches.map(x => {
      const r = trouverRessource(ressources, x.matiere);
      return { id: uid('fiche'), titre: x.titre || 'Fiche', contenu: x.contenu, matiere: matiere || (r ? r.code : x.matiere), creeLe: maintenant, modifieLe: maintenant };
    }));
  };
  return (
    <Modal open onClose={onClose} title="Importer des fiches" size="md"
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={importer} disabled={!fiches.length}>Importer {fiches.length || ''}</Button></>}>
      <div className="flex flex-col gap-4">
        <label className="f-drop">
          <FolderOpen size={16} /> Fichiers .md, .txt ou .json
          <input type="file" accept=".md,.markdown,.txt,.json,text/markdown,text/plain,application/json" multiple onChange={choisir} hidden />
        </label>
        <Field label="Texte">
          <textarea className="f-field" rows={8} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="# Titre de la fiche" />
        </Field>
        <Field label="Matière" as="div">
          <SelectMatiere value={matiere} onChange={setMatiere} ressources={matieres.ressources} libres={matieres.libres} />
        </Field>
        {fiches.length > 0 && (
          <div className="f-box">
            {fiches.map((x, i) => (
              <div key={i} className="f-ln">
                <FileText size={15} className="t-muted shrink-0" />
                <span className="flex-1 min-w-0 truncate t-ink">{x.titre || 'Fiche'}</span>
                <span className="t-muted f-num text-xs">{pluriel(x.contenu.split(/\s+/).filter(Boolean).length, 'mot')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

const FichesView = ({ data, commit, focus, signal, embedded = false, onGenererQcm }) => {
  const matieres = useMatieres(data);
  const [impression, setImpression] = useState(null);
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState(() => (focus && focus.view === 'fiches' && focus.matiere) || 'all');
  const [lue, setLue] = useState(null);
  const [edit, setEdit] = useState(null);
  const [imp, setImp] = useState(false);
  const [suppr, setSuppr] = useState(null);

  const vu = useRef(signal.n);
  useEffect(() => {
    if (signal.n === vu.current) return;
    vu.current = signal.n;
    if (signal.type === 'add') setEdit({ matiere: filtre !== 'all' ? filtre : '' });
    if (signal.type === 'import') setImp(true);
  }, [signal, filtre]);

  const filtrees = data.fiches
    .filter(f => filtre === 'all' || infoMatiere(data.ressources, f.matiere).cle === infoMatiere(data.ressources, filtre).cle)
    .filter(f => { if (!q.trim()) return true; const n = norm(q); return norm(f.titre).includes(n) || norm(f.contenu).includes(n); })
    .sort((a, b) => (b.epinglee ? 1 : 0) - (a.epinglee ? 1 : 0) || String(b.modifieLe || '').localeCompare(String(a.modifieLe || '')));
  const groupes = grouperParMatiere(filtrees, data.ressources);
  const ficheLue = lue ? data.fiches.find(f => f.id === lue) : null;

  const imprimer = (liste) => {
    if (!liste.length) return;
    if (estIOS()) partagerFichesPdf(liste, data.ressources); else setImpression(liste);
  };

  const enregistrer = (fiche) => {
    commit(d => ({ ...d, fiches: d.fiches.some(f => f.id === fiche.id) ? d.fiches.map(f => (f.id === fiche.id ? fiche : f)) : [...d.fiches, fiche] }));
    setEdit(null);
    setLue(fiche.id);
  };

  return (
    <div className="flex flex-col gap-4">
      {!embedded && (
        <PageHeader title="Fiches" meta={pluriel(filtrees.length, 'fiche')}>
          <Button variant="secondary" className="only-desk" onClick={() => setImp(true)}><Upload size={15} /> Importer</Button>
          <Button className="only-desk" onClick={() => setEdit({ matiere: filtre !== 'all' ? filtre : '' })}><Plus size={15} /> Fiche</Button>
        </PageHeader>
      )}

      <Card className="overflow-hidden">
        <div className="f-toolbar">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher dans les fiches" style={{ flex: '1 1 220px' }} />
          <SelectMatiere tout value={filtre} onChange={setFiltre} ressources={matieres.ressources} libres={matieres.libres} style={{ flex: '1 1 180px' }} />
          {filtrees.some(f => f.contenu.trim()) && (
            <IconButton label={`Imprimer ${filtrees.length > 1 ? `les ${filtrees.length} fiches` : 'la fiche'}`} className="f-ibtn-bd"
              onClick={() => imprimer(filtrees.filter(f => f.contenu.trim()))}><Printer size={15} /></IconButton>
          )}
        </div>
        {filtrees.length === 0 ? (
          <Vide action={!data.fiches.length && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" onClick={() => setImp(true)}><Upload size={15} /> Importer</Button>
              <Button onClick={() => setEdit({})}><Plus size={15} /> Fiche</Button>
            </div>
          )}>Aucune fiche</Vide>
        ) : groupes.map(g => (
          <div key={g.info.cle}>
            <div className="f-group-h">
              <Matiere info={g.info} />
              <span className="t-muted f-num text-xs">{g.items.length}</span>
            </div>
            {g.items.map((f, i) => (
              <button key={f.id} type="button" className={`l-row f-row ${i > 0 ? 'f-line' : ''}`} onClick={() => setLue(f.id)}>
                <span className="l-lib">
                  <span className="flex items-center gap-2 min-w-0">
                    {f.epinglee && <Pin size={13} className="t-muted shrink-0" />}
                    <span className="truncate t-ink font-medium">{f.titre}</span>
                  </span>
                  <span className="t-muted text-xs truncate">{apercuFiche(f.contenu)}</span>
                </span>
                <span className="t-muted f-num text-xs shrink-0">{f.modifieLe ? dateCourte(new Date(f.modifieLe)) : ''}</span>
                <ChevronRight size={15} className="t-faint shrink-0" />
              </button>
            ))}
          </div>
        ))}
      </Card>

      {impression && <ImpressionFiches fiches={impression} ressources={data.ressources} onFini={() => setImpression(null)} />}
      <FicheLecteur fiche={ficheLue} ressources={data.ressources} onClose={() => setLue(null)} onImprimer={() => ficheLue && imprimer([ficheLue])} onGenererQcm={onGenererQcm ? (d) => { onGenererQcm(d); setLue(null); } : null}
        onEdit={() => { setEdit(ficheLue); setLue(null); }}
        onDelete={() => setSuppr(ficheLue)}
        onTogglePin={() => commit(d => ({ ...d, fiches: d.fiches.map(f => (f.id === ficheLue.id ? { ...f, epinglee: !f.epinglee } : f)) }))} />
      <FicheEditor open={!!edit} initial={edit} matieres={matieres} onSave={enregistrer} onClose={() => setEdit(null)} />
      <ImportFiches open={imp} matieres={matieres} ressources={data.ressources} onClose={() => setImp(false)}
        onImport={(liste) => { commit(d => ({ ...d, fiches: [...d.fiches, ...liste] })); setImp(false); }} />
      <Confirm open={!!suppr} title="Supprimer la fiche" onClose={() => setSuppr(null)}
        message={suppr ? `Supprimer « ${suppr.titre} » ?` : ''}
        onConfirm={() => { const id = suppr.id; commit(d => ({ ...d, fiches: d.fiches.filter(f => f.id !== id) })); setSuppr(null); setLue(null); }} />
    </div>
  );
};

// Première ligne de texte d'une fiche, sans syntaxe
const apercuFiche = (contenu) => {
  const l = String(contenu || '').split('\n').map(x => x.replace(/^[#>\-*+\s|]+|\*\*|==|`/g, '').trim()).find(x => x && !/^[-:| ]+$/.test(x));
  return l ? l.slice(0, 140) : '';
};
