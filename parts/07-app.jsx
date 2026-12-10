
// ============================================================
// PARAMÈTRES
// ============================================================

const TitreSection = ({ children, action }) => <div className="f-sec-h"><h4>{children}</h4>{action}</div>;

const SettingsModal = ({
  open, onClose, themePref, onThemeChange, bgEnabled, onBgToggle,
  nbImport, onImportIcs, onClearIcs, onExport, onImportClick, compte,
}) => (
  <Modal open={open} onClose={onClose} title="Paramètres" size="md">
    <div className="flex flex-col gap-6">
      <section className="flex flex-col">
        <TitreSection>Apparence</TitreSection>
        <div className="f-box">
          <Ligne label="Thème">
            <Seg label="Thème" value={themePref} onChange={onThemeChange}
              options={[{ id: 'auto', label: 'Auto' }, { id: 'light', label: 'Clair' }, { id: 'dark', label: 'Sombre' }]} />
          </Ligne>
          <Ligne label="Fond animé"><Switch on={bgEnabled} onChange={onBgToggle} label="Fond animé" /></Ligne>
        </div>
      </section>

      <section className="flex flex-col">
        <TitreSection>Emploi du temps</TitreSection>
        <div className="f-box">
          <Ligne label="Importer un fichier .ics" icon={CalendarDays} onClick={onImportIcs}><ChevronRight size={15} className="t-faint" /></Ligne>
          {nbImport > 0 && (
            <Ligne label="Cours importés">
              <span className="t-muted f-num">{nbImport}</span>
              <Button variant="ghost" size="sm" onClick={onClearIcs} style={{ color: 'var(--neg)' }}>Effacer</Button>
            </Ligne>
          )}
        </div>
      </section>

      <section className="flex flex-col">
        <TitreSection action={<span className="text-xs f-num t-muted">{compte}</span>}>Données</TitreSection>
        <div className="f-box">
          <Ligne label="Importer mes données" icon={FolderOpen} onClick={onImportClick}><ChevronRight size={15} className="t-faint" /></Ligne>
          <Ligne label="Exporter mes données" icon={Download} onClick={onExport}><ChevronRight size={15} className="t-faint" /></Ligne>
        </div>
      </section>
    </div>
  </Modal>
);

// Identité tirée de la signature Zimbra : nom et formation en quelques mots (« BUT1 GEA · IUT de Caen »)
const lireIdentite = (signature, repli) => {
  const lignes = String(signature || '').split('\n').map(l => l.trim()).filter(Boolean);
  const nom = lignes[0] && lignes[0].length <= 40 && !/[@\d/]/.test(lignes[0]) ? lignes[0] : (repli || 'Profil');
  const brute = lignes[1] && !/@|^https?:|^\+?\d/.test(lignes[1]) ? lignes[1] : '';
  let bio = '';
  if (brute) {
    const formation = (brute.match(/\b(BUT|BTS|DUT|Licence|Master|L[1-3]|M[12])\s*\d?\s*(?:[A-Z]{2,}\b)?/) || [])[0];
    const ville = (brute.match(/(?:Pôle|Campus|Site)\s+de\s+([\p{Lu}][\p{L}-]+)/u) || [])[1];
    const etab = /\bIUT\b/.test(brute) ? 'IUT' : /universit/i.test(brute) ? 'Université' : '';
    bio = formation
      ? [formation.replace(/\s+/g, ' ').trim(), etab && ville ? `${etab} de ${ville}` : ville || etab].filter(Boolean).join(' · ')
      : brute.replace(/\s*\([^)]*\)/g, '').replace(/\s*\|\s*/g, ' · ').replace(/^[ÉE]tudiante?\s+en\s+/i, '').trim();
  }
  const initiales = nom.split(/\s+/).filter(Boolean).slice(0, 2).map(m => m[0].toUpperCase()).join('');
  return { nom, bio, initiales };
};

const ProfilModal = ({
  open, onClose, signature,
  gistId, gistUser, isConnected, syncStatus, syncError, lastSyncAt, onConnect, onDisconnect, onForceSync,
  repo, onRepoChange, edtMaj, geaMaj, onCopierFavori, obsidian, onObsidian, groupes,
  pushEtat, notifs, onActiverNotifs, onDesactiverNotifs, onNotifsType,
}) => {
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const [copie, setCopie] = useState(false);
  useEffect(() => { if (!open) { setTokenInput(''); setShowToken(false); setLocalError(''); setCopie(false); } }, [open]);

  const connecter = async () => {
    if (!tokenInput.trim()) return;
    setBusy(true); setLocalError('');
    try { await onConnect(tokenInput.trim()); setTokenInput(''); } catch (err) { setLocalError(err.message); } finally { setBusy(false); }
  };
  const copierId = async () => {
    try { await navigator.clipboard.writeText(gistId); setCopie(true); setTimeout(() => setCopie(false), 1500); } catch { /* presse-papiers indisponible */ }
  };
  const id = lireIdentite(signature, gistUser);
  const quand = lastSyncAt ? new Date(lastSyncAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const etat = syncStatus === 'saving' ? 'Sauvegarde…' : syncStatus === 'loading' ? 'Chargement…' : syncStatus === 'error' ? 'Erreur de synchronisation'
    : `Synchronisé${quand ? ` · ${quand}` : ''}`;
  const etatCouleur = syncStatus === 'error' ? 'var(--neg)' : (syncStatus === 'saving' || syncStatus === 'loading') ? 'var(--m-wait-2)' : 'var(--m-ok)';

  return (
    <Modal open={open} onClose={onClose} title="Profil" size="md">
      <div className="flex flex-col gap-6">
        <div className="pf-tete">
          <span className="pf-av" aria-hidden="true">{id.initiales || <CircleUser size={22} />}</span>
          <span className="flex flex-col min-w-0" style={{ gap: 2 }}>
            <b className="t-ink truncate">{id.nom}</b>
            {id.bio && <span className="t-muted pf-bio truncate">{id.bio}</span>}
            {isConnected && (
              <span className="flex items-center gap-2 f-num pf-etat-l" style={syncStatus === 'error' ? { color: 'var(--neg)' } : undefined}>
                <span className="f-dot" style={{ background: etatCouleur }} />{etat}
              </span>
            )}
          </span>
        </div>

        <section className="flex flex-col">
          <TitreSection action={!isConnected && (
            <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer" className="f-lien">Créer un token</a>
          )}>Synchronisation Gist</TitreSection>
          {!isConnected ? (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <label className="relative flex-1 flex items-center min-w-0">
                  <input type={showToken ? 'text' : 'password'} value={tokenInput} onChange={(e) => setTokenInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') connecter(); }} placeholder="Token GitHub" aria-label="Token GitHub"
                    className="f-field f-mono" style={{ paddingRight: 40, fontSize: 12.5 }} autoComplete="off" />
                  <IconButton label={showToken ? 'Masquer' : 'Afficher'} onClick={() => setShowToken(v => !v)} className="f-eye no-touch-grow">
                    {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
                  </IconButton>
                </label>
                <Button onClick={connecter} disabled={busy || !tokenInput.trim()}>{busy ? 'Connexion…' : 'Connecter'}</Button>
              </div>
              {(localError || syncError) && <p className="text-xs t-neg">{localError || syncError}</p>}
            </div>
          ) : (
            <div className="f-box">
              <Ligne label="Gist">
                <button type="button" className="pf-gist f-mono no-touch-grow" onClick={copierId} title="Copier l'identifiant">
                  {copie ? 'Copié' : gistId.slice(0, 8)}
                </button>
              </Ligne>
              {syncError && <p className="text-xs t-neg f-ln">{syncError}</p>}
              <div className="f-ln pf-actions">
                <Button variant="ghost" onClick={onForceSync} disabled={syncStatus === 'loading' || syncStatus === 'saving'} className="no-touch-grow t-ink">
                  <RefreshCw size={15} className={syncStatus === 'loading' ? 'animate-spin' : ''} /> Recharger
                </Button>
                <Button variant="ghost" onClick={() => { if (window.confirm('Déconnecter la synchronisation ?')) onDisconnect(); }} className="no-touch-grow pf-deco">
                  Déconnecter
                </Button>
              </div>
            </div>
          )}
        </section>

        <section className="flex flex-col">
          <TitreSection>Unicaen</TitreSection>
          <div className="f-box">
            {groupes && <Ligne label="Groupes"><span className="t-ink3 f-num">TD {groupes.td} · TP {groupes.tp}</span></Ligne>}
            <Ligne label="EDT et mails"><span className="t-ink3 f-num">{horodatage(edtMaj)}</span></Ligne>
            <Ligne label="Site GEA">
              <span className="t-ink3 f-num">{horodatage(geaMaj)}</span>
              <a href={GEA_URL} target="_blank" rel="noopener noreferrer" className="f-ibtn" aria-label="Ouvrir le site GEA" title="Ouvrir le site GEA"><ExternalLink size={14} /></a>
            </Ligne>
            <Ligne label="Favori d'import" icon={Copy} onClick={onCopierFavori}><span className="t-muted text-xs">Copier</span></Ligne>
            <Ligne label="Dépôt GitHub">
              <input value={repo} onChange={(e) => onRepoChange(e.target.value.trim())} placeholder="compte/etudes"
                className="f-field f-field-sm f-mono" style={{ maxWidth: 190, fontSize: 12.5 }} aria-label="Dépôt GitHub" autoCapitalize="off" autoCorrect="off" />
            </Ligne>
          </div>
        </section>

        <section className="flex flex-col">
          <TitreSection>Notifications</TitreSection>
          <div className="f-box">
            <Ligne label="Sur cet appareil">
              {pushEtat === 'actif' || pushEtat === 'inactif'
                ? <Switch on={pushEtat === 'actif'} onChange={(v) => (v ? onActiverNotifs() : onDesactiverNotifs())} label="Notifications sur cet appareil" />
                : <span className="t-muted text-xs">{pushEtat === 'ecran' ? 'Depuis l’écran d’accueil' : pushEtat === 'refuse' ? 'Refusées dans les réglages' : pushEtat === 'attente' ? '…' : 'Indisponibles'}</span>}
            </Ligne>
            {pushEtat === 'actif' && (
              <>
                <Ligne label="Nouveaux mails"><Switch on={!notifs || notifs.mails !== false} onChange={(v) => onNotifsType('mails', v)} label="Nouveaux mails" /></Ligne>
                <Ligne label="Cours ajoutés"><Switch on={!notifs || notifs.cours !== false} onChange={(v) => onNotifsType('cours', v)} label="Cours ajoutés" /></Ligne>
              </>
            )}
          </div>
        </section>

        <section className="flex flex-col">
          <TitreSection>Obsidian</TitreSection>
          <div className="f-box">
            <Ligne label="Coffre" icon={Gem} onClick={onObsidian}>
              <span className="t-muted text-xs f-mono truncate" style={{ maxWidth: 190 }}>{obsidian && obsidian.depot ? `${obsidian.depot}${obsidian.dossier ? `/${obsidian.dossier}` : ''}` : 'Non relié'}</span>
              <ChevronRight size={15} className="t-faint" />
            </Ligne>
          </div>
        </section>
      </div>
    </Modal>
  );
};

// ============================================================
// FOND ANIMÉ — vague de particules (identique à Finances)
// ============================================================

const ParticleWaveBackground = ({ isDark }) => {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const particleColor = isDark ? (a) => `rgba(168,162,158,${a})` : (a) => `rgba(120,113,108,${a})`;
    const bgColor = isDark ? '#1c1917' : '#fafaf9';
    const COUNT = Math.min(350, Math.round(window.innerWidth * window.innerHeight / 5000));
    const pts = Array.from({ length: COUNT }, () => ({
      x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
      phase: Math.random() * Math.PI * 2, speed: 0.008 + Math.random() * 0.012,
      ampX: 6 + Math.random() * 10, ampY: 4 + Math.random() * 7, r: 0.8 + Math.random() * 1.4,
    }));
    pts.forEach(p => { p.ox = p.x; p.oy = p.y; });
    let t = 0;
    const draw = () => {
      if (document.hidden) { animRef.current = requestAnimationFrame(draw); return; }
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const p of pts) {
        p.x = p.ox + Math.sin(t * p.speed + p.phase) * p.ampX;
        p.y = p.oy + Math.cos(t * p.speed * 0.7 + p.phase) * p.ampY;
        ctx.fillStyle = particleColor(0.15 + Math.sin(t * p.speed + p.phase) * 0.15);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      t++;
      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener('resize', resize); };
  }, [isDark]);
  return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' }} aria-hidden="true" />;
};

// ============================================================
// APPLICATION
// ============================================================

const NAV = [
  { id: 'edt', label: 'Emploi du temps', court: 'EDT', icon: CalendarDays },
  { id: 'mails', label: 'Mails', court: 'Mails', icon: Mail },
  { id: 'notes', label: 'Notes', court: 'Notes', icon: GraduationCap },
  { id: 'ressources', label: 'Ressources', court: 'Ressources', icon: Library },
];
const SOUS_RESSOURCES = ['fiches', 'qcm', 'cartes', 'podcasts'];

function AppInner() {
  // Mobile : pas de zoom, plein écran
  useEffect(() => {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'viewport'); document.head.appendChild(meta); }
    meta.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover');
    if (!document.querySelector('link[rel~="icon"]')) {
      const icon = document.createElement('link');
      icon.setAttribute('rel', 'icon'); icon.setAttribute('type', 'image/svg+xml');
      icon.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(LOGO_SVG));
      document.head.appendChild(icon);
    }
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (!coarse) return undefined;
    const stop = (e) => e.preventDefault();
    const stopPinch = (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); };
    document.addEventListener('gesturestart', stop, { passive: false });
    document.addEventListener('gesturechange', stop, { passive: false });
    document.addEventListener('touchmove', stopPinch, { passive: false });
    return () => {
      document.removeEventListener('gesturestart', stop);
      document.removeEventListener('gesturechange', stop);
      document.removeEventListener('touchmove', stopPinch);
    };
  }, []);

  // ===== Données =====
  const [data, setDataRaw] = useState(() => migrer(LS.getJSON('etudes_data')));
  const commit = useCallback((fn) => setDataRaw(prev => ({ ...(typeof fn === 'function' ? fn(prev) : fn), savedAt: new Date().toISOString() })), []);
  useEffect(() => {
    const t = setTimeout(() => LS.set('etudes_data', JSON.stringify(data)), 250);
    return () => clearTimeout(t);
  }, [data]);

  const [edtDistant, setEdtDistant] = useState(() => LS.getJSON('etudes_edt'));
  useEffect(() => { if (edtDistant) LS.set('etudes_edt', JSON.stringify(edtDistant)); }, [edtDistant]);

  // ===== Navigation =====
  const [view, setView] = useState(() => {
    const v = LS.get('etudes_view', 'edt');
    if (SOUS_RESSOURCES.includes(v) || v === 'moodle') return 'ressources';
    return NAV.some(n => n.id === v) || v === 'obsidian' ? v : 'edt';
  });
  const [focus, setFocus] = useState(null);
  const [signal, setSignal] = useState({ type: null, n: 0 });
  const envoyer = (type) => setSignal(s => ({ type, n: s.n + 1 }));
  const goTo = (cible, matiere = null) => {
    const sous = SOUS_RESSOURCES.includes(cible);
    const id = sous ? 'ressources' : cible;
    setFocus(matiere || sous ? { view: cible, matiere, n: Date.now() } : null);
    setView(id); LS.set('etudes_view', id);
    window.scrollTo(0, 0);
  };

  // ===== Apparence =====
  const [themePref, setThemePref] = useState(() => LS.get('etudes_theme', 'auto'));
  const [bgEnabled, setBgEnabled] = useState(() => LS.get('etudes_bg', '1') !== '0');
  const [systemDark, setSystemDark] = useState(() => !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches));
  const [isTouch, setIsTouch] = useState(() => window.innerWidth <= 768 || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
  useEffect(() => {
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const onScheme = (e) => setSystemDark(e.matches);
    const onResize = () => setIsTouch(window.innerWidth <= 768 || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
    mq?.addEventListener?.('change', onScheme);
    window.addEventListener('resize', onResize);
    return () => { mq?.removeEventListener?.('change', onScheme); window.removeEventListener('resize', onResize); };
  }, []);
  const isDark = themePref === 'dark' || (themePref === 'auto' && systemDark);
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', isDark);
    if (isTouch) html.setAttribute('data-touch', '1'); else html.removeAttribute('data-touch');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#1c1917' : '#fafaf9');
  }, [isDark, isTouch]);
  useEffect(() => { LS.set('etudes_theme', themePref); }, [themePref]);
  useEffect(() => { LS.set('etudes_bg', bgEnabled ? '1' : '0'); }, [bgEnabled]);

  // ===== Gist =====
  const [gistToken, setGistToken] = useState(() => LS.get('etudes_gist_token'));
  const [gistId, setGistId] = useState(() => LS.get('etudes_gist_id'));
  const [gistUser, setGistUser] = useState(() => LS.get('etudes_gist_user'));
  const [repo, setRepo] = useState(() => LS.get('etudes_repo', depotParDefaut()));
  useEffect(() => { LS.set('etudes_repo', repo); }, [repo]);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [syncError, setSyncError] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showProfil, setShowProfil] = useState(false);
  const [configObs, setConfigObs] = useState(false);
  const [edtBusy, setEdtBusy] = useState(false);
  const [toast, setToast] = useState('');
  const chargeRef = useRef(false);
  const [pret, setPret] = useState(() => !(LS.get('etudes_gist_token') && LS.get('etudes_gist_id')));
  const dejaEnvoye = useRef(null);
  const saveTimer = useRef(null);
  const isGistConnected = !!(gistToken && gistId);
  const dataRef = useRef(data);
  dataRef.current = data;

  const montrer = (msg) => { setToast(msg); setTimeout(() => setToast(t => (t === msg ? '' : t)), 3200); };

  // ===== Notifications (Web Push envoyées par le robot) =====
  // actif | inactif | ecran (iPhone : ouvrir depuis l'écran d'accueil) | refuse | indispo | attente
  const [pushEtat, setPushEtat] = useState('attente');
  const lirePushEtat = useCallback(async () => {
    try {
      const support = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      if (!support) {
        const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const app = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
        setPushEtat(ios && !app ? 'ecran' : 'indispo');
        return;
      }
      if (Notification.permission === 'denied') { setPushEtat('refuse'); return; }
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg && await reg.pushManager.getSubscription();
      setPushEtat(sub && Notification.permission === 'granted' ? 'actif' : 'inactif');
    } catch { setPushEtat('indispo'); }
  }, []);
  useEffect(() => { lirePushEtat(); }, [lirePushEtat]);

  // Le plus récent des deux l'emporte (champ savedAt)
  const adopter = (distant) => {
    if (!distant) return false;
    const local = dataRef.current;
    if (!local.savedAt || (distant.savedAt && distant.savedAt >= local.savedAt)) {
      const d = migrer(distant);
      dejaEnvoye.current = d.savedAt;
      setDataRaw(d);
      return true;
    }
    return false;
  };

  // Clé publique VAPID (base64url) → octets attendus par pushManager.subscribe
  const octetsCle = (b64) => {
    const s = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
    return Uint8Array.from(bin, ch => ch.charCodeAt(0));
  };
  const nomAppareil = () => {
    const ua = navigator.userAgent || '';
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/Android/.test(ua)) return 'Android';
    if (/Mac/.test(ua)) return 'Mac';
    if (/Windows/.test(ua)) return 'Windows';
    return 'Navigateur';
  };
  const activerNotifs = async () => {
    const cle = edtDistant && edtDistant.push && edtDistant.push.cle;
    if (!cle) { montrer('Disponible après la prochaine mise à jour de l’EDT'); return; }
    try {
      // Demandée tout de suite : Safari exige que la demande suive directement le geste
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setPushEtat(permission === 'denied' ? 'refuse' : 'inactif'); return; }
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register('./sw.js'));
      await navigator.serviceWorker.ready;
      const octets = octetsCle(cle);
      let sub = await reg.pushManager.getSubscription();
      const actuelle = sub && sub.options && sub.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
      if (sub && (!actuelle || actuelle.length !== octets.length || actuelle.some((x, i) => x !== octets[i]))) { await sub.unsubscribe(); sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets });
      const j = sub.toJSON();
      commit(d => {
        const n = d.notifs || {};
        const autres = (n.abonnements || []).filter(a => a && a.endpoint !== j.endpoint);
        return { ...d, notifs: { ...n, abonnements: [...autres, { endpoint: j.endpoint, keys: j.keys, appareil: nomAppareil(), le: new Date().toISOString() }].slice(-6) } };
      });
      setPushEtat('actif');
      montrer('Notifications activées');
    } catch (e) {
      montrer('Notifications impossibles sur cet appareil');
      lirePushEtat();
    }
  };
  const desactiverNotifs = async () => {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg && await reg.pushManager.getSubscription();
      if (sub) {
        const fin = sub.endpoint;
        await sub.unsubscribe();
        commit(d => ({ ...d, notifs: { ...(d.notifs || {}), abonnements: ((d.notifs && d.notifs.abonnements) || []).filter(a => a && a.endpoint !== fin) } }));
      }
    } catch { /* déjà désabonné */ }
    setPushEtat('inactif');
  };
  const notifsType = (type, v) => commit(d => ({ ...d, notifs: { ...(d.notifs || {}), [type]: v } }));

  const chargerGist = async (token = gistToken, id = gistId) => {
    setSyncStatus('loading'); setSyncError('');
    try {
      const { data: distant, edt, updatedAt } = await gistApi.readAll(token, id);
      const pris = adopter(distant);
      if (edt) setEdtDistant(edt);
      setLastSyncAt(updatedAt);
      chargeRef.current = true;
      setSyncStatus('saved');
      if (!pris) { dejaEnvoye.current = null; setDataRaw(d => ({ ...d })); }
      setPret(true);
      return edt;
    } catch (err) {
      setSyncStatus('error'); setSyncError(err.message);
      setPret(true);
      return null;
    }
  };

  // Relance discrète du robot quand les données datent de plus de 20 min (ouverture ou retour sur l'appli)
  const autoLance = useRef(false);
  const relancerSiAncien = async (edt) => {
    if (!repo || !gistToken || !gistId || autoLance.current) return;
    const age = edt?.majLe ? Date.now() - new Date(edt.majLe).getTime() : Infinity;
    const dernier = Number(LS.get('etudes_auto_lance', '0')) || 0;
    if (age < 20 * 60000 || Date.now() - dernier < 10 * 60000) return;
    autoLance.current = true;
    LS.set('etudes_auto_lance', String(Date.now()));
    const avant = edt?.majLe || '';
    try {
      await gistApi.lancerEdt(gistToken, repo);
      for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 15000));
        const { edt: frais } = await gistApi.readAll(gistToken, gistId);
        if (frais?.majLe && frais.majLe !== avant) { setEdtDistant(frais); break; }
      }
    } catch { /* l'actualisation manuelle reste disponible */ }
    finally { autoLance.current = false; }
  };

  useEffect(() => {
    if (isGistConnected) chargerGist().then(relancerSiAncien);
    const onVisible = () => { if (document.visibilityState === 'visible' && isGistConnected && chargeRef.current) chargerGist().then(relancerSiAncien); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gistToken, gistId]);

  // Sauvegarde automatique 1,5 s après la dernière modification
  useEffect(() => {
    if (!isGistConnected || !chargeRef.current) return undefined;
    if (data.savedAt && data.savedAt === dejaEnvoye.current) return undefined;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      setSyncStatus('saving');
      const envoi = dataRef.current;
      gistApi.update(gistToken, gistId, envoi)
        .then(g => { dejaEnvoye.current = envoi.savedAt; setSyncStatus('saved'); setLastSyncAt(g.updated_at || new Date().toISOString()); setSyncError(''); })
        .catch(err => { setSyncStatus('error'); setSyncError(err.message); });
    }, 1500);
    return () => clearTimeout(saveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, gistToken, gistId]);

  const connectGist = async (token) => {
    setSyncStatus('loading'); setSyncError('');
    try {
      const user = await gistApi.checkToken(token);
      const existants = await gistApi.findExisting(token);
      let id;
      if (existants.length) {
        id = existants[0].id;
        const { data: distant, edt, updatedAt } = await gistApi.readAll(token, id);
        if (!adopter(distant)) dejaEnvoye.current = null;
        if (edt) setEdtDistant(edt);
        setLastSyncAt(updatedAt);
      } else {
        const g = await gistApi.create(token, { ...dataRef.current, savedAt: dataRef.current.savedAt || new Date().toISOString() });
        id = g.id;
        dejaEnvoye.current = dataRef.current.savedAt;
        setLastSyncAt(g.updated_at);
      }
      setGistToken(token); setGistId(id); setGistUser(user.login);
      LS.set('etudes_gist_token', token); LS.set('etudes_gist_id', id); LS.set('etudes_gist_user', user.login);
      chargeRef.current = true;
      setSyncStatus('saved');
      // Données locales plus récentes que le Gist : on les envoie
      if (dejaEnvoye.current === null) setDataRaw(d => ({ ...d }));
    } catch (err) {
      setSyncStatus('error'); setSyncError(err.message);
      throw err;
    }
  };
  const disconnectGist = () => {
    setGistToken(''); setGistId(''); setGistUser('');
    LS.set('etudes_gist_token', ''); LS.set('etudes_gist_id', ''); LS.set('etudes_gist_user', '');
    setSyncStatus('idle'); setSyncError(''); chargeRef.current = false;
  };

  // ===== Emploi du temps =====
  const ressources = data.ressources;
  const cours = useMemo(() => {
    const modifs = data.edtModifs || {};
    const base = fusionnerCours(edtDistant?.cours || [], (data.gea && data.gea.edt) || [], data.edtImport || [])
      .map(c => nettoyerCours(c, ressources, modifs)).filter(c => !Number.isNaN(c.debut.getTime()));
    // Examens datés du site GEA (« charge de travail ») absents de l'emploi du temps
    const examensGea = ((data.gea && data.gea.evaluations) || []).filter(e => e.date && e.heure).map(e => {
      const r = trouverRessource(ressources, e.module) || ressourceDuTitre(e.module || e.libelle || '', '', ressources);
      const code = r ? r.code : '';
      const debut = new Date(e.date);
      return nettoyerCours({ id: `geaeval_${e.id}`, debut: debut.toISOString(), fin: new Date(debut.getTime() + 2 * 3600000).toISOString(),
        titre: code ? `${e.libelle} [MOD:${code}]` : e.libelle }, ressources, modifs);
    }).map(c => ({ ...c, examen: !c.masque, sourceEval: true }));
    const fusion = [...base];
    for (const ex of examensGea) {
      if (!Number.isNaN(ex.debut.getTime()) && !fusion.some(c => c.examen && c.code && c.code === ex.code && sameDay(c.debut, ex.debut))) fusion.push(ex);
    }
    return fusion.sort((a, b) => a.debut - b.debut);
  }, [edtDistant, data.gea, data.edtImport, data.edtModifs, ressources]);

  const modifierCours = (cle, valeur, aRetirer) => commit(d => {
    const m = { ...(d.edtModifs || {}) };
    if (valeur) m[cle] = valeur; else delete m[cle];
    if (aRetirer) delete m[aRetirer];
    return { ...d, edtModifs: m };
  });

  // Examens de l'EDT et évaluations du site GEA → notes à venir
  useEffect(() => {
    if (!pret) return;
    if (synchroExamens(dataRef.current, cours)) {
      commit(d => ({ ...d, evaluations: synchroExamens(d, cours) || d.evaluations }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, cours, data.gea, data.semestres, data.ressources, data.examensIgnores]);

  // Ouverture depuis une notification : #vue=mails au lancement, ou message du service worker
  const chargerRef = useRef(null);
  chargerRef.current = chargerGist;
  useEffect(() => { if (showProfil) lirePushEtat(); }, [showProfil, lirePushEtat]);
  useEffect(() => {
    const lireVue = () => {
      const h = window.location.hash || '';
      if (!h.startsWith('#vue=')) return;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      const vue = decodeURIComponent(h.slice(5));
      if (NAV.some(n => n.id === vue)) goTo(vue);
    };
    lireVue();
    window.addEventListener('hashchange', lireVue);
    const surMessage = (e) => {
      const d = e.data || {};
      if (d.type !== 'ouvrir') return;
      if (d.vue && NAV.some(n => n.id === d.vue)) goTo(d.vue);
      if (chargerRef.current) chargerRef.current();
    };
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', surMessage);
    return () => {
      window.removeEventListener('hashchange', lireVue);
      if ('serviceWorker' in navigator) navigator.serviceWorker.removeEventListener('message', surMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Import envoyé par le favori (#import=…), appliqué une fois les données à jour
  const [importRecu, setImportRecu] = useState(null);
  useEffect(() => {
    const lire = () => {
      const h = window.location.hash || '';
      if (!h.startsWith('#import=')) return;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      decoderImport(h.slice(8)).then(setImportRecu).catch(() => montrer('Import illisible'));
    };
    lire();
    window.addEventListener('hashchange', lire);
    return () => window.removeEventListener('hashchange', lire);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!pret || !importRecu) return;
    const imp = importRecu;
    setImportRecu(null);
    if (imp.source === 'gea') {
      commit(d => ({ ...d, gea: { majLe: imp.majLe, absences: imp.absences || [], evaluations: imp.evaluations || [], edt: imp.edt || [] } }));
      montrer(`Site GEA : ${pluriel((imp.evaluations || []).length, 'évaluation')}, ${pluriel((imp.absences || []).length, 'absence')}, ${(imp.edt || []).length} cours`);
      goTo('notes');
    } else if (imp.source === 'moodle') {
      commit(d => ({ ...d, moodle: { majLe: imp.majLe, cours: imp.cours || [], echeances: imp.echeances || [] } }));
      montrer(`Moodle : ${pluriel((imp.cours || []).length, 'cours', 'cours')}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, importRecu]);

  // Réponses aux mails : déposées dans la boîte d'envoi du Gist, envoyées par le robot
  const repondreMail = (item) => {
    commit(d => ({ ...d, boiteEnvoi: [...(d.boiteEnvoi || []), item] }));
    montrer('Réponse en attente d’envoi');
    relancerRobot();
  };

  // Lance le robot après l'enregistrement du Gist, puis recharge son résultat dès qu'il change
  const attenteRobot = useRef(false);
  const relancerRobot = async () => {
    if (!repo || !gistToken || !gistId || attenteRobot.current) return;
    attenteRobot.current = true;
    const avant = edtDistant?.majLe || '';
    try {
      await new Promise(r => setTimeout(r, 4000));
      await gistApi.lancerEdt(gistToken, repo);
      for (let i = 0; i < 18; i++) {
        await new Promise(r => setTimeout(r, 10000));
        const { edt } = await gistApi.readAll(gistToken, gistId);
        if (edt && edt.majLe && edt.majLe !== avant) { setEdtDistant(edt); break; }
      }
    } catch { /* le robot passera de toute façon dans les 30 minutes */ }
    finally { attenteRobot.current = false; }
  };

  // QCM générés par l'IA à partir d'une fiche ou d'une note Obsidian (traités par le robot)
  const genererQcm = ({ type = 'qcm', titre, matiere, contenu, source }) => {
    const texte = String(contenu || '').trim();
    const id = uid('ia');
    const nb = type === 'cartes' ? (texte.length < 1500 ? 10 : 20) : (texte.length < 1500 ? 6 : 10);
    commit(d => ({ ...d, demandesQcm: [...(d.demandesQcm || []), { id, type, titre: titre || 'Fiche', matiere: matiere || '', source: source || '', contenu: texte.slice(0, 20000), nb, creeLe: new Date().toISOString() }] }));
    montrer(type === 'cartes' ? 'Flashcards en préparation' : 'QCM en préparation');
    relancerRobot();
  };
  useEffect(() => {
    const resultats = (edtDistant && edtDistant.qcmsIA) || [];
    const demandes = data.demandesQcm || [];
    const finies = demandes.filter(dm => resultats.some(r => r.id === dm.id));
    if (!finies.length) return;
    const maintenant = new Date().toISOString();
    const nouveaux = [];
    const paquets = [];
    const erreurs = [];
    finies.forEach(dm => {
      const r = resultats.find(x => x.id === dm.id);
      if (dm.type === 'cartes') {
        const cartes = r.ok && r.cartes && Array.isArray(r.cartes.cartes)
          ? r.cartes.cartes.map(c => ({ id: uid('carte'), recto: String(c.recto || '').trim(), verso: String(c.verso || '').trim() })).filter(c => c.recto && c.verso) : [];
        if (cartes.length) paquets.push({ id: `paquet_${dm.id}`, titre: (r.cartes.titre || dm.titre).trim(), matiere: dm.matiere || '', cartes, ia: true, creeLe: maintenant, modifieLe: maintenant });
        else erreurs.push(r.erreur ? String(r.erreur).replace(/^[\w.-]+ : /, '').slice(0, 120) : dm.titre);
        return;
      }
      const qs = r.ok && r.qcm && Array.isArray(r.qcm.questions) ? r.qcm.questions.map(normaliserQuestion).filter(q => q.enonce && q.propositions.length >= 2 && q.reponses.length) : [];
      if (qs.length) {
        nouveaux.push({ id: `qcm_${dm.id}`, titre: (r.qcm.titre || `QCM · ${dm.titre}`).trim(), matiere: dm.matiere || '', questions: qs, tentatives: [], stats: {}, ia: true, creeLe: maintenant, modifieLe: maintenant });
      } else erreurs.push(r.erreur ? String(r.erreur).replace(/^[\w.-]+ : /, '').slice(0, 120) : dm.titre);
    });
    commit(d => ({
      ...d,
      qcms: [...d.qcms, ...nouveaux.filter(n => !d.qcms.some(x => x.id === n.id))],
      flashcards: [...(d.flashcards || []), ...paquets.filter(n => !(d.flashcards || []).some(x => x.id === n.id))],
      demandesQcm: (d.demandesQcm || []).filter(dm => !finies.some(f => f.id === dm.id)),
    }));
    if (nouveaux.length) montrer(nouveaux.length > 1 ? `${nouveaux.length} QCM prêts` : `QCM prêt : ${nouveaux[0].titre}`);
    else if (paquets.length) montrer(`Flashcards prêtes : ${paquets[0].titre}`);
    else if (erreurs.length) montrer(`Génération impossible : ${erreurs[0]}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edtDistant, data.demandesQcm]);
  const annulerEnvoi = (id) => commit(d => ({ ...d, boiteEnvoi: (d.boiteEnvoi || []).filter(x => x.id !== id) }));
  useEffect(() => {
    const ok = new Set(((edtDistant && edtDistant.envoyes) || []).filter(r => r.ok).map(r => r.id));
    if (ok.size && (data.boiteEnvoi || []).some(x => ok.has(x.id))) {
      commit(d => ({ ...d, boiteEnvoi: (d.boiteEnvoi || []).filter(x => !ok.has(x.id)) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edtDistant, data.boiteEnvoi]);

  const actualiserEdt = async () => {
    if (edtBusy) return;
    if (!isGistConnected) { setShowProfil(true); return; }
    setEdtBusy(true);
    const avant = edtDistant?.majLe || '';
    try {
      if (repo) {
        try {
          await gistApi.lancerEdt(gistToken, repo);
          montrer('Mise à jour lancée');
          for (let i = 0; i < 12; i++) {
            await new Promise(r => setTimeout(r, 10000));
            const { edt } = await gistApi.readAll(gistToken, gistId);
            if (edt && edt.majLe && edt.majLe !== avant) { setEdtDistant(edt); montrer('Emploi du temps à jour'); return; }
          }
          montrer('Mise à jour toujours en cours');
          return;
        } catch (err) {
          montrer(err.message);
        }
      }
      const edt = await chargerGist();
      if (edt && edt.majLe !== avant) montrer('Emploi du temps à jour');
    } finally {
      setEdtBusy(false);
    }
  };

  const icsRef = useRef(null);
  const importerIcs = async (file) => {
    try {
      const liste = lireICS(await lireFichierTexte(file));
      if (!liste.length) { montrer('Aucun cours dans ce fichier'); return; }
      commit(d => {
        const ids = new Set(liste.map(c => c.id));
        return { ...d, edtImport: [...(d.edtImport || []).filter(c => !ids.has(c.id)), ...liste] };
      });
      montrer(`${pluriel(liste.length, 'cours importé', 'cours importés')}`);
      setShowSettings(false);
      goTo('edt');
    } catch (err) { montrer(err.message); }
  };

  // Compteurs par ressource pour le détail d'un cours
  const compteurs = useCallback((code) => {
    const sem = data.semestres.find(s => s.id === data.semestreActif) || data.semestres[0];
    const evs = data.evaluations.filter(e => e.semestreId === sem.id && e.ressource === code);
    const cle = infoMatiere(ressources, code).cle;
    return {
      moyenne: moyenneEvals(evs),
      fiches: data.fiches.filter(f => !f.archive && infoMatiere(ressources, f.matiere).cle === cle).length,
      qcms: data.qcms.filter(q => !q.archive && infoMatiere(ressources, q.matiere).cle === cle).length,
    };
  }, [data, ressources]);

  const copierFavori = async () => {
    try { await navigator.clipboard.writeText(codeFavori()); montrer('Favori copié'); } catch { montrer('Copie impossible'); }
  };

  // ===== Import / export =====
  const jsonRef = useRef(null);
  const exporter = () => telecharger(`etudes-${toISODate(new Date())}.json`, JSON.stringify(data, null, 2));
  const importerDonnees = async (file) => {
    try {
      const obj = JSON.parse(await lireFichierTexte(file));
      if (!obj || !Array.isArray(obj.semestres)) throw new Error('Fichier non reconnu');
      if (!window.confirm('Remplacer toutes les données par ce fichier ?')) return;
      commit(() => migrer(obj));
      montrer('Données importées');
    } catch (err) { montrer(err.message); }
  };

  // ===== Barre du haut : actions selon la rubrique =====
  const syncBusy = syncStatus === 'saving' || syncStatus === 'loading';
  const syncColor = syncStatus === 'error' ? 'var(--neg)' : syncBusy ? 'var(--m-wait-2)' : syncStatus === 'saved' ? 'var(--m-ok)' : 'var(--faint)';
  const syncTitle = syncStatus === 'saving' ? 'Sauvegarde…' : syncStatus === 'loading' ? 'Chargement…' : syncStatus === 'error' ? `Erreur : ${syncError}` : `Synchronisé · ${horodatage(lastSyncAt)}`;
  const syncIcon = (size) => (syncBusy
    ? <RefreshCw size={size} className="animate-spin" style={{ color: syncColor }} />
    : syncStatus === 'error' ? <AlertCircle size={size} style={{ color: syncColor }} /> : <span className="f-dot" style={{ background: syncColor }} />);

  const actions = {
    edt: [{ label: 'Actualiser', icon: <RefreshCw size={18} className={edtBusy ? 'animate-spin' : ''} />, fn: actualiserEdt }],
    notes: [{ label: 'Ajouter une note', icon: <Plus size={19} />, fn: () => envoyer('add'), main: true }],
    ressources: [{ label: 'Ajouter une ressource', icon: <Plus size={19} />, fn: () => envoyer('add'), main: true }],
    obsidian: [],
    mails: [{ label: 'Actualiser', icon: <RefreshCw size={18} className={edtBusy ? 'animate-spin' : ''} />, fn: actualiserEdt }],
  }[view];
  const mails = (edtDistant && edtDistant.mails) || [];
  const perso = useMemo(() => groupesPerso(data.gea), [data.gea]);
  const nonLus = useMemo(() => {
    const lusLocaux = new Set(data.mailsLus || []);
    return mails.filter(m => m.nonLu && !lusLocaux.has(m.id) && !lireMail(m, data.mailsMasques, perso).masque).length;
  }, [mails, data.mailsLus, data.mailsMasques, perso]);

  const compte = `${pluriel(data.evaluations.length, 'note')} · ${pluriel(data.fiches.length, 'fiche')} · ${pluriel(data.qcms.length, 'QCM', 'QCM')}`;

  return (
    <div className="f-app" style={{ backgroundColor: bgEnabled ? 'transparent' : 'var(--bg)' }}>
      {bgEnabled && <ParticleWaveBackground isDark={isDark} />}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <style>{APP_CSS}</style>
        <div className="f-shell">
          <aside className="f-side" aria-label="Navigation principale">
            <div className="flex items-center gap-2 f-brand">
              <LogoMark size={26} />
              <span className="t-ink font-semibold" style={{ fontSize: 14 }}>Études</span>
            </div>
            <nav className="flex flex-col" style={{ gap: 2 }} aria-label="Rubriques">
              {NAV.map(item => {
                const Icon = item.icon;
                const on = view === item.id;
                return (
                  <button key={item.id} type="button" onClick={() => goTo(item.id)} aria-current={on ? 'page' : undefined} className={`f-nav no-touch-grow ${on ? 'on' : ''}`}>
                    <Icon size={16} strokeWidth={on ? 2.1 : 1.8} />{item.label}
                    {item.id === 'mails' && nonLus > 0 && <span className="ct">{nonLus}</span>}
                  </button>
                );
              })}
            </nav>
            <div className="mt-auto flex flex-col" style={{ gap: 2 }}>
              <button type="button" onClick={() => goTo('obsidian')} aria-current={view === 'obsidian' ? 'page' : undefined} className={`f-nav no-touch-grow ${view === 'obsidian' ? 'on' : ''}`}>
                <Gem size={16} strokeWidth={view === 'obsidian' ? 2.1 : 1.8} /> Obsidian
              </button>
              <button type="button" onClick={() => setShowProfil(true)} title={isGistConnected ? syncTitle : undefined} className="f-nav no-touch-grow">
                <CircleUser size={16} strokeWidth={1.8} /> Profil
                {isGistConnected && <span className="f-nav-etat">{syncIcon(12)}</span>}
              </button>
              <button type="button" onClick={() => setShowSettings(true)} className="f-nav no-touch-grow">
                <SlidersHorizontal size={16} strokeWidth={1.8} /> Paramètres
              </button>
            </div>
          </aside>

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="f-topbar">
              <LogoMark size={28} />
              <span className="t-ink font-semibold" style={{ fontSize: 15 }}>Études</span>
              <div className="ml-auto flex items-center" style={{ gap: 2 }}>
                <IconButton label="Obsidian" onClick={() => goTo('obsidian')} className={`f-ibtn-lg ${view === 'obsidian' ? 'f-ibtn-on' : ''}`}><Gem size={18} /></IconButton>
                <IconButton label={isGistConnected ? `Profil · ${syncTitle}` : 'Profil'} onClick={() => setShowProfil(true)} className="f-ibtn-lg pf-btn">
                  <CircleUser size={19} />
                  {isGistConnected && <span className={`pf-etat ${syncBusy ? 'pf-attente' : ''}`} style={{ background: syncColor }} />}
                </IconButton>
                <IconButton label="Paramètres" onClick={() => setShowSettings(true)} className="f-ibtn-lg"><SlidersHorizontal size={18} /></IconButton>
                {actions.map(a => (
                  <IconButton key={a.label} label={a.label} onClick={a.fn} className={`f-ibtn-lg ${a.main ? 'f-add' : ''}`}>{a.icon}</IconButton>
                ))}
              </div>
            </header>

            <main className="f-main">
              <div className="f-wrap">
                {view === 'edt' && (
                  <EdtView cours={cours} majLe={edtDistant?.majLe} onRefresh={actualiserEdt} refreshing={edtBusy}
                    onImportIcs={() => icsRef.current?.click()} onOpenSettings={() => setShowProfil(true)}
                    onGoto={goTo} compteurs={compteurs} ressources={ressources} modifs={data.edtModifs || {}} onModif={modifierCours} />
                )}
                {view === 'notes' && <NotesView key={focus?.n || 'notes'} data={data} commit={commit} focus={focus} signal={signal} />}
                {view === 'ressources' && (
                  <RessourcesView key={focus?.n || 'ressources'} data={data} commit={commit} focus={focus} signal={signal} token={gistToken} />
                )}
                {view === 'obsidian' && <ObsidianRubrique data={data} commit={commit} token={gistToken} montrer={montrer} />}
                {view === 'mails' && (
                  <MailsView mails={mails} data={data} commit={commit} majLe={edtDistant?.majLe} onRefresh={actualiserEdt} refreshing={edtBusy}
                    envoyes={edtDistant?.envoyes} signature={edtDistant?.signature} signatureHtml={edtDistant?.signatureHtml} onRepondre={repondreMail} onAnnulerEnvoi={annulerEnvoi} />
                )}
              </div>
            </main>
          </div>
        </div>

        <nav className="f-bottom" aria-label="Rubriques">
          {NAV.map(item => {
            const Icon = item.icon;
            const on = view === item.id;
            return (
              <button key={item.id} type="button" onClick={() => goTo(item.id)} aria-label={item.label} title={item.label}
                aria-current={on ? 'page' : undefined} className={`f-tb no-touch-grow ${on ? 'on' : ''}`}>
                <span className="f-tb-ic">
                  <Icon size={25} strokeWidth={on ? 2.1 : 1.8} />
                  {item.id === 'mails' && nonLus > 0 && <i className="f-tb-dot" />}
                </span>
                <span className="f-tb-l">{item.court}</span>
              </button>
            );
          })}
        </nav>

        {toast && <div className="f-toast" role="status">{toast}</div>}

        <input ref={jsonRef} type="file" accept="application/json,.json" hidden
          onChange={(e) => { if (e.target.files[0]) importerDonnees(e.target.files[0]); e.target.value = ''; }} />
        <input ref={icsRef} type="file" accept=".ics,text/calendar" hidden
          onChange={(e) => { if (e.target.files[0]) importerIcs(e.target.files[0]); e.target.value = ''; }} />

        <SettingsModal
          open={showSettings} onClose={() => setShowSettings(false)}
          themePref={themePref} onThemeChange={setThemePref} bgEnabled={bgEnabled} onBgToggle={() => setBgEnabled(v => !v)}
          nbImport={(data.edtImport || []).length}
          onImportIcs={() => icsRef.current?.click()}
          onClearIcs={() => { if (window.confirm('Effacer les cours importés ?')) commit(d => ({ ...d, edtImport: [] })); }}
          onExport={exporter} onImportClick={() => jsonRef.current?.click()} compte={compte}
        />
        <ProfilModal
          open={showProfil} onClose={() => setShowProfil(false)} signature={edtDistant?.signature}
          gistId={gistId} gistUser={gistUser} isConnected={isGistConnected}
          syncStatus={syncStatus} syncError={syncError} lastSyncAt={lastSyncAt}
          onConnect={connectGist} onDisconnect={disconnectGist} onForceSync={() => chargerGist()}
          repo={repo} onRepoChange={setRepo} edtMaj={edtDistant?.majLe} geaMaj={data.gea?.majLe} onCopierFavori={copierFavori} groupes={perso}
          obsidian={data.obsidian} onObsidian={() => { setShowProfil(false); setConfigObs(true); }}
          pushEtat={pushEtat} notifs={data.notifs} onActiverNotifs={activerNotifs} onDesactiverNotifs={desactiverNotifs} onNotifsType={notifsType}
        />
        {configObs && (
          <ObsidianConfig initial={data.obsidian} onClose={() => setConfigObs(false)}
            onSave={(c) => { commit(d => ({ ...d, obsidian: c })); setConfigObs(false); }} />
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
