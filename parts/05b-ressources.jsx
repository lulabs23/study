
// ============================================================
// RESSOURCES — fiches, QCM, podcasts et coffre Obsidian
// ============================================================

const EXT_AUDIO = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', webm: 'audio/webm' };
const extension = (chemin) => { const m = String(chemin || '').split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i); return m ? m[1].toLowerCase() : ''; };
const estAudio = (chemin) => !!EXT_AUDIO[extension(chemin)];
const nomSansExt = (chemin) => String(chemin || '').split('/').pop().replace(/\.[a-z0-9]+$/i, '');
const dossierDe = (chemin) => { const p = String(chemin || '').split('/'); p.pop(); return p.join('/'); };

// Liens de partage courants → lien de lecture directe
const lienLecture = (url) => {
  const u = String(url || '').trim();
  const drive = u.match(/drive\.google\.com\/file\/d\/([^/?#]+)/) || u.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([^&#]+)/);
  if (drive) return `https://drive.google.com/uc?export=download&id=${drive[1]}`;
  if (/^https:\/\/www\.dropbox\.com\//.test(u)) return u.replace('www.dropbox.com', 'dl.dropboxusercontent.com').replace(/([?&])dl=0&?/, '$1').replace(/[?&]$/, '');
  return u;
};
const lisibleEnDirect = (url) => estAudio(url) || lienLecture(url) !== String(url || '').trim();

// Syntaxe propre à Obsidian ramenée au markdown des fiches
const depuisObsidian = (texte) => String(texte || '')
  .replace(/^﻿?---\n[\s\S]*?\n---\n?/, '')
  .replace(/%%[\s\S]*?%%/g, '')
  .replace(/!\[\[[^\]]*\]\]/g, '')
  .replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?\|([^\]]+)\]\]/g, '$2')
  .replace(/\[\[([^\]|#]+)(?:#([^\]|]*))?\]\]/g, (_, a, h) => (h ? `${a} › ${h}` : a))
  .replace(/^(\s*>\s*)\[!(\w+)\][+-]?\s*(.*)$/gm, (_, q, type, titre) => `${q}**${titre || type.charAt(0).toUpperCase() + type.slice(1)}**`)
  .trim();

const posLecture = {
  get: (id) => Number(LS.get(`etudes_pod_${id}`, '0')) || 0,
  set: (id, t) => LS.set(`etudes_pod_${id}`, t > 5 ? String(Math.floor(t)) : ''),
};

// ---------- Lecteur audio ----------
const PodcastLecteur = ({ podcast: p, ressources, token, depot, onClose, onEcoute, onEdit }) => {
  const [src, setSrc] = useState(p && !p.obsidian ? lienLecture(p.url) : '');
  const [erreur, setErreur] = useState('');
  const ref = useRef(null);
  const dernier = useRef(0);
  useEffect(() => {
    if (!p || !p.obsidian) return undefined;
    let url = '';
    let actif = true;
    obsidianApi.audio(token, depot, p.sha, EXT_AUDIO[extension(p.path)])
      .then(u => { url = u; if (actif) setSrc(u); else URL.revokeObjectURL(u); })
      .catch(e => actif && setErreur(e.message));
    return () => { actif = false; if (url) URL.revokeObjectURL(url); };
  }, [p, token, depot]);
  if (!p) return null;
  const direct = p.obsidian || lisibleEnDirect(p.url);
  const info = infoMatiere(ressources, p.matiere);
  return (
    <Modal open onClose={onClose} title={p.titre} size="md"
      headExtra={!p.obsidian && onEdit && <IconButton label="Modifier" onClick={onEdit}><Pencil size={15} /></IconButton>}
      footer={(
        <>
          {!p.obsidian && p.url && <LienBouton href={p.url}><ExternalLink size={14} /> Ouvrir le lien</LienBouton>}
          {!p.obsidian && <Button variant={p.ecoute ? 'secondary' : 'primary'} onClick={() => onEcoute(!p.ecoute)}>{p.ecoute ? 'Marquer non écouté' : <><Check size={14} /> Écouté</>}</Button>}
        </>
      )}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          {p.matiere && <Matiere info={info} />}
          {p.obsidian && <span className="t-muted text-xs">{p.path}</span>}
        </div>
        {direct ? (
          erreur ? <p className="text-xs t-neg">{erreur}</p>
            : src ? (
              <audio ref={ref} className="pd-audio" controls autoPlay preload="auto" src={src}
                onLoadedMetadata={() => { const t = posLecture.get(p.id); if (ref.current && t && t < (ref.current.duration || Infinity) - 5) ref.current.currentTime = t; }}
                onTimeUpdate={() => { const t = ref.current?.currentTime || 0; if (Math.abs(t - dernier.current) > 5) { dernier.current = t; posLecture.set(p.id, t); } }}
                onEnded={() => { posLecture.set(p.id, 0); if (!p.obsidian && !p.ecoute) onEcoute(true); }}
                onError={() => setErreur('Lecture impossible ici : ouvrir le lien.')} />
            ) : <p className="t-muted text-xs">Chargement…</p>
        ) : (
          <Vide action={p.url && <LienBouton href={p.url} variant="primary"><Play size={14} /> Écouter</LienBouton>}>Lecture sur le site d’origine</Vide>
        )}
      </div>
    </Modal>
  );
};

const nomPropre = (t) => String(t || '').normalize('NFC').replace(/[\\/:*?"<>|#%{}^~\[\]`]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);

const PodcastEditeur = ({ open, initial, matieres, ressources, depot, token, onSave, onDelete, onEnvoye, onClose }) => {
  const [f, setF] = useState(null);
  const [mode, setMode] = useState('lien');
  const [fichier, setFichier] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  useEffect(() => {
    if (open) { setF({ titre: '', matiere: '', url: '', ...initial }); setMode(initial && initial.id ? 'lien' : (depot ? 'fichier' : 'lien')); setFichier(null); setErreur(''); setEnvoi(false); }
  }, [open, initial, depot]);
  if (!open || !f) return null;
  const okLien = f.titre.trim() && /^https?:\/\//i.test(f.url.trim());
  const okFichier = f.titre.trim() && fichier && fichier.size <= 95 * 1024 * 1024;
  const choisir = (e) => {
    const x = (e.target.files || [])[0];
    e.target.value = '';
    if (!x) return;
    setFichier(x);
    setErreur(x.size > 95 * 1024 * 1024 ? 'Fichier trop lourd (95 Mo au plus)' : '');
    setF(p => ({ ...p, titre: p.titre.trim() ? p.titre : nomSansExt(x.name) }));
  };
  const enregistrer = async () => {
    if (mode === 'lien') {
      if (!okLien) return;
      onSave({ ...f, id: f.id || uid('pod'), titre: f.titre.trim(), url: f.url.trim(), ajouteLe: f.ajouteLe || new Date().toISOString() });
      return;
    }
    if (!okFichier || envoi) return;
    const ext = extension(fichier.name) || 'mp3';
    const dossier = nomPropre(f.matiere ? infoMatiere(ressources, f.matiere).nom : '') || 'Divers';
    const chemin = `Podcasts/${dossier}/${nomPropre(f.titre) || 'Podcast'}.${ext}`;
    setEnvoi(true); setErreur('');
    try {
      await obsidianApi.televerser(token, depot, chemin, fichier, `Podcast : ${f.titre.trim()}`);
      onEnvoye(chemin);
    } catch (e) {
      setErreur(e.message);
      setEnvoi(false);
    }
  };
  return (
    <Modal open onClose={envoi ? () => {} : onClose} title={f.id ? 'Modifier le podcast' : 'Nouveau podcast'} size="sm"
      footer={(
        <>
          {f.id && <Button variant="ghost" onClick={() => onDelete(f)} style={{ color: 'var(--neg)', marginRight: 'auto' }}>Supprimer</Button>}
          <Button variant="secondary" onClick={onClose} disabled={envoi}>Annuler</Button>
          <Button onClick={enregistrer} disabled={mode === 'lien' ? !okLien : (!okFichier || envoi)}>
            {envoi ? <><RefreshCw size={14} className="animate-spin" /> Envoi…</> : mode === 'fichier' ? <><Upload size={14} /> Envoyer</> : 'Enregistrer'}
          </Button>
        </>
      )}>
      <div className="flex flex-col gap-4">
        {!f.id && depot && (
          <Seg fill label="Source" value={mode} onChange={setMode}
            options={[{ id: 'fichier', label: 'Fichier audio', icon: <Upload size={14} /> }, { id: 'lien', label: 'Lien', icon: <LinkIcon size={14} /> }]} />
        )}
        {mode === 'fichier' && (
          <label className="f-drop">
            <Headphones size={16} /> {fichier ? `${fichier.name} · ${(fichier.size / 1048576).toFixed(1)} Mo` : 'Choisir un fichier audio'}
            <input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac" onChange={choisir} hidden />
          </label>
        )}
        <Field label="Titre"><Input value={f.titre} onChange={(e) => setF(p => ({ ...p, titre: e.target.value }))} placeholder="Comptabilité · chapitre 3" /></Field>
        <Field label="Matière" as="div">
          <MatiereChamp value={f.matiere} onChange={(v) => setF(p => ({ ...p, matiere: v }))} matieres={matieres} />
        </Field>
        {mode === 'lien' && <Field label="Lien"><Input value={f.url} onChange={(e) => setF(p => ({ ...p, url: e.target.value }))} inputMode="url" placeholder="https://" /></Field>}
        {erreur && <p className="text-xs t-neg">{erreur}</p>}
      </div>
    </Modal>
  );
};

// ---------- Coffre Obsidian : arbre mis en cache, actualisé à chaque ouverture ----------
const useObsidian = (token, conf) => {
  const depot = conf && conf.depot;
  const cle = depot ? `etudes_obs_${depot}` : null;
  const [etat, setEtat] = useState(() => (cle && LS.getJSON(cle)) || null);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const actualiser = useCallback(async () => {
    if (!token || !depot) return;
    setCharge(true); setErreur('');
    try {
      const a = await obsidianApi.arbre(token, depot);
      setEtat(a);
      try { window.localStorage.setItem(cle, JSON.stringify(a)); } catch { /* cache plein */ }
    } catch (e) { setErreur(e.message); }
    finally { setCharge(false); }
  }, [token, depot, cle]);
  useEffect(() => {
    setEtat((cle && LS.getJSON(cle)) || null);
    actualiser();
    const onVisible = () => { if (document.visibilityState === 'visible') actualiser(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [actualiser, cle]);
  const prefixe = String((conf && conf.dossier) || '').replace(/^\/+|\/+$/g, '');
  const fichiers = ((etat && etat.fichiers) || [])
    .filter(x => !prefixe || x.path === prefixe || x.path.startsWith(prefixe + '/'))
    .map(x => ({ ...x, rel: prefixe ? x.path.slice(prefixe.length + 1) : x.path }));
  return { depot, fichiers, le: etat && etat.le, charge, erreur, actualiser };
};

const ObsidianConfig = ({ initial, onSave, onClose }) => {
  const [depot, setDepot] = useState((initial && initial.depot) || '');
  const [dossier, setDossier] = useState((initial && initial.dossier) || '');
  const propre = depot.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  const ok = /^[\w.-]+\/[\w.-]+$/.test(propre);
  return (
    <Modal open onClose={onClose} title="Coffre Obsidian" size="sm"
      footer={(
        <>
          {initial && initial.depot && <Button variant="ghost" onClick={() => onSave(null)} style={{ color: 'var(--neg)', marginRight: 'auto' }}>Retirer</Button>}
          <Button variant="secondary" onClick={onClose}>Annuler</Button>
          <Button disabled={!ok} onClick={() => onSave({ depot: propre, dossier: dossier.trim().replace(/^\/+|\/+$/g, '') })}>Enregistrer</Button>
        </>
      )}>
      <div className="flex flex-col gap-4">
        <Field label="Dépôt GitHub"><Input value={depot} onChange={(e) => setDepot(e.target.value)} placeholder="compte/coffre" autoCapitalize="off" autoCorrect="off" spellCheck={false} /></Field>
        <Field label="Dossier"><Input value={dossier} onChange={(e) => setDossier(e.target.value)} placeholder="Tout le coffre" autoCapitalize="off" autoCorrect="off" spellCheck={false} /></Field>
      </div>
    </Modal>
  );
};

const ObsidianView = ({ obs, token, ressources, matieres, onConfigurer, onEnFiche, onGenererQcm }) => {
  const [q, setQ] = useState('');
  const [ouvert, setOuvert] = useState(null);
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState('');
  const cache = useRef({});
  const notes = obs.fichiers.filter(x => /\.md$/i.test(x.path));
  const n = norm(q);
  const filtrees = notes.filter(x => !n || norm(x.rel).includes(n) || norm(cache.current[x.sha] || '').includes(n))
    .sort((a, b) => a.rel.localeCompare(b.rel, 'fr', { numeric: true }));
  const groupes = [];
  filtrees.forEach(x => {
    const d = dossierDe(x.rel) || 'Racine';
    let g = groupes.find(y => y.d === d);
    if (!g) { g = { d, items: [] }; groupes.push(g); }
    g.items.push(x);
  });
  const ouvrir = async (x) => {
    setOuvert(x); setErreur('');
    if (cache.current[x.sha] !== undefined) { setTexte(cache.current[x.sha]); return; }
    setTexte('');
    try { const t = await obsidianApi.texte(token, obs.depot, x.path); cache.current[x.sha] = t; setTexte(t); }
    catch (e) { setErreur(e.message); }
  };

  if (!obs.depot) {
    return (
      <Card><Vide action={<Button onClick={onConfigurer}><Gem size={15} /> Relier un coffre</Button>}>Aucun coffre Obsidian</Vide></Card>
    );
  }
  return (
    <>
      <Card className="overflow-hidden">
        <div className="f-toolbar">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher dans le coffre" style={{ flex: '1 1 220px' }} />
          <span className="flex items-center gap-1 ml-auto">
            <span className="t-muted text-xs f-num">{horodatage(obs.le)}</span>
            <IconButton label="Actualiser" onClick={obs.actualiser}><RefreshCw size={15} className={obs.charge ? 'animate-spin' : ''} /></IconButton>
            <IconButton label="Coffre" onClick={onConfigurer}><SlidersHorizontal size={15} /></IconButton>
          </span>
        </div>
        {obs.erreur && <p className="text-xs t-neg" style={{ padding: '10px 16px 0' }}>{obs.erreur}</p>}
        {filtrees.length === 0 ? <Vide>{obs.charge ? 'Chargement…' : 'Aucune note'}</Vide> : groupes.map(g => (
          <div key={g.d}>
            <div className="f-group-h">
              <span className="f-cat min-w-0"><FolderOpen size={14} className="t-muted shrink-0" /><span className="truncate">{g.d}</span></span>
              <span className="t-muted f-num text-xs">{g.items.length}</span>
            </div>
            {g.items.map((x, i) => (
              <button key={x.path} type="button" className={`l-row f-row ${i > 0 ? 'f-line' : ''}`} onClick={() => ouvrir(x)}>
                <span className="l-lib"><span className="truncate t-ink font-medium">{nomSansExt(x.path)}</span></span>
                <span />
                <ChevronRight size={15} className="t-faint shrink-0" />
              </button>
            ))}
          </div>
        ))}
      </Card>
      {ouvert && (
        <Modal open onClose={() => setOuvert(null)} title={nomSansExt(ouvert.path)} size="lg"
          headExtra={texte && (
            <>
              {onGenererQcm && depuisObsidian(texte).length > 80 && (
                <>
                  <IconButton label="Générer un QCM" onClick={() => { onGenererQcm({ type: 'qcm', titre: nomSansExt(ouvert.path), matiere: dossierDe(ouvert.rel).split('/').pop() || '', contenu: depuisObsidian(texte), source: `obsidian:${ouvert.path}` }); setOuvert(null); }}><Sparkles size={15} /></IconButton>
                  <IconButton label="Générer des flashcards" onClick={() => { onGenererQcm({ type: 'cartes', titre: nomSansExt(ouvert.path), matiere: dossierDe(ouvert.rel).split('/').pop() || '', contenu: depuisObsidian(texte), source: `obsidian:${ouvert.path}` }); setOuvert(null); }}><Layers size={15} /></IconButton>
                </>
              )}
              <IconButton label="Copier en fiche" onClick={() => onEnFiche({ titre: nomSansExt(ouvert.path), contenu: depuisObsidian(texte), matiere: '' })}><Copy size={15} /></IconButton>
            </>
          )}>
          {erreur ? <p className="text-xs t-neg">{erreur}</p>
            : texte ? <Markdown texte={depuisObsidian(texte)} /> : <p className="t-muted text-xs">Chargement…</p>}
        </Modal>
      )}
    </>
  );
};

// ---------- Espace Ressources : une seule liste, filtrable par type ----------
const TYPES_RESSOURCES = [
  { id: 'fiches', label: 'Fiches', un: 'Fiche', icon: FileText, cle: 'fiches', suppr: 'la fiche' },
  { id: 'qcm', label: 'QCM', un: 'QCM', icon: ListChecks, cle: 'qcms', suppr: 'le QCM' },
  { id: 'cartes', label: 'Flashcards', un: 'Flashcards', icon: Layers, cle: 'flashcards', suppr: 'les flashcards' },
  { id: 'podcasts', label: 'Podcasts', un: 'Podcast', icon: Headphones, cle: 'podcasts', suppr: 'le podcast' },
];
const typeRes = (id) => TYPES_RESSOURCES.find(t => t.id === id);

const RessourcesView = ({ data, commit, focus, signal, token }) => {
  const obs = useObsidian(token, data.obsidian);
  const matieres = useMatieres(data);
  const R = data.ressources;
  const [type, setTypeRaw] = useState(() => {
    if (focus && typeRes(focus.view)) return focus.view;
    const t = LS.get('etudes_res_type', 'tout');
    return typeRes(t) ? t : 'tout';
  });
  const setType = (t) => { setTypeRaw(t); LS.set('etudes_res_type', t); };
  const [filtre, setFiltre] = useState(() => (focus && focus.matiere) || 'all');
  const [q, setQ] = useState('');
  const [archives, setArchives] = useState(false);
  const [lue, setLue] = useState(null);
  const [joue, setJoue] = useState(null);
  const [ecoute, setEcoute] = useState(null);
  const [edit, setEdit] = useState(null);
  const [imp, setImp] = useState(null);
  const [choix, setChoix] = useState(null);
  const [suppr, setSuppr] = useState(null);
  const [menu, setMenu] = useState(null);
  const [impression, setImpression] = useState(null);

  const nouveau = (t) => setEdit({ type: t, init: { matiere: filtre !== 'all' ? filtre : '' } });
  const ajouter = () => (type !== 'tout' ? nouveau(type) : setChoix('add'));
  const importer = () => (type !== 'tout' && type !== 'podcasts' ? setImp(type) : setChoix('import'));
  const vu = useRef(signal.n);
  useEffect(() => {
    if (signal.n === vu.current) return;
    vu.current = signal.n;
    if (signal.type === 'add') ajouter();
    if (signal.type === 'import') importer();
  }, [signal, type, filtre]);

  // Toutes les ressources
  const archCoffre = new Set(data.archivesCoffre || []);
  const duCoffre = obs.fichiers.filter(x => estAudio(x.path))
    .map(x => ({ id: `obs:${x.sha}`, titre: nomSansExt(x.path), matiere: dossierDe(x.rel).split('/').pop() || 'Obsidian', path: x.path, sha: x.sha, obsidian: true, archive: archCoffre.has(x.path) }));
  const podcasts = [...(data.podcasts || []), ...duCoffre];
  const tous = [
    ...data.fiches.map(o => ({ t: 'fiches', o, date: o.modifieLe })),
    ...data.qcms.map(o => ({ t: 'qcm', o, date: o.modifieLe || o.creeLe })),
    ...(data.flashcards || []).map(o => ({ t: 'cartes', o, date: o.modifieLe || o.creeLe })),
    ...podcasts.map(o => ({ t: 'podcasts', o, date: o.ajouteLe })),
  ];
  const n = norm(q);
  const correspond = (it) => {
    if (!n) return true;
    const o = it.o;
    if (norm(o.titre).includes(n)) return true;
    if (it.t === 'fiches') return norm(o.contenu).includes(n);
    if (it.t === 'qcm') return o.questions.some(y => norm(y.theme).includes(n) || norm(y.enonce).includes(n));
    if (it.t === 'cartes') return o.cartes.some(c => norm(`${c.recto} ${c.verso}`).includes(n));
    return false;
  };
  const cleFiltre = filtre === 'all' ? null : infoMatiere(R, filtre).cle;
  const base = tous.filter(it => !!it.o.archive === archives)
    .filter(it => !cleFiltre || infoMatiere(R, it.o.matiere).cle === cleFiltre)
    .filter(correspond);
  const comptes = Object.fromEntries(TYPES_RESSOURCES.map(t => [t.id, base.filter(it => it.t === t.id).length]));
  const visibles = base.filter(it => type === 'tout' || it.t === type)
    .sort((a, b) => (b.o.epinglee ? 1 : 0) - (a.o.epinglee ? 1 : 0)
      || String(b.date || '').localeCompare(String(a.date || ''))
      || String(a.o.titre).localeCompare(String(b.o.titre), 'fr', { numeric: true }));
  const nbArchives = tous.filter(it => it.o.archive).length;
  const groupes = grouperParMatiere(visibles.map(it => ({ ...it, matiere: it.o.matiere })), R);

  const qcmsVisibles = visibles.filter(it => it.t === 'qcm').map(it => it.o);
  const paquetsVisibles = visibles.filter(it => it.t === 'cartes').map(it => it.o);
  const fichesImprimables = visibles.filter(it => it.t === 'fiches' && it.o.contenu.trim()).map(it => it.o);
  const totalDues = paquetsVisibles.reduce((s, p) => s + nbAReviser(p), 0);
  const nomFiltre = filtre === 'all' ? null : infoMatiere(R, filtre).nom;

  const ficheLue = lue ? data.fiches.find(f => f.id === lue) : null;
  const qcmJoue = joue && joue.type === 'qcm' ? (joue.id === 'mix'
    ? {
      id: 'mix',
      titre: `Révision · ${nomFiltre || 'tous les QCM'}`,
      matiere: filtre === 'all' ? '' : filtre,
      questions: qcmsVisibles.flatMap(x => x.questions.map(y => ({ ...y, _src: x.id }))),
      stats: Object.assign({}, ...qcmsVisibles.map(x => x.stats || {})),
      tentatives: [],
    }
    : data.qcms.find(x => x.id === joue.id)) : null;
  const paquetJoue = joue && joue.type === 'cartes' ? (joue.id === 'mix'
    ? { id: 'mix', titre: `Révision · ${nomFiltre || 'toutes les cartes'}`, matiere: filtre === 'all' ? '' : filtre, cartes: paquetsVisibles.flatMap(p => p.cartes) }
    : (data.flashcards || []).find(x => x.id === joue.id)) : null;
  const podcastOuvert = ecoute ? podcasts.find(p => p.id === ecoute) : null;

  const ouvrir = (it) => {
    if (it.t === 'fiches') setLue(it.o.id);
    else if (it.t === 'podcasts') setEcoute(it.o.id);
    else setJoue({ type: it.t, id: it.o.id });
  };
  const imprimer = (liste) => {
    if (!liste.length) return;
    if (estIOS()) partagerFichesPdf(liste, R); else setImpression(liste);
  };
  const enregistrer = (t, obj) => {
    const cle = typeRes(t).cle;
    commit(d => ({ ...d, [cle]: (d[cle] || []).some(x => x.id === obj.id) ? d[cle].map(x => (x.id === obj.id ? obj : x)) : [...(d[cle] || []), obj] }));
    setEdit(null);
    if (t === 'fiches') setLue(obj.id);
  };
  const archiver = (it, v) => {
    if (it.o.obsidian) {
      commit(d => ({ ...d, archivesCoffre: v ? [...new Set([...(d.archivesCoffre || []), it.o.path])] : (d.archivesCoffre || []).filter(x => x !== it.o.path) }));
      return;
    }
    const cle = typeRes(it.t).cle;
    commit(d => ({ ...d, [cle]: (d[cle] || []).map(x => (x.id === it.o.id ? { ...x, archive: v || undefined } : x)) }));
  };
  const supprimer = (it) => {
    const cle = typeRes(it.t).cle;
    const id = it.o.id;
    commit(d => ({ ...d, [cle]: (d[cle] || []).filter(x => x.id !== id) }));
    if (it.t === 'podcasts') posLecture.set(id, 0);
    setSuppr(null); setLue(null); setEdit(null);
  };
  const terminer = (tentative, details) => {
    const mix = joue.id === 'mix';
    commit(d => ({
      ...d,
      qcms: d.qcms.map(x => {
        const siens = details.filter(r => (mix ? r.src === x.id : x.id === joue.id));
        if (!siens.length) return x;
        const stats = { ...(x.stats || {}) };
        siens.forEach(r => { const st = stats[r.id] || { vu: 0, ok: 0 }; stats[r.id] = { vu: st.vu + 1, ok: st.ok + (r.juste ? 1 : 0), dernier: r.juste }; });
        return { ...x, stats, tentatives: mix ? (x.tentatives || []) : [...(x.tentatives || []), tentative].slice(-30) };
      }),
    }));
  };
  const noter = (carteId, note) => commit(d => ({
    ...d,
    flashcards: (d.flashcards || []).map(p => {
      if (!p.cartes.some(c => c.id === carteId)) return p;
      return {
        ...p,
        cartes: p.cartes.map(c => {
          if (c.id !== carteId) return c;
          const boite = note === 'su' ? Math.min(BOITE_MAX, (c.boite || 1) + 1) : note === 'difficile' ? Math.max(1, c.boite || 1) : 1;
          const prochaine = new Date();
          prochaine.setDate(prochaine.getDate() + (note === 'rate' ? 0 : DELAIS_BOITES[boite]));
          prochaine.setHours(4, 0, 0, 0);
          return { ...c, boite, vu: (c.vu || 0) + 1, ok: (c.ok || 0) + (note === 'su' ? 1 : 0), prochaine: prochaine.toISOString() };
        }),
      };
    }),
  }));
  const marquer = (id, v) => commit(d => ({ ...d, podcasts: (d.podcasts || []).map(x => (x.id === id ? { ...x, ecoute: v } : x)) }));

  const actionsDe = (it) => {
    const o = it.o;
    return [
      it.t === 'qcm' && { label: 'Exporter', icon: <Download size={14} />, fn: () => telecharger(`${nomFichier(o.titre)}.json`, exporterQcm(o)) },
      it.t === 'cartes' && { label: 'Exporter', icon: <Download size={14} />, fn: () => telecharger(`${nomFichier(o.titre)}.json`, exporterPaquet(o)) },
      { label: o.archive ? 'Désarchiver' : 'Archiver', icon: o.archive ? <ArchiveRestore size={14} /> : <Archive size={14} />, fn: () => archiver(it, !o.archive) },
      !o.obsidian && { label: 'Modifier', icon: <Pencil size={14} />, fn: () => setEdit({ type: it.t, init: o }) },
      !o.obsidian && { label: 'Supprimer', icon: <Trash2 size={14} />, danger: true, fn: () => setSuppr(it) },
    ].filter(Boolean);
  };

  const ligne = (it, i) => {
    const o = it.o;
    const Ic = typeRes(it.t).icon;
    let sous = '', badge = <span />, part = null;
    if (it.t === 'fiches') {
      sous = apercuFiche(o.contenu);
      badge = <span className="t-muted f-num text-xs shrink-0">{o.modifieLe ? dateCourte(new Date(o.modifieLe)) : ''}</span>;
    } else if (it.t === 'qcm') {
      const best = meilleurScore(o), rv = aRevoir(o).length, mt = maitrise(o.stats, o.questions);
      const derniere = (o.tentatives || []).slice(-1)[0];
      sous = `${pluriel(o.questions.length, 'question')}${mt ? ` · ${mt} maîtrisée${mt > 1 ? 's' : ''}` : ''}${rv ? ` · ${rv} à revoir` : ''}${derniere ? ` · ${dateCourte(new Date(derniere.date))}` : ''}`;
      part = o.questions.length ? mt / o.questions.length : 0;
      if (best !== null) badge = <span className={`f-badge f-num ${toneScore(best)}`}>{pct(best)}</span>;
    } else if (it.t === 'cartes') {
      const dues = nbAReviser(o), sues = nbSues(o);
      sous = `${pluriel(o.cartes.length, 'carte')}${sues ? ` · ${sues} sue${sues > 1 ? 's' : ''}` : ''}`;
      part = o.cartes.length ? sues / o.cartes.length : 0;
      badge = dues ? <span className="f-badge f-num f-b-wait">{dues} à réviser</span> : <span className="f-badge f-b-ok">À jour</span>;
    } else {
      const pos = posLecture.get(o.id);
      sous = `${o.obsidian ? 'Obsidian' : (o.url || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}${pos ? ` · reprise à ${Math.floor(pos / 60)} min ${String(Math.floor(pos % 60)).padStart(2, '0')}` : ''}`;
      if (o.ecoute) badge = <span className="f-badge f-b-ok">Écouté</span>;
    }
    const actions = actionsDe(it);
    return (
      <div key={`${it.t}:${o.id}`} className={`q-row f-row res-row ${i > 0 ? 'f-line' : ''} ${o.ecoute ? 'pd-ecoute' : ''}`}>
        <button type="button" className="res-ic no-touch-grow" onClick={() => ouvrir(it)} aria-label={`Ouvrir ${o.titre}`} title={typeRes(it.t).un}><Ic size={15} /></button>
        <button type="button" className="l-lib text-left" onClick={() => ouvrir(it)}>
          <span className="flex items-center gap-2 min-w-0">
            {o.epinglee && <Pin size={13} className="t-muted shrink-0" />}
            <span className="truncate t-ink font-medium">{o.titre}</span>
          </span>
          {sous && <span className="t-muted text-xs f-num truncate">{sous}</span>}
          {part !== null && <span className="q-mini"><span style={{ width: `${Math.round(part * 100)}%` }} /></span>}
        </button>
        {badge}
        <span className="flex justify-end shrink-0" style={{ gap: 2 }}>
          <span className="only-desk flex" style={{ gap: 2 }}>
            {actions.map(a => <IconButton key={a.label} label={a.label} danger={a.danger} onClick={a.fn}>{a.icon}</IconButton>)}
          </span>
          <IconButton label="Actions" className="only-mob" onClick={() => setMenu({ titre: o.titre, actions })}><Ellipsis size={17} /></IconButton>
        </span>
      </div>
    );
  };

  const editInit = (t) => (edit && edit.type === t ? edit.init : null);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Ressources" meta={archives ? `Archives · ${visibles.length}` : pluriel(visibles.length, 'ressource')}>
        <Button variant="secondary" className="only-desk" onClick={importer}><Upload size={15} /> Importer</Button>
        <Button className="only-desk" onClick={ajouter}><Plus size={15} /> {type !== 'tout' ? typeRes(type).un : 'Ressource'}</Button>
      </PageHeader>
      <Seg fill className="res-seg" label="Type de ressource" value={type} onChange={setType}
        options={[{ id: 'tout', label: 'Tout', count: base.length || undefined },
          ...TYPES_RESSOURCES.map(t => { const Ic = t.icon; return { id: t.id, label: t.label, icon: <Ic size={15} />, count: comptes[t.id] || undefined }; })]} />
      <Card className="overflow-hidden">
        <div className="f-toolbar">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une ressource" style={{ flex: '1 1 220px' }} />
          <SelectMatiere tout value={filtre} onChange={setFiltre} ressources={matieres.ressources} libres={matieres.libres} style={{ flex: '1 1 180px' }} />
          {type === 'qcm' && !archives && qcmsVisibles.length > 1 && <Button variant="secondary" onClick={() => setJoue({ type: 'qcm', id: 'mix' })}><Shuffle size={14} /> Révision mixte</Button>}
          {type === 'cartes' && !archives && paquetsVisibles.length > 1 && totalDues > 0 && <Button variant="secondary" onClick={() => setJoue({ type: 'cartes', id: 'mix' })}><Shuffle size={14} /> Tout réviser · {totalDues}</Button>}
          {(fichesImprimables.length > 0 || nbArchives > 0 || archives) && (
            <span className="flex items-center" style={{ gap: 6 }}>
              {fichesImprimables.length > 0 && (
                <IconButton label={`Imprimer ${fichesImprimables.length > 1 ? `les ${fichesImprimables.length} fiches` : 'la fiche'}`} className="f-ibtn-bd"
                  onClick={() => imprimer(fichesImprimables)}><Printer size={15} /></IconButton>
              )}
              {(nbArchives > 0 || archives) && (
                <IconButton label={archives ? 'Quitter les archives' : `Archives · ${nbArchives}`} className={`f-ibtn-bd ${archives ? 'f-ibtn-on' : ''}`}
                  onClick={() => setArchives(v => !v)}><Archive size={15} /></IconButton>
              )}
            </span>
          )}
        </div>
        {visibles.length === 0 ? (
          <Vide action={!archives && !tous.length && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" onClick={importer}><Upload size={15} /> Importer</Button>
              <Button onClick={ajouter}><Plus size={15} /> Ressource</Button>
            </div>
          )}>{archives ? 'Aucune archive' : 'Aucune ressource'}</Vide>
        ) : groupes.map(g => (
          <div key={g.info.cle}>
            <div className="f-group-h">
              <Matiere info={g.info} />
              <span className="t-muted f-num text-xs">{g.items.length}</span>
            </div>
            {g.items.map((it, i) => ligne(it, i))}
          </div>
        ))}
      </Card>

      {impression && <ImpressionFiches fiches={impression} ressources={R} onFini={() => setImpression(null)} />}
      <FicheLecteur fiche={ficheLue} ressources={R} onClose={() => setLue(null)} onImprimer={() => ficheLue && imprimer([ficheLue])}
        onArchiver={() => { archiver({ t: 'fiches', o: ficheLue }, !ficheLue.archive); setLue(null); }}
        onEdit={() => { setEdit({ type: 'fiches', init: ficheLue }); setLue(null); }}
        onDelete={() => setSuppr({ t: 'fiches', o: ficheLue })}
        onTogglePin={() => commit(d => ({ ...d, fiches: d.fiches.map(f => (f.id === ficheLue.id ? { ...f, epinglee: !f.epinglee } : f)) }))} />
      {qcmJoue && <QcmJoueur key={qcmJoue.id} qcm={qcmJoue} ressources={R} onFinish={terminer} onClose={() => setJoue(null)} />}
      {paquetJoue && <CartesSession key={paquetJoue.id} paquet={paquetJoue} ressources={R} onNoter={noter} onClose={() => setJoue(null)} />}
      {podcastOuvert && (
        <PodcastLecteur key={podcastOuvert.id} podcast={podcastOuvert} ressources={R} token={token} depot={obs.depot}
          onClose={() => setEcoute(null)} onEcoute={(v) => marquer(podcastOuvert.id, v)}
          onEdit={() => { setEdit({ type: 'podcasts', init: podcastOuvert }); setEcoute(null); }} />
      )}

      <FicheEditor open={!!editInit('fiches')} initial={editInit('fiches')} matieres={matieres} onSave={(x) => enregistrer('fiches', x)} onClose={() => setEdit(null)} />
      <QcmEditeur open={!!editInit('qcm')} initial={editInit('qcm')} matieres={matieres} onSave={(x) => enregistrer('qcm', x)} onClose={() => setEdit(null)} />
      <PaquetEditeur open={!!editInit('cartes')} initial={editInit('cartes')} matieres={matieres} onSave={(x) => enregistrer('cartes', x)} onClose={() => setEdit(null)} />
      <PodcastEditeur open={!!editInit('podcasts')} initial={editInit('podcasts')} matieres={matieres} ressources={R} depot={obs.depot} token={token}
        onSave={(x) => enregistrer('podcasts', x)} onDelete={(p) => setSuppr({ t: 'podcasts', o: p })} onClose={() => setEdit(null)}
        onEnvoye={() => { setEdit(null); obs.actualiser(); }} />

      <ImportFiches open={imp === 'fiches'} matieres={matieres} ressources={R} onClose={() => setImp(null)}
        onImport={(liste) => { commit(d => ({ ...d, fiches: [...d.fiches, ...liste] })); setImp(null); }} />
      <ImportQcm open={imp === 'qcm'} matieres={matieres} ressources={R} onClose={() => setImp(null)}
        onImport={(liste) => { commit(d => ({ ...d, qcms: [...d.qcms, ...liste] })); setImp(null); }} />
      <ImportCartes open={imp === 'cartes'} matieres={matieres} ressources={R} onClose={() => setImp(null)}
        onImport={(liste) => { commit(d => ({ ...d, flashcards: [...(d.flashcards || []), ...liste] })); setImp(null); }} />

      {choix && (
        <Modal open onClose={() => setChoix(null)} title={choix === 'import' ? 'Importer' : 'Nouvelle ressource'} size="sm">
          <div className="res-choix">
            {TYPES_RESSOURCES.filter(t => choix !== 'import' || t.id !== 'podcasts').map(t => {
              const Ic = t.icon;
              return (
                <button key={t.id} type="button" className="res-choix-b" onClick={() => { const c = choix; setChoix(null); if (c === 'import') setImp(t.id); else nouveau(t.id); }}>
                  <Ic size={22} strokeWidth={1.7} /><span>{t.un}</span>
                </button>
              );
            })}
          </div>
        </Modal>
      )}
      {menu && (
        <Modal open onClose={() => setMenu(null)} title={menu.titre} size="sm">
          <div className="f-box">
            {menu.actions.map(a => (
              <button key={a.label} type="button" className="f-ln f-ln-btn" onClick={() => { setMenu(null); a.fn(); }} style={a.danger ? { color: 'var(--neg)' } : undefined}>
                <span className="shrink-0 flex" style={{ color: a.danger ? 'var(--neg)' : 'var(--muted)' }}>{a.icon}</span>
                <span className="flex-1 min-w-0 text-left">{a.label}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      <Confirm open={!!suppr} title={suppr ? `Supprimer ${typeRes(suppr.t).suppr}` : ''} onClose={() => setSuppr(null)}
        message={suppr ? `Supprimer « ${suppr.o.titre} » ?` : ''} onConfirm={() => supprimer(suppr)} />
    </div>
  );
};

// ---------- Rubrique Obsidian ----------
const ObsidianRubrique = ({ data, commit, token, montrer, onGenererQcm }) => {
  const obs = useObsidian(token, data.obsidian);
  const matieres = useMatieres(data);
  const [config, setConfig] = useState(false);
  const nbNotes = obs.fichiers.filter(x => /\.md$/i.test(x.path)).length;
  const enFiche = (f) => {
    const maintenant = new Date().toISOString();
    commit(d => ({ ...d, fiches: [...d.fiches, { id: uid('fiche'), ...f, creeLe: maintenant, modifieLe: maintenant }] }));
    montrer('Fiche créée');
  };
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Obsidian" meta={obs.depot ? pluriel(nbNotes, 'note') : null} />
      <ObsidianView obs={obs} token={token} ressources={data.ressources} matieres={matieres}
        onConfigurer={() => setConfig(true)} onEnFiche={enFiche} onGenererQcm={onGenererQcm} />
      {config && (
        <ObsidianConfig initial={data.obsidian} onClose={() => setConfig(false)}
          onSave={(c) => { commit(d => ({ ...d, obsidian: c })); setConfig(false); }} />
      )}
    </div>
  );
};
