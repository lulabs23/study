// Récupère l'emploi du temps Unicaen (agenda « Emploi du temps » du webmail)
// et l'écrit dans le fichier edt.json du Gist de l'application Études.
//
// Lancé par .github/workflows/edt-unicaen.yml. Secrets du dépôt utilisés :
//   UNICAEN_USER      identifiant de l'ENT (sans ou avec @etu.unicaen.fr)
//   UNICAEN_PASSWORD  mot de passe de l'ENT
//   GIST_TOKEN        token GitHub avec accès aux Gists (le même que dans l'application)
//   GIST_ID           facultatif : identifiant du Gist (sinon recherché automatiquement)
// Envoie aussi les réponses déposées dans la boîte d'envoi de l'application
// et marque comme lus sur le webmail les mails ouverts dans l'application.
// Rien n'est écrit dans le journal à part des compteurs.

const env = process.env;
const UTILISATEUR = (env.UNICAEN_USER || '').trim();
const MOT_DE_PASSE = env.UNICAEN_PASSWORD || '';
const TOKEN = (env.GIST_TOKEN || '').trim();
let gistId = (env.GIST_ID || '').trim();
const SERVEUR = (env.UNICAEN_SERVEUR || 'https://webmail.unicaen.fr').replace(/\/+$/, '');
const AGENDA = env.UNICAEN_AGENDA || 'Emploi du temps';
const AVANT = Math.max(0, parseInt(env.EDT_SEMAINES_AVANT || '2', 10) || 0);
const APRES = Math.max(1, parseInt(env.EDT_SEMAINES_APRES || '16', 10) || 16);
const FICHIER_DONNEES = 'etudes-data.json';
const FICHIER_EDT = 'edt.json';
const JOURS_CONSERVES = 400;

const echec = (msg) => { console.error(`::error::${msg}`); process.exit(1); };

if (!UTILISATEUR || !MOT_DE_PASSE || !TOKEN) {
  console.log('Secrets UNICAEN_USER, UNICAEN_PASSWORD ou GIST_TOKEN absents : rien à faire.');
  process.exit(0);
}

// ---------- Dates ----------
const pad = (n) => String(n).padStart(2, '0');
const jourUTC = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const ajouterJours = (d, n) => new Date(d.getTime() + n * 86400000);
const lundiDe = (d) => { const j = jourUTC(d); return ajouterJours(j, -((j.getUTCDay() + 6) % 7)); };
const formatZimbra = (d) => `${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}`;

// Heure locale de Paris (« 20261124T083000 ») vers instant UTC
const parisVersUTC = (texte) => {
  const m = String(texte).match(/^(\d{4})(\d{2})(\d{2})T?(\d{2})?(\d{2})?(\d{2})?(Z)?$/);
  if (!m) return null;
  const [, y, mo, d, h = '0', mi = '0', s = '0', z] = m;
  const naif = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  if (z) return naif;
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(naif)).map(p => [p.type, p.value]));
  const vuParis = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return naif - (vuParis - naif);
};
const instant = (x) => {
  if (!x) return null;
  if (typeof x.u === 'number') return x.u;
  if (x.d) return parisVersUTC(x.d);
  return null;
};

// ---------- Webmail Unicaen ----------
const maintenant = new Date();
const debutPlage = ajouterJours(lundiDe(maintenant), -7 * AVANT);
const finPlage = ajouterJours(lundiDe(maintenant), 7 * APRES + 7);

const telecharger = (compte) => fetch(
  `${SERVEUR}/home/${encodeURIComponent(compte).replace(/%40/g, '@')}/${encodeURIComponent(AGENDA)}?auth=ba&fmt=json&start=${formatZimbra(debutPlage)}&end=${formatZimbra(finPlage)}`,
  {
    headers: {
      Authorization: `Basic ${Buffer.from(`${compte}:${MOT_DE_PASSE}`).toString('base64')}`,
      Accept: 'application/json',
      'User-Agent': 'Etudes (GitHub Actions)',
    },
  },
);

let reponse;
let compte = UTILISATEUR;
try {
  reponse = await telecharger(UTILISATEUR);
  if (reponse.status === 401 || reponse.status === 404) {
    compte = UTILISATEUR.includes('@') ? UTILISATEUR.split('@')[0] : `${UTILISATEUR}@etu.unicaen.fr`;
    reponse = await telecharger(compte);
  }
} catch (e) {
  echec(`Webmail Unicaen injoignable (${e.cause?.code || e.message}).`);
}
if (reponse.status === 401) echec('Identifiants Unicaen refusés (401). Vérifier UNICAEN_USER et UNICAEN_PASSWORD.');
if (reponse.status === 404) echec(`Agenda « ${AGENDA} » introuvable (404).`);
if (!reponse.ok) echec(`Webmail Unicaen : réponse ${reponse.status}.`);

const texte = await reponse.text();
let corps = {};
if (texte.trim()) {
  try { corps = JSON.parse(texte); } catch { echec('Réponse du webmail illisible (JSON attendu).'); }
}

const cours = [];
for (const a of corps.appt || []) {
  const inv = (a.inv || [])[0];
  const comp = inv && (inv.comp || [])[0];
  if (!comp) continue;
  const titre = comp.name || a.name || '';
  const lieu = comp.loc || a.loc || '';
  const description = (comp.desc && comp.desc[0] && comp.desc[0]._content) || comp.fr || a.fr || '';
  const s = instant(comp.s && comp.s[0]);
  const e = instant(comp.e && comp.e[0]);
  const dureeMs = s !== null && e !== null && e > s ? e - s : (a.dur || 3600000);
  const debuts = Array.isArray(a.inst) && a.inst.some(i => typeof i.s === 'number')
    ? a.inst.filter(i => typeof i.s === 'number').map(i => i.s)
    : (s !== null ? [s] : []);
  const base = a.uid || inv.uid || comp.uid || a.id || inv.id || titre;
  for (const debut of debuts) {
    cours.push({
      id: `${base}_${debut}`,
      debut: new Date(debut).toISOString(),
      fin: new Date(debut + dureeMs).toISOString(),
      titre,
      lieu,
      description,
    });
  }
}

// ---------- Repris de l'application : groupes, mails masqués, titres des cours ----------
const normTexte = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const sansPrefixe = (t) => String(t || '').trim().replace(/^S\d+\s*-\s*(?:[A-Z]{1,6}\d?\s+)?/, '').trim();
const titreCours = (titre) => sansPrefixe(String(titre || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+-\s+Salle\s*:.*$/i, ' ').replace(/\s{2,}/g, ' '))
  .replace(/^[\s\-–—:|·]+/, '').trim() || 'Cours';
const RE_PICTO_DEBUT = /^[\s\p{Extended_Pictographic}\u{1F7E0}-\u{1F7FF}⬛⬜■-◿️‍]+/u;
const nettoyerSujet = (s) => {
  const brut = String(s || '').normalize('NFC').trim();
  let t = brut, avant;
  do {
    avant = t;
    t = t.replace(/^\s*(?:(?:re|tr|fwd?|fw|réf)\s*(?:\[\d+\])?\s*:\s*)+/i, '')
      .replace(/^\s*\[[^\]]*\]\s*/, '').replace(/\s*\[[^\]]*\]\s*$/, '')
      .replace(/^\s*\([^)]*\)\s*/, '').replace(/\s*\([^)]*\)\s*$/, '')
      .replace(RE_PICTO_DEBUT, '')
      .replace(/^[\s\-–—:|/·•]+|[\s\-–—:|/·•]+$/g, '');
  } while (t !== avant);
  t = t.replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\(\s*[A-Z0-9][A-Z0-9._-]{2,}\s*\)/g, ' ');
  if (/^S\d+\s*-/.test(t)) t = sansPrefixe(t);
  t = t.replace(/\s{2,}/g, ' ').replace(/^[\s\-–—:|/·•]+|[\s\-–—:|/·•]+$/g, '').trim();
  return t || brut;
};
const groupesPerso = (gea) => {
  const td = {}, tp = {};
  ((gea && gea.edt) || []).forEach(c => {
    const g = String(c.groupes || '');
    const lt = g.match(/\bTD\s*([A-H])\b/g) || [];
    if (lt.length === 1) { const l = lt[0].slice(-1); td[l] = (td[l] || 0) + 1; }
    (g.match(/\bTP\s*([A-H][12])\b/g) || []).forEach(x => { const k = x.replace(/^TP\s*/, ''); tp[k] = (tp[k] || 0) + 1; });
  });
  const top = (o, def) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || def;
  return { td: top(td, 'C'), tp: top(tp, 'C2') };
};
const groupesCites = (texte) => {
  const t = String(texte || '');
  const out = new Set();
  for (const m of t.matchAll(/\bTD\s*-?\s*([A-F])\b/g)) out.add(m[1]);
  for (const m of t.matchAll(/\bTP\s*-?\s*([A-F][12]?)\b/g)) out.add(m[1]);
  for (const m of t.matchAll(/\b[Gg][Rr][Oo][Uu][Pp][Ee][Ss]?\s+([A-F][12]?(?:\s*(?:,|&|\/|\+|-|et|ET|Et)\s*(?:(?:le\s+|du\s+)?[Gg]roupe\s+)?[A-F][12]?)*)\b/g)) {
    m[1].split(/\s*(?:,|&|\/|\+|-|\bet\b|\bET\b|\bEt\b|\bgroupe\b|\bGroupe\b|\ble\b|\bdu\b)\s*/).forEach(g => { if (/^[A-F][12]?$/.test(g)) out.add(g); });
  }
  return [...out];
};
const RE_SAUF_GROUPES = /\b(?:sauf|excepté|hormis|hors|à part)\s+(?:pour\s+)?(?:les?\s+|la\s+)?(?:[Gg]roupes?\s+|TD\s*|TP\s*)([A-F][12]?(?:\s*(?:,|&|\/|et|ET)\s*(?:(?:le\s+)?[Gg]roupe\s+)?[A-F][12]?)*)\b/g;
const RE_TOUS_GROUPES = /\b(tous les groupes|toute la promo(tion)?|tous les GEA\s*1|l'ensemble des groupes)\b/i;
const MAILS_MASQUES_AUTO = [/^\s*\[ECAMPUS\]\s*Enregistrement disponible/i];
// Même décision que l'application : masqué automatiquement, par une règle ou parce qu'il vise un autre groupe
const mailMasque = (m, regles, perso) => {
  if (MAILS_MASQUES_AUTO.some(r => r.test(m.sujet || ''))) return true;
  if (regles.includes(normTexte(nettoyerSujet(m.sujet)).replace(/\d+/g, '#').trim())) return true;
  const texte = `${m.sujet || ''}\n${String(m.corps || m.extrait || '').slice(0, 700)}`;
  const exclus = [...texte.matchAll(RE_SAUF_GROUPES)].flatMap(x => groupesCites(`groupes ${x[1]}`));
  const groupes = groupesCites(texte.replace(RE_SAUF_GROUPES, ' '));
  const mien = groupes.includes(perso.td) || groupes.includes(perso.tp);
  if (exclus.includes(perso.td) || exclus.includes(perso.tp)) return true;
  return groupes.length > 0 && !mien && !RE_TOUS_GROUPES.test(texte);
};

// ---------- Gist ----------
const gh = async (chemin, options = {}) => {
  const res = await fetch(`https://api.github.com${chemin}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (!res.ok) echec(`GitHub : ${options.method || 'GET'} ${chemin.split('?')[0].replace(/[0-9a-f]{20,}/, '…')} → ${res.status}.`);
  return res.json();
};

if (!gistId) {
  for (let page = 1; page <= 5 && !gistId; page++) {
    const liste = await gh(`/gists?per_page=100&page=${page}`);
    const trouve = liste.find(g => g.files && g.files[FICHIER_DONNEES]);
    if (trouve) gistId = trouve.id;
    if (liste.length < 100) break;
  }
  if (!gistId) echec(`Aucun Gist contenant ${FICHIER_DONNEES} : connecter d'abord l'application à GitHub.`);
}

// Les cours passés, hors de la plage téléchargée, sont conservés pour l'historique
const gist = await gh(`/gists/${gistId}`);
let anciens = [];
let anciensMails = [];
let envoyes = [];
let ancienneSignature = '';
let anciensQcmsIA = [];
let ancienneSignatureHtml = '';
let idsCoursAvant = null;  // cours déjà connus (notifications des cours ajoutés)
let finPlageAvant = '';
const fichier = gist.files && gist.files[FICHIER_EDT];
if (fichier) {
  try {
    const contenu = JSON.parse(fichier.truncated ? await (await fetch(fichier.raw_url)).text() : fichier.content);
    const limite = ajouterJours(maintenant, -JOURS_CONSERVES).toISOString();
    anciens = (contenu.cours || []).filter(c => c.debut < debutPlage.toISOString() && c.debut >= limite);
    anciensMails = contenu.mails || [];
    envoyes = Array.isArray(contenu.envoyes) ? contenu.envoyes : [];
    ancienneSignature = typeof contenu.signature === 'string' ? contenu.signature : '';
    anciensQcmsIA = Array.isArray(contenu.qcmsIA) ? contenu.qcmsIA : [];
    ancienneSignatureHtml = typeof contenu.signatureHtml === 'string' ? contenu.signatureHtml : '';
    idsCoursAvant = new Set((contenu.cours || []).map(c => c.id));
    finPlageAvant = (contenu.plage && contenu.plage.fin) || '';
  } catch { anciens = []; }
}

// Données de l'application : mails lus et réponses à envoyer
let donnees = {};
const fichierDonnees = gist.files && gist.files[FICHIER_DONNEES];
if (fichierDonnees) {
  try { donnees = JSON.parse(fichierDonnees.truncated ? await (await fetch(fichierDonnees.raw_url)).text() : fichierDonnees.content) || {}; } catch { donnees = {}; }
}

// ---------- Mails (boîte de réception, corps complet) ----------
// Via l'API SOAP de Zimbra, en JSON. Le corps est ramené en texte et plafonné.
// Repli sur l'aperçu (REST) si le SOAP échoue. Expéditeur, objet, date, corps.
const MAILS_ACTIFS = !/^(non|0|false)$/i.test(env.MAILS || '');
const NB_MAILS = Math.min(60, Math.max(5, parseInt(env.MAILS_NB || '40', 10) || 40));
const CORPS_MAX = 8000;

// Entités HTML courantes (accents français compris)
const ENTITES = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', agrave: 'à', acirc: 'â', auml: 'ä', ccedil: 'ç',
  icirc: 'î', iuml: 'ï', ocirc: 'ô', ouml: 'ö', ugrave: 'ù', ucirc: 'û', uuml: 'ü', yuml: 'ÿ',
  Eacute: 'É', Egrave: 'È', Ecirc: 'Ê', Euml: 'Ë', Agrave: 'À', Acirc: 'Â', Ccedil: 'Ç',
  Icirc: 'Î', Iuml: 'Ï', Ocirc: 'Ô', Ugrave: 'Ù', Ucirc: 'Û', Uuml: 'Ü',
  oelig: 'œ', OElig: 'Œ', aelig: 'æ', AElig: 'Æ', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘',
  ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', euro: '€', deg: '°', copy: '©',
  reg: '®', trade: '™', middot: '·', bull: '•', times: '×', shy: '', zwnj: '', zwj: '',
};
const decoderEntites = (t) => String(t)
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&([a-z]+);/gi, (m, nom) => (ENTITES[nom] !== undefined ? ENTITES[nom] : (nom === 'amp' ? '&' : ' ')));

const stripHtml = (html) => decoderEntites(String(html || '')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<\/(p|div|tr|li|h[1-6]|br)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, ' '))
  .replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();

// Parcourt les parties MIME et en extrait le texte (préférence au text/plain)
const corpsDepuisParties = (parts, prof = 0) => {
  let plain = '', html = '';
  for (const mp of parts || []) {
    if (mp.mp) { const sous = corpsDepuisParties(mp.mp, prof + 1); plain += sous.plain; html += sous.html; }
    const ct = mp.ct || '';
    const contenu = (mp.content && mp.content[0] && mp.content[0]._content) || (typeof mp.content === 'string' ? mp.content : '');
    if (!contenu) continue;
    if (/text\/plain/i.test(ct)) plain += contenu + '\n';
    else if (/text\/html/i.test(ct)) html += contenu + '\n';
  }
  return { plain, html };
};

const soap = async (requete, authToken) => {
  const enveloppe = {
    Header: authToken ? { context: { _jsns: 'urn:zimbra', authToken } } : undefined,
    Body: requete,
  };
  const r = await fetch(`${SERVEUR}/service/soap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Etudes (GitHub Actions)' },
    body: JSON.stringify(enveloppe),
  });
  const j = await r.json();
  if (j.Body && j.Body.Fault) throw new Error(j.Body.Fault.Reason?.Text || 'SOAP Fault');
  return j.Body;
};

let mails = null;
let authToken = null;
if (MAILS_ACTIFS) {
  try {
    const auth = await soap({ AuthRequest: { _jsns: 'urn:zimbraAccount', account: { by: 'name', _content: compte }, password: { _content: MOT_DE_PASSE } } });
    authToken = auth.AuthResponse.authToken[0]._content;
    const rep = await soap({
      SearchRequest: { _jsns: 'urn:zimbraMail', types: 'message', fetch: 'all', html: 0, needExp: 0, limit: NB_MAILS, query: { _content: 'in:inbox' } },
    }, authToken);
    mails = (rep.SearchResponse.m || []).map(m => {
      const exp = (m.e || []).find(x => x.t === 'f') || {};
      const repA = (m.e || []).find(x => x.t === 'r') || {};
      const { plain, html } = corpsDepuisParties(m.mp);
      const corps = (plain.trim() ? plain : stripHtml(html)).replace(/\n{3,}/g, '\n\n').trim().slice(0, CORPS_MAX);
      return {
        id: String(m.id),
        de: exp.p || exp.d || exp.a || '',
        adresse: exp.a || '',
        sujet: m.su || '',
        date: new Date(Number(m.d) || Date.now()).toISOString(),
        extrait: String(m.fr || corps.slice(0, 200)).slice(0, 300),
        corps,
        nonLu: /u/.test(m.f || ''),
        pj: /a/.test(m.f || ''),
        repondu: /r/.test(m.f || ''),
        repondreA: repA.a || exp.a || '',
      };
    }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, NB_MAILS);
  } catch (eSoap) {
    // Repli : liste simple sans corps (aperçu uniquement)
    try {
      const r = await fetch(`${SERVEUR}/home/${encodeURIComponent(compte).replace(/%40/g, '@')}/inbox?fmt=json&limit=${NB_MAILS}`, {
        headers: { Authorization: `Basic ${Buffer.from(`${compte}:${MOT_DE_PASSE}`).toString('base64')}`, Accept: 'application/json', 'User-Agent': 'Etudes (GitHub Actions)' },
      });
      if (!r.ok) throw new Error(`REST ${r.status}`);
      const j = JSON.parse((await r.text()) || '{}');
      mails = (j.m || []).map(m => {
        const exp = (m.e || []).find(x => x.t === 'f') || {};
        return { id: String(m.id), de: exp.p || exp.d || exp.a || '', adresse: exp.a || '', sujet: m.su || '',
          date: new Date(Number(m.d) || Date.now()).toISOString(), extrait: String(m.fr || '').slice(0, 300), corps: '',
          nonLu: /u/.test(m.f || ''), pj: /a/.test(m.f || '') };
      }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, NB_MAILS);
      console.log(`::warning::Corps des mails indisponible (SOAP : ${eSoap.message}), aperçu seul.`);
    } catch (eRest) {
      console.log(`::warning::Mails non récupérés (SOAP : ${eSoap.message} ; REST : ${eRest.message}).`);
    }
  }
}


// ---------- Signature du webmail (celle des réponses, sinon celle par défaut) ----------
let signature = '';
let signatureHtml = '';
// Nettoyage minimal du HTML de la signature (aucun script ni gestionnaire d'évènement)
const htmlSur = (h) => String(h || '')
  .replace(/<(script|style|iframe|object|embed|form)[\s\S]*?<\/\1>/gi, '')
  .replace(/<(script|iframe|object|embed|form|meta|link)\b[^>]*>/gi, '')
  .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
  .trim();
// Texte d'une signature HTML : les liens gardent leur adresse (« LinkedIn (https://…) »)
const texteDeSignature = (h) => stripHtml(String(h || '').replace(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, dedans) => {
  const t = stripHtml(dedans);
  if (/^(mailto|tel):/i.test(href)) return t || href.replace(/^\w+:/, '');
  if (!t && /^https?:\/\/(www\.)?mysignature\.io\b/i.test(href)) return '';
  return t && t !== href ? `${t} (${href})` : href;
}));
if (authToken) {
  try {
    const attrsDe = (o) => {
      if (!o) return {};
      if (o._attrs) return o._attrs;
      return Object.fromEntries((o.a || []).map(a => [a.n || a.name, a._content]));
    };
    const [rid, rsig] = await Promise.all([
      soap({ GetIdentitiesRequest: { _jsns: 'urn:zimbraAccount' } }, authToken),
      soap({ GetSignaturesRequest: { _jsns: 'urn:zimbraAccount' } }, authToken),
    ]);
    const identites = (rid.GetIdentitiesResponse && rid.GetIdentitiesResponse.identity) || [];
    const attrs = attrsDe(identites.find(i => i.name === 'DEFAULT') || identites[0]);
    const liste = (rsig.GetSignaturesResponse && rsig.GetSignaturesResponse.signature) || [];
    const choisie = liste.find(x => x.id === attrs.zimbraPrefForwardReplySignatureId)
      || liste.find(x => x.id === attrs.zimbraPrefDefaultSignatureId)
      || liste[0];
    if (choisie) {
      const contenus = Array.isArray(choisie.content) ? choisie.content : (choisie.content ? [choisie.content] : []);
      const txt = contenus.find(x => /text\/plain/i.test(x.type || ''));
      const html = contenus.find(x => /text\/html/i.test(x.type || ''));
      signatureHtml = html && html._content ? htmlSur(html._content) : '';
      signature = (signatureHtml ? texteDeSignature(signatureHtml) : (txt && txt._content) || '').replace(/\r\n?/g, '\n')
        .split('\n').map(l => l.trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }
  } catch (e) {
    console.log(`::warning::Signature non récupérée (${e.message}).`);
  }
}

// Mention ajoutée à la signature, après la ligne de formation (« … BUT1 GEA · Groupe C »).
// Variable SIGNATURE_MENTION du workflow pour la changer ; vide pour ne rien ajouter.
const MENTION_SIGNATURE = (env.SIGNATURE_MENTION ?? 'Groupe C').trim();
const sansBlancs = (t) => String(t || '').replace(/\s+/g, '').toLowerCase();
const echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ajouterMention = (texte, html, mention) => {
  if (!mention || !texte || sansBlancs(texte).includes(sansBlancs(mention))) return { texte, html };
  const lignes = texte.split('\n');
  let i = lignes.findIndex((l, k) => k > 0 && /\b(BUT|BTS|DUT|Licence|Master|GEA)\b/i.test(l));
  if (i < 0) i = lignes.length > 1 ? 1 : 0;
  const cible = lignes[i].trim();
  lignes[i] = `${lignes[i].replace(/\s+$/, '')} · ${mention}`;
  let nouveauHtml = html;
  if (html) {
    // Morceaux pairs : texte ; impairs : balises. On repère le morceau où s'achève la ligne visée.
    const morceaux = String(html).split(/(<[^>]*>)/);
    const but = sansBlancs(cible);
    let place = -1;
    for (let a = 0; but && a < morceaux.length && place < 0; a += 2) {
      if (!sansBlancs(decoderEntites(morceaux[a]))) continue;
      let acc = '';
      for (let b = a; b < morceaux.length; b += 2) {
        acc += sansBlancs(decoderEntites(morceaux[b]));
        if (acc.includes(but)) { place = b; break; }
        if (!but.startsWith(acc) && !acc.startsWith(but)) break;
      }
    }
    if (place >= 0) {
      morceaux[place] = `${morceaux[place].replace(/\s+$/, '')} · ${echapperHtml(mention)}`;
      nouveauHtml = morceaux.join('');
    } else {
      nouveauHtml = `${html}<div>${echapperHtml(mention)}</div>`;
    }
  }
  return { texte: lignes.join('\n'), html: nouveauHtml };
};
if (signature || signatureHtml) {
  const r = ajouterMention(signature, signatureHtml, MENTION_SIGNATURE);
  signature = r.texte;
  signatureHtml = r.html;
}

// ---------- Actions demandées depuis l'application ----------
// Réponses de la boîte d'envoi (3 essais au plus), puis mails lus marqués comme lus sur le webmail.
if (authToken) {
  const boite = Array.isArray(donnees.boiteEnvoi) ? donnees.boiteEnvoi : [];
  let nbEnvois = 0;
  for (const r of boite) {
    const deja = envoyes.find(x => x.id === r.id);
    if (deja && (deja.ok || (deja.tentatives || 0) >= 3)) continue;
    if (!r || !r.id || !r.a || !String(r.corps || '').trim()) continue;
    const texteFinal = r.citation !== undefined
      ? `${String(r.corps).trim()}${signature ? `\n\n${signature}` : ''}${String(r.citation || '')}`
      : String(r.corps);
    let mp = [{ ct: 'text/plain', content: { _content: texteFinal } }];
    if (r.citation !== undefined && signatureHtml) {
      const echapper = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const enHtml = (t) => echapper(t).replace(/\n/g, '<br>');
      const lignes = String(r.citation || '').trim().split('\n');
      const entete = lignes.filter(l => !/^>/.test(l)).join('\n').trim();
      const cite = lignes.filter(l => /^>/.test(l)).map(l => l.replace(/^> ?/, '')).join('\n');
      const html = `<div style="font-family: arial, helvetica, sans-serif; font-size: 12pt; color: #000000">`
        + `<div>${enHtml(String(r.corps).trim())}</div><br>`
        + `<div>${signatureHtml}</div>`
        + (entete || cite ? `<br><hr><div>${enHtml(entete)}</div><blockquote style="border-left: 2px solid #1010FF; margin-left: 5px; padding-left: 5px; color: #000;">${enHtml(cite)}</blockquote>` : '')
        + `</div>`;
      mp = [{ ct: 'multipart/alternative', mp: [{ ct: 'text/plain', content: { _content: texteFinal } }, { ct: 'text/html', content: { _content: html } }] }];
    }
    const m = { e: [{ t: 't', a: String(r.a) }], su: { _content: String(r.objet || '') }, mp };
    if (r.mailId) { m.origid = String(r.mailId); m.rt = 'r'; }
    try {
      await soap({ SendMsgRequest: { _jsns: 'urn:zimbraMail', m } }, authToken);
      envoyes = [...envoyes.filter(x => x.id !== r.id), { id: r.id, mailId: r.mailId || null, ok: true, le: new Date().toISOString() }];
      nbEnvois++;
      if (mails) mails.forEach(x => { if (x.id === String(r.mailId)) x.repondu = true; });
    } catch (e) {
      envoyes = [...envoyes.filter(x => x.id !== r.id), { id: r.id, mailId: r.mailId || null, ok: false, erreur: e.message, tentatives: ((deja && deja.tentatives) || 0) + 1, le: new Date().toISOString() }];
      console.log(`::warning::Réponse non envoyée (${e.message}).`);
    }
  }
  const enBoite = new Set(boite.map(x => x && x.id));
  envoyes = envoyes.filter((x, i) => enBoite.has(x.id) || i >= envoyes.length - 50);
  if (nbEnvois) console.log(`${nbEnvois} réponse(s) envoyée(s).`);

  const lus = new Set((Array.isArray(donnees.mailsLus) ? donnees.mailsLus : []).map(String));
  const aMarquer = (mails || []).filter(x => x.nonLu && lus.has(x.id)).map(x => x.id);
  if (aMarquer.length) {
    try {
      await soap({ MsgActionRequest: { _jsns: 'urn:zimbraMail', action: { op: 'read', id: aMarquer.join(',') } } }, authToken);
      mails.forEach(x => { if (lus.has(x.id)) x.nonLu = false; });
      console.log(`${aMarquer.length} mail(s) marqué(s) comme lu(s).`);
    } catch (e) {
      console.log(`::warning::Mails non marqués comme lus (${e.message}).`);
    }
  }
}

// ---------- QCM générés par IA (Gemini, clé gratuite de Google AI Studio) ----------
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const CONSIGNE_QCM = `Tu prépares des QCM de révision pour un étudiant en gestion (comptabilité, contrôle de gestion, droit, économie, management).
À partir UNIQUEMENT de la fiche fournie, rédige des questions à choix multiples en français.
Règles :
- chaque question porte sur une notion importante de la fiche, sans détail anecdotique ;
- 4 propositions par question, une seule bonne réponse en général (plusieurs seulement si c'est indiscutable) ;
- les mauvaises réponses sont crédibles : confusions entre notions proches, erreurs fréquentes, chiffres voisins ;
- jamais « toutes les réponses » ni « aucune de ces réponses » ;
- varie les questions : définition, distinction entre notions, application à un cas, calcul si la fiche contient des formules ;
- explication de 1 à 2 phrases qui justifie la bonne réponse avec la fiche ;
- thème court (2 à 4 mots).
Réponds uniquement avec un objet JSON de la forme :
{"titre": "…", "questions": [{"enonce": "…", "propositions": ["…", "…", "…", "…"], "reponses": [0], "explication": "…", "theme": "…"}]}
Les indices de « reponses » commencent à 0.`;

const CONSIGNE_CARTES = `Tu prépares des flashcards de révision pour un étudiant en gestion (comptabilité, contrôle de gestion, droit, économie, management).
À partir UNIQUEMENT de la fiche fournie, rédige des cartes recto / verso en français.
Règles :
- recto : une question courte, un terme ou une notion à expliquer ;
- verso : une réponse exacte et concise (1 à 3 phrases, ou une formule), conforme à la fiche ;
- une seule idée par carte, sans doublon ;
- couvre les définitions, les distinctions entre notions proches, les formules, les chiffres et les étapes clés.
Réponds uniquement avec un objet JSON de la forme :
{"titre": "…", "cartes": [{"recto": "…", "verso": "…"}]}`;

// Modèles « Flash » disponibles pour la clé, du plus récent au plus ancien
const modelesGemini = async () => {
  if (process.env.MODELE_QCM) return process.env.MODELE_QCM.split(',').map(x => x.trim()).filter(Boolean);
  let noms = [];
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': GEMINI_KEY } });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error?.message || `HTTP ${r.status}`);
    noms = (j.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''));
  } catch (e) {
    console.log(`::warning::Liste des modèles Gemini indisponible (${e.message}).`);
  }
  const version = (n) => (n.match(/gemini-([\d.]+)/) || [, '0'])[1].split('.').map(Number);
  const plusRecent = (a, b) => { const x = version(a); const y = version(b); for (let i = 0; i < 3; i++) { if ((y[i] || 0) !== (x[i] || 0)) return (y[i] || 0) - (x[i] || 0); } return 0; };
  const flash = noms.filter(n => /^gemini-[\d.]+-flash$/.test(n)).sort(plusRecent);
  const lite = noms.filter(n => /^gemini-[\d.]+-flash-lite$/.test(n)).sort(plusRecent);
  const alias = ['gemini-flash-latest', 'gemini-flash-lite-latest'].filter(n => !noms.length || noms.includes(n));
  return [...flash.slice(0, 2), ...alias, ...lite.slice(0, 1)].filter((n, i, t) => t.indexOf(n) === i);
};

const genererQcm = async (d, modeles) => {
  const cartes = d.type === 'cartes';
  let derniere = null;
  for (const modele of modeles) {
    try {
      const consigne = `${cartes ? `Nombre de cartes : ${Math.max(5, Math.min(30, Number(d.nb) || 15))}` : `Nombre de questions : ${Math.max(3, Math.min(15, Number(d.nb) || 10))}`}\nTitre : ${d.titre || ''}\nMatière : ${d.matiere || ''}\n\nFiche :\n${String(d.contenu || '').slice(0, 20000)}`;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: cartes ? CONSIGNE_CARTES : CONSIGNE_QCM }] },
          contents: [{ role: 'user', parts: [{ text: consigne }] }],
          generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
        }),
      });
      const brut = await r.text();
      if (!r.ok) {
        let msg = brut.slice(0, 160);
        try { msg = JSON.parse(brut).error?.message || msg; } catch { /* texte brut */ }
        throw new Error(`${modele} : ${msg}`);
      }
      const rep = JSON.parse(brut);
      const texte = (rep.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      const bloc = texte.match(/\{[\s\S]*\}/);
      const obj = JSON.parse(bloc ? bloc[0] : texte);
      if (cartes) {
        const liste = (Array.isArray(obj.cartes) ? obj.cartes : [])
          .map(c => ({ recto: String(c.recto || '').trim(), verso: String(c.verso || '').trim() }))
          .filter(c => c.recto && c.verso).slice(0, 40);
        if (!liste.length) throw new Error(`${modele} : aucune carte exploitable`);
        return { titre: String(obj.titre || '').trim() || d.titre || 'Flashcards', cartes: liste, modele };
      }
      const questions = (Array.isArray(obj.questions) ? obj.questions : [])
        .filter(q => q && q.enonce && Array.isArray(q.propositions) && q.propositions.length >= 2)
        .slice(0, 20);
      if (!questions.length) throw new Error(`${modele} : aucune question exploitable`);
      return { titre: String(obj.titre || '').trim() || `QCM · ${d.titre || 'fiche'}`, questions, modele };
    } catch (e) {
      derniere = e;
      console.log(`::warning::QCM « ${d.titre} » (${e.message}).`);
    }
  }
  throw derniere || new Error('aucun modèle Gemini disponible');
};

let qcmsIA = anciensQcmsIA;
{
  const demandes = Array.isArray(donnees.demandesQcm) ? donnees.demandesQcm : [];
  const aTraiter = demandes.filter(d => d && d.id && !qcmsIA.some(x => x.id === d.id)).slice(0, 3);
  const modeles = aTraiter.length && GEMINI_KEY ? await modelesGemini() : [];
  for (const d of aTraiter) {
    if (!GEMINI_KEY) {
      qcmsIA = [...qcmsIA, { id: d.id, ok: false, le: new Date().toISOString(), erreur: 'clé Gemini absente des secrets du dépôt (GEMINI_API_KEY)' }];
      continue;
    }
    try {
      const res = await genererQcm(d, modeles);
      if (d.type === 'cartes') {
        qcmsIA = [...qcmsIA, { id: d.id, ok: true, le: new Date().toISOString(), cartes: res }];
        console.log(`Flashcards générées : « ${d.titre} » (${res.cartes.length} cartes, ${res.modele}).`);
      } else {
        qcmsIA = [...qcmsIA, { id: d.id, ok: true, le: new Date().toISOString(), qcm: res }];
        console.log(`QCM généré : « ${d.titre} » (${res.questions.length} questions, ${res.modele}).`);
      }
    } catch (e) {
      qcmsIA = [...qcmsIA, { id: d.id, ok: false, le: new Date().toISOString(), erreur: e.message }];
    }
  }
  const enCours = new Set(demandes.map(d => d && d.id));
  qcmsIA = qcmsIA.filter((x, i) => enCours.has(x.id) || i >= qcmsIA.length - 5);
}

// ---------- Notifications (Web Push) : nouveaux mails et cours ajoutés ----------
// Les clés VAPID sont créées une fois et rangées dans le Gist privé (push.json) ;
// les abonnements des appareils viennent des données de l'application (notifs.abonnements).
const FICHIER_PUSH = 'push.json';
let push = null;
let pushModifie = false;
let nbNotifs = 0;
let webpush = null;
try { webpush = (await import('web-push')).default; } catch { webpush = null; }
const fichierPush = gist.files && gist.files[FICHIER_PUSH];
if (fichierPush) {
  try { push = JSON.parse(fichierPush.truncated ? await (await fetch(fichierPush.raw_url)).text() : fichierPush.content); } catch { push = null; }
}
if (webpush && !(push && push.publicKey && push.privateKey)) {
  const cles = webpush.generateVAPIDKeys();
  push = { publicKey: cles.publicKey, privateKey: cles.privateKey, morts: [] };
  pushModifie = true;
}
if (webpush && push) {
  const prefs = donnees.notifs || {};
  const morts = new Set(Array.isArray(push.morts) ? push.morts : []);
  const abonnements = (Array.isArray(prefs.abonnements) ? prefs.abonnements : [])
    .filter(a => a && a.endpoint && a.keys && a.keys.p256dh && a.keys.auth && !morts.has(a.endpoint));
  const messages = [];
  const court = (t, n) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

  // Mails : nouveaux et non lus, hors mails masqués dans l'application
  if (prefs.mails !== false && mails && anciensMails.length) {
    const vus = new Set(anciensMails.map(m => m.id));
    const perso = groupesPerso(donnees.gea);
    const regles = Array.isArray(donnees.mailsMasques) ? donnees.mailsMasques : [];
    const nouveaux = mails.filter(m => !vus.has(m.id) && m.nonLu && !mailMasque(m, regles, perso));
    if (nouveaux.length === 1) {
      const m = nouveaux[0];
      messages.push({ titre: court(String(m.de || 'Nouveau mail').replace(/\s*<[^>]*>/g, ''), 60), corps: court(nettoyerSujet(m.sujet) || m.extrait, 140), vue: 'mails' });
    } else if (nouveaux.length > 1) {
      messages.push({ titre: `${nouveaux.length} nouveaux mails`, corps: court(nouveaux.slice(0, 3).map(m => nettoyerSujet(m.sujet)).join(' · '), 160), vue: 'mails' });
    }
  }

  // Cours : apparus dans la période déjà suivie (et pas au bout de la plage qui avance), à venir, non masqués
  if (prefs.cours !== false && idsCoursAvant && finPlageAvant) {
    const maintenantISO = maintenant.toISOString();
    const modifs = donnees.edtModifs || {};
    const masque = (c) => !!((modifs[`id:${c.id}`] || {}).masque || (modifs[`t:${normTexte(c.titre)}`] || {}).masque);
    const nouveaux = cours.filter(c => !idsCoursAvant.has(c.id) && c.debut >= maintenantISO && c.debut < finPlageAvant && !masque(c));
    const quand = (iso) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
    const nom = (c) => court(titreCours(c.titre), 60);
    if (nouveaux.length === 1) {
      messages.push({ titre: 'Nouveau cours', corps: `${nom(nouveaux[0])} · ${quand(nouveaux[0].debut)}`, vue: 'edt' });
    } else if (nouveaux.length > 1) {
      messages.push({ titre: `${nouveaux.length} nouveaux cours`, corps: court(nouveaux.slice(0, 3).map(c => `${nom(c)} (${quand(c.debut)})`).join(' · '), 180), vue: 'edt' });
    }
  }

  if (messages.length && abonnements.length) {
    webpush.setVapidDetails(`https://github.com/${env.GITHUB_REPOSITORY || 'lulabs23/study'}`, push.publicKey, push.privateKey);
    for (const message of messages) {
      for (const a of abonnements) {
        if (morts.has(a.endpoint)) continue;
        try {
          await webpush.sendNotification({ endpoint: a.endpoint, keys: a.keys }, JSON.stringify(message), { TTL: 6 * 3600 });
          nbNotifs++;
        } catch (e) {
          if (e && (e.statusCode === 404 || e.statusCode === 410)) { morts.add(a.endpoint); pushModifie = true; }
          else console.log(`::warning::Notification non envoyée (${(e && e.statusCode) || (e && e.message) || 'erreur'}).`);
        }
      }
    }
  }
  if (pushModifie) push = { ...push, morts: [...morts].slice(-50) };
}

const tous = [...anciens, ...cours].sort((x, y) => x.debut.localeCompare(y.debut));
const edt = {
  version: 1,
  source: 'unicaen',
  majLe: maintenant.toISOString(),
  plage: { debut: debutPlage.toISOString(), fin: finPlage.toISOString() },
  cours: tous,
  mails: mails || anciensMails,
  envoyes,
  signature: authToken ? signature : ancienneSignature,
  signatureHtml: authToken ? signatureHtml : ancienneSignatureHtml,
  qcmsIA,
  ...(push && push.publicKey ? { push: { cle: push.publicKey } } : {}),
};

await gh(`/gists/${gistId}`, {
  method: 'PATCH',
  body: JSON.stringify({ files: {
    [FICHIER_EDT]: { content: JSON.stringify(edt) },
    ...(pushModifie && push ? { [FICHIER_PUSH]: { content: JSON.stringify(push) } } : {}),
  } }),
});

console.log(`${cours.length} cours récupérés (${formatZimbra(debutPlage)} → ${formatZimbra(finPlage)}), ${anciens.length} conservés${mails ? `, ${mails.length} mails` : ''}${nbNotifs ? `, ${nbNotifs} notification(s)` : ''}.`);
