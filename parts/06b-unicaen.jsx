
// ============================================================
// LIENS UNICAEN
// ============================================================

const MOODLE_URL = 'https://ecampus-vert.unicaen.fr/my/';
const WEBMAIL_URL = 'https://webmail.unicaen.fr/';
const GEA_URL = 'https://www.iutcaen.unicaen.fr/gea/';

const LienBouton = ({ href, children, variant = 'secondary', className = '' }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={`f-btn ${variant === 'primary' ? 'f-btn-p' : variant === 'ghost' ? 'f-btn-g' : ''} ${className}`}>{children}</a>
);

// ============================================================
// MAILS — boîte de réception du webmail (récupérée par GitHub Actions)
// ============================================================

const dateMail = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  if (sameDay(d, new Date())) return heure(d);
  if (sameDay(d, addDays(new Date(), -1))) return 'hier';
  return dateCourte(d);
};


// Adresses web et mails cliquables dans le texte brut
const RE_LIEN = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'»]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;
const avecLiens = (texte) => {
  const t = String(texte || '');
  const out = [];
  let i = 0;
  for (const m of t.matchAll(RE_LIEN)) {
    if (m.index > i) out.push(t.slice(i, m.index));
    const v = m[0];
    const href = v.includes('@') && !/^https?:/.test(v) ? `mailto:${v}` : v;
    out.push(<a key={m.index} href={href} target="_blank" rel="noopener noreferrer">{v}</a>);
    i = m.index + v.length;
  }
  if (i < t.length) out.push(t.slice(i));
  return out;
};

// Signature HTML du webmail affichée telle quelle, sans script ni gestionnaire d'évènement
const BALISES_SIG = new Set(['DIV', 'P', 'BR', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'A', 'IMG', 'TABLE', 'TBODY', 'THEAD', 'TR', 'TD', 'TH', 'FONT', 'HR', 'UL', 'OL', 'LI', 'SMALL', 'SUB', 'SUP', 'CENTER']);
const ATTRS_SIG = new Set(['href', 'src', 'alt', 'title', 'width', 'height', 'style', 'color', 'size', 'face', 'align', 'valign', 'colspan', 'rowspan', 'border', 'cellpadding', 'cellspacing']);
const signatureSure = (html) => {
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    const racine = doc.body.firstChild;
    const nettoyer = (el) => {
      [...el.children].forEach(c => {
        if (!BALISES_SIG.has(c.tagName)) { c.remove(); return; }
        [...c.attributes].forEach(a => {
          const n = a.name.toLowerCase();
          if (!ATTRS_SIG.has(n) || ((n === 'href' || n === 'src') && /^\s*javascript:/i.test(a.value))) c.removeAttribute(a.name);
        });
        if (c.tagName === 'A') { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener noreferrer'); }
        nettoyer(c);
      });
    };
    nettoyer(racine);
    return racine.innerHTML;
  } catch { return ''; }
};

// ---------- Lisibilité : objets, expéditeurs, corps, groupes ----------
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

const nettoyerNom = (de, adresse = '', sujet = '') => {
  let t = String(de || '').replace(/\[([^\]]*)\]\(mailto:[^)]*\)/g, '$1').replace(/<[^>]*>/g, '');
  t = t.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/["“”]/g, '').replace(/\s{2,}/g, ' ').trim();
  if (!t || /^(ne-?pas-?repondre|no-?reply|noreply|donotreply|ne-pas-répondre)$/i.test(t)) {
    if (/ecampus/i.test(`${de} ${sujet}`)) return 'eCampus';
    return /unicaen/i.test(adresse) || !adresse ? 'Unicaen' : adresse;
  }
  if (t === t.toLowerCase() && /\s/.test(t)) t = t.replace(/(^|[\s-])(\p{L})/gu, (m, x, y) => x + y.toUpperCase());
  return t;
};

// Corps : message principal, puis messages cités (en-têtes De / À / Envoyé / Objet réduits au nom et à la date)
const CLES_TETE = 'De|From|À|A|Pour|To|Cc|Cci|Copie à|Copie|Destinataires?|Envoyé|Sent|Date|Objet|Sujet|Subject|Répondre à|Reply-To';
const RE_CLE_TETE = new RegExp(`^\\s*>?\\s*(${CLES_TETE})\\s*:\\s*(.*)$`, 'i');
const nettoyerTexte = (lignes) => lignes.join('\n')
  .replace(/\n-{20,}\n+Ceci est une copie[\s\S]*$/i, '')
  .replace(/\n+Links:\n-{3,}\n[\s\S]*$/i, '')
  .replace(/\n[^\n]*\b(Vous recevez ce (?:message|mail|courriel)|Pour (?:vous désinscrire|ne plus recevoir)|Modifier vos préférences de notification)[\s\S]*$/i, '')
  .replace(/ ?\[\d{1,2}\]/g, '')
  .split('\n').map(l => l.replace(/^\s*>\s?/, '').replace(/\s+$/, '')).join('\n')
  .replace(/\n{3,}/g, '\n\n').trim();
const decouperCorps = (corps) => {
  const lignes = String(corps || '').replace(/\r\n?/g, '\n').split('\n');
  const cle = (l) => { const m = String(l || '').match(RE_CLE_TETE); return m ? m[1].toLowerCase() : null; };
  const debutBloc = (i) => {
    const l = lignes[i];
    if (/^\s*-{3,}\s*(message original|mail original|original message|message d.origine|forwarded message|message transf[ée]r[ée])\s*-{3,}\s*$/i.test(l)) return true;
    if (/^\s*>?\s*(Le|On)\s.{4,160}\s(a écrit|wrote)\s*:\s*$/i.test(l)) return true;
    if (/^(de|from)$/.test(cle(l) || '')) {
      for (let k = i + 1; k <= i + 4 && k < lignes.length; k++) if (/^(à|a|pour|to|cc|copie|copie à|destinataires?|envoyé|sent|date|objet|sujet|subject)$/.test(cle(lignes[k]) || '')) return true;
    }
    return false;
  };
  const parties = [];
  let cur = { tete: null, lignes: [] };
  let i = 0;
  while (i < lignes.length) {
    if (!debutBloc(i)) { cur.lignes.push(lignes[i]); i++; continue; }
    parties.push(cur);
    const tete = {};
    if (/^\s*-{3,}/.test(lignes[i])) { i++; while (i < lignes.length && !lignes[i].trim()) i++; }
    const ecrit = (lignes[i] || '').match(/^\s*>?\s*(?:Le|On)\s+(.+?)(?:,\s*(.+?))?\s+(?:a écrit|wrote)\s*:\s*$/i);
    if (ecrit) { tete.date = ecrit[1]; tete.de = ecrit[2] || ''; i++; }
    else {
      let derniere = null;
      while (i < lignes.length) {
        const m = lignes[i].match(RE_CLE_TETE);
        if (m) {
          derniere = m[1].toLowerCase();
          if (/^(de|from)$/.test(derniere)) tete.de = m[2];
          else if (/^(envoyé|sent|date)$/.test(derniere)) tete.date = m[2];
          else if (/^(objet|sujet|subject)$/.test(derniere)) tete.objet = m[2];
          i++; continue;
        }
        if (derniere && /^(à|a|pour|to|cc|cci|copie|copie à|destinataires?)$/.test(derniere) && /@|^\s*[";,<]/.test(lignes[i])) { i++; continue; }
        break;
      }
    }
    cur = { tete, lignes: [] };
  }
  parties.push(cur);
  const [premier, ...anciens] = parties;
  return {
    principal: nettoyerTexte(premier.lignes),
    anciens: anciens.map(p => ({
      de: nettoyerNom((p.tete.de || '').replace(/<[^>]*>|\[[^\]]*\]\(mailto:[^)]*\)/g, '').trim() || (p.tete.de || '')),
      date: String(p.tete.date || '').replace(/(\d{1,2}:\d{2}):\d{2}/, '$1').replace(/\s+(CET|CEST|GMT|UTC)([+-]\d+)?\s*$/i, '').trim(),
      texte: nettoyerTexte(p.lignes),
    })).filter(p => p.texte),
  };
};

// Signatures : séparateur « -- », nom de l'expéditeur seul sur une ligne, ou bloc final de coordonnées
const FORMULES_FIN = new RegExp(`^(?:${[
  '(?:bien |très |tres )?cordialement',
  '(?:bien |très )?sincèrement', 'respectueusement', 'amicalement', 'bien à vous', 'salutations(?: distinguées)?',
  '(?:restant|je reste|nous restons) à (?:(?:votre|ta|vos) )?(?:entière )?disposition.{0,70}',
  '(?:sent from|envoyé (?:de|depuis|avec)|get outlook) .{0,110}',
  'bonne (?:journée|soirée|fin de journée|semaine|fin de semaine|continuation|week-end)(?: à (?:tous|toutes|vous))?',
  'belle (?:journée|soirée)', '[aà] bientôt', '[aà] très (?:vite|bientôt)', 'merci(?: d.avance| par avance| beaucoup)?',
].join('|')})[\\s,.!]*$`, 'i');
const RE_LIGNE_SIG = /@|https?:\/\/|www\.|\+33|(?:\d{2}[ .]){4}\d{2}|^\d{5}\s|^[–—-]$|(?:^|[^a-zà-ÿ])(?:t[ée]l|portable|mobile|fax|bureau|poste|d[ée]partement|iut|universit[ée]|unicaen|ma[îi]tre de conf[ée]rences|professeur|enseignante?|responsable|directeur|directrice|direction|secr[ée]tariat|scolarit[ée]|service|p[ôo]le|campus|b[âa]timent|parcours|rue|avenue|boulevard|cedex)(?=$|[^a-zà-ÿ])/i;
const motsNom = (t) => norm(t).replace(/[^a-z\s-]/g, ' ').replace(/\s+/g, ' ').trim();
const retirerSignature = (texte, nom) => {
  const brut = String(texte || '').trim();
  let lignes = brut.split('\n');
  const sep = lignes.findIndex(l => /^--\s?$/.test(l));
  if (sep > 0) lignes = lignes.slice(0, sep);
  else {
    let coupe = -1;
    const mots = motsNom(nom).split(' ').filter(m => m.length > 1);
    if (mots.length >= 2) {
      for (let i = lignes.length - 1; i >= Math.max(1, lignes.length - 15); i--) {
        const l = motsNom(lignes[i]).replace(/^(mme|m|mr|madame|monsieur|dr|pr)\s+/, '');
        const ms = l.split(' ');
        if (l && ms.length <= mots.length + 1 && mots.every(m => ms.includes(m))) { coupe = i; break; }
      }
    }
    if (coupe < 0) {
      let i = lignes.length - 1, sig = 0, debut = lignes.length;
      while (i >= 1 && lignes.length - i <= 12) {
        const l = lignes[i].trim();
        if (!l) { i--; continue; }
        if (l.length <= 90 && RE_LIGNE_SIG.test(l)) { sig++; debut = i; i--; continue; }
        if (l.length <= 40 && /^[\p{Lu}][\p{L}'’.-]+(?:\s+[\p{Lu}][\p{L}'’.-]+){1,3}$/u.test(l)) { debut = i; i--; continue; }
        break;
      }
      if (sig >= 2) coupe = debut;
    }
    if (coupe > 0) lignes = lignes.slice(0, coupe);
  }
  // Formules de fin, et nom seul sur la dernière ligne (« Hugo Leredde »)
  const RE_NOM_SEUL = /^[\p{Lu}][\p{L}'’-]+(?:\s+[\p{Lu}][\p{L}'’-]+){1,2}$/u;
  while (lignes.length > 1) {
    const l = lignes[lignes.length - 1].trim();
    if (!l || (l.length <= 130 && FORMULES_FIN.test(l))) { lignes.pop(); continue; }
    if (l.length <= 32 && RE_NOM_SEUL.test(l) && (lignes.length < 2 || !lignes[lignes.length - 2].trim() || FORMULES_FIN.test(lignes[lignes.length - 2].trim()))) { lignes.pop(); continue; }
    break;
  }
  return lignes.join('\n').trim() || brut;
};

// Groupes de l'étudiant, d'après son emploi du temps GEA (TD C, TP C2…)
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

// Groupes de TD / TP cités dans un texte (« TD D », « groupes A et E », « [GRP:TDC] », « TP C2 »)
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
const cleTypeMail = (m) => norm(nettoyerSujet(m.sujet)).replace(/\d+/g, '#').trim();

// Lecture d'un mail : textes propres et raison éventuelle de le masquer
const lireMail = (m, regles, perso) => {
  const sujet = nettoyerSujet(m.sujet);
  const de = nettoyerNom(m.de, m.adresse, m.sujet);
  const corps = decouperCorps(m.corps || m.extrait || '');
  const principal = corps.principal ? retirerSignature(corps.principal, de) : '';
  const anciens = corps.anciens.map(a => ({ ...a, texte: retirerSignature(a.texte, a.de) }));
  const extrait = (principal || m.extrait || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  let masque = null, groupes = [];
  if (MAILS_MASQUES_AUTO.some(r => r.test(m.sujet || ''))) masque = 'auto';
  else if ((regles || []).includes(cleTypeMail(m))) masque = 'regle';
  else {
    const texte = `${m.sujet || ''}\n${principal.slice(0, 700)}`;
    const exclus = [...texte.matchAll(RE_SAUF_GROUPES)].flatMap(x => groupesCites(`groupes ${x[1]}`));
    groupes = groupesCites(texte.replace(RE_SAUF_GROUPES, ' '));
    const mien = groupes.includes(perso.td) || groupes.includes(perso.tp);
    if (exclus.includes(perso.td) || exclus.includes(perso.tp)) masque = 'groupe';
    else if (groupes.length && !mien && !RE_TOUS_GROUPES.test(texte)) masque = 'groupe';
  }
  return { sujet, de, principal, anciens, extrait, masque, groupes };
};

const citer = (mail) => {
  const d = new Date(mail.date);
  const quand = isNaN(d) ? '' : d.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
  const texte = String(mail.corps || mail.extrait || '').slice(0, 4000);
  return `\n\nLe ${quand}, ${mail.de || mail.adresse} a écrit :\n${texte.split('\n').map(l => `> ${l}`).join('\n')}`;
};

const MailsView = ({ mails: brut, data, commit, majLe, onRefresh, refreshing, envoyes, signature, signatureHtml, onRepondre, onAnnulerEnvoi }) => {
  const sigHtml = useMemo(() => (signatureHtml ? signatureSure(signatureHtml) : ''), [signatureHtml]);
  const mails = brut || [];
  const [ouvert, setOuvert] = useState(null);
  const [q, setQ] = useState('');
  const [filtre, setFiltre] = useState('tous');
  const [voirMasques, setVoirMasques] = useState(false);
  const [fil, setFil] = useState(false);
  const [rep, setRep] = useState(null);
  const lus = useMemo(() => new Set(data.mailsLus || []), [data.mailsLus]);
  const perso = useMemo(() => groupesPerso(data.gea), [data.gea]);
  const lectures = useMemo(() => new Map(mails.map(m => [m.id, lireMail(m, data.mailsMasques, perso)])), [mails, data.mailsMasques, perso]);
  const lec = (m) => lectures.get(m.id) || lireMail(m, data.mailsMasques, perso);
  const estNonLu = (m) => m.nonLu && !lus.has(m.id);
  const visibles = mails.filter(m => !lec(m).masque);
  const masques = mails.filter(m => lec(m).masque);
  const nbNonLus = visibles.filter(estNonLu).length;
  const attente = data.boiteEnvoi || [];
  const resultats = envoyes || [];
  const n = norm(q);
  const liste = (voirMasques ? masques : visibles)
    .filter(m => filtre === 'tous' || estNonLu(m))
    .filter(m => { if (!n) return true; const l = lec(m); return norm(`${l.de} ${m.adresse} ${l.sujet} ${l.principal}`).includes(n); });
  const mail = ouvert ? mails.find(m => m.id === ouvert) : null;
  const lu = mail ? lec(mail) : null;
  const masquerType = (m, v) => {
    const cle = cleTypeMail(m);
    commit(d => ({ ...d, mailsMasques: v ? Array.from(new Set([...(d.mailsMasques || []), cle])) : (d.mailsMasques || []).filter(x => x !== cle) }));
  };
  const raison = (l) => (l.masque === 'groupe' ? `Groupe ${l.groupes.join(', ')}` : 'Masqué');

  const marquerLus = (ids) => commit(d => {
    const serveur = new Set(mails.filter(m => m.nonLu).map(m => m.id));
    return { ...d, mailsLus: Array.from(new Set([...(d.mailsLus || []).filter(id => serveur.has(id)), ...ids])) };
  });
  const ouvrir = (m) => { setOuvert(m.id); setRep(null); setFil(false); if (estNonLu(m)) marquerLus([m.id]); };
  const repondre = () => setRep({ objet: /^re\s*:/i.test(mail.sujet || '') ? mail.sujet : `Re: ${mail.sujet || ''}`.trim(), corps: '' });
  const envoyer = () => {
    if (!rep.corps.trim()) return;
    onRepondre({ id: uid('rep'), mailId: mail.id, a: mail.repondreA || mail.adresse, objet: rep.objet.trim(), corps: rep.corps.trim(), citation: citer(mail), creeLe: new Date().toISOString() });
    setRep(null);
  };
  const etatRep = (m) => {
    const enAttente = attente.filter(x => x.mailId === m.id && !resultats.some(r => r.id === x.id && r.ok));
    if (enAttente.some(x => resultats.some(r => r.id === x.id && !r.ok))) return 'echec';
    if (enAttente.length) return 'attente';
    if (m.repondu || resultats.some(r => r.mailId === m.id && r.ok)) return 'ok';
    return null;
  };
  const suivi = mail ? [
    ...attente.filter(x => x.mailId === mail.id).map(x => ({ ...x, res: resultats.find(r => r.id === x.id) })),
    ...resultats.filter(r => r.mailId === mail.id && r.ok && !attente.some(x => x.id === r.id)).map(r => ({ id: r.id, res: r })),
  ] : [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Mails" meta={nbNonLus ? `${nbNonLus} non lu${nbNonLus > 1 ? 's' : ''}` : null}>
        {nbNonLus > 0 && <Button variant="secondary" onClick={() => marquerLus(mails.filter(estNonLu).map(m => m.id))}><CheckCheck size={15} /> Tout lu</Button>}
        <IconButton label={`Actualiser · ${horodatage(majLe)}`} onClick={onRefresh} className="f-ibtn-bd only-desk">
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
        </IconButton>
        <LienBouton href={WEBMAIL_URL} className="only-desk"><ExternalLink size={14} /> Webmail</LienBouton>
      </PageHeader>
      <Card className="overflow-hidden">
        {mails.length > 0 && (
          <div className="f-toolbar">
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un mail" style={{ flex: '1 1 220px' }} />
            <Seg label="Filtre" value={filtre} onChange={setFiltre}
              options={[{ id: 'tous', label: 'Tous' }, { id: 'nonlus', label: 'Non lus', count: (voirMasques ? masques.filter(estNonLu).length : nbNonLus) || undefined }]} />
            {(masques.length > 0 || voirMasques) && (
              <IconButton label={voirMasques ? 'Revenir aux mails' : `Mails masqués · ${masques.length}`} className={`f-ibtn-bd ml-masques ${voirMasques ? 'f-ibtn-on' : ''}`}
                onClick={() => setVoirMasques(v => !v)}><EyeOff size={15} /><span className="f-num">{masques.length}</span></IconButton>
            )}
          </div>
        )}
        {liste.length === 0 ? <Vide>{voirMasques ? 'Aucun mail masqué' : filtre === 'nonlus' && mails.length ? 'Tout est lu' : 'Aucun mail'}</Vide> : liste.map((m, i) => {
          const r = etatRep(m);
          const l = lec(m);
          return (
            <button key={m.id} type="button" className={`ml-row f-row ${i > 0 ? 'f-line' : ''} ${estNonLu(m) ? 'nonlu' : ''}`} onClick={() => ouvrir(m)}>
              <span className="ml-dot" />
              <span className="min-w-0 flex flex-col" style={{ gap: 2 }}>
                <span className="flex items-baseline gap-2 min-w-0">
                  <span className="truncate ml-de">{l.de || m.adresse}</span>
                  {voirMasques && <span className="f-badge ml-raison shrink-0">{raison(l)}</span>}
                  <span className="ml-auto t-muted f-num text-xs shrink-0">{dateMail(m.date)}</span>
                </span>
                <span className="flex items-center gap-1 min-w-0">
                  <span className="truncate ml-su">{l.sujet || '(sans objet)'}</span>
                  {m.pj && <Paperclip size={12} className="t-faint shrink-0" />}
                  {r === 'ok' && <Reply size={13} className="t-faint shrink-0" />}
                  {r === 'attente' && <Clock size={13} className="t-faint shrink-0" />}
                  {r === 'echec' && <AlertCircle size={13} className="t-neg shrink-0" />}
                </span>
                <span className="truncate t-muted text-xs">{l.extrait}</span>
              </span>
            </button>
          );
        })}
      </Card>
      {mail && (
        <Modal open onClose={() => { setOuvert(null); setRep(null); }} title={lu.sujet || '(sans objet)'} size="lg"
          headExtra={lu.masque === 'regle'
            ? <IconButton label="Réafficher ce type de mail" onClick={() => masquerType(mail, false)}><Eye size={16} /></IconButton>
            : !lu.masque && <IconButton label="Masquer ce type de mail" onClick={() => { masquerType(mail, true); setOuvert(null); setRep(null); }}><EyeOff size={16} /></IconButton>}
          footer={rep ? (
            <>
              <Button variant="secondary" onClick={() => setRep(null)}>Annuler</Button>
              <Button onClick={envoyer} disabled={!rep.corps.trim()}><Send size={14} /> Envoyer</Button>
            </>
          ) : (
            <>
              <LienBouton href={WEBMAIL_URL}><ExternalLink size={14} /> Webmail</LienBouton>
              {(mail.repondreA || mail.adresse) && <Button onClick={repondre}><Reply size={15} /> Répondre</Button>}
            </>
          )}>
          <div className="flex flex-col gap-4">
            <div className="f-box">
              <Ligne label="De"><span className="t-ink3 text-right truncate">{lu.de}{mail.adresse && lu.de !== mail.adresse ? ` · ${mail.adresse}` : ''}</span></Ligne>
              <Ligne label="Date"><span className="t-ink3 f-num">{new Date(mail.date).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}</span></Ligne>
            </div>
            {suivi.map(x => (
              <div key={x.id} className={`ml-suivi ${x.res && !x.res.ok ? 'echec' : ''}`}>
                {x.res && x.res.ok ? <Check size={14} /> : x.res ? <AlertCircle size={14} /> : <Clock size={14} />}
                <span className="flex-1 min-w-0">
                  {x.res && x.res.ok ? `Réponse envoyée · ${horodatage(x.res.le)}`
                    : x.res ? `Échec de l’envoi${x.res.erreur ? ` : ${x.res.erreur}` : ''}`
                      : 'Réponse en attente d’envoi'}
                </span>
                {!(x.res && x.res.ok) && <Button variant="ghost" size="sm" onClick={() => onAnnulerEnvoi(x.id)}>Annuler</Button>}
              </div>
            ))}
            {rep && (
              <div className="flex flex-col gap-3 ml-compose">
                <div className="f-box">
                  <Ligne label="À"><span className="t-ink3 text-right truncate">{mail.repondreA || mail.adresse}</span></Ligne>
                </div>
                <Field label="Objet"><Input value={rep.objet} onChange={(e) => setRep(p => ({ ...p, objet: e.target.value }))} /></Field>
                <textarea className="f-field" rows={7} autoFocus value={rep.corps} placeholder="Votre réponse"
                  onChange={(e) => setRep(p => ({ ...p, corps: e.target.value }))} />
                {sigHtml ? <div className="ml-sig ml-sig-html" dangerouslySetInnerHTML={{ __html: sigHtml }} />
                  : signature && <div className="ml-sig">{signature}</div>}
              </div>
            )}
            {lu.principal || lu.anciens.length ? (
              <div className={`flex flex-col ${rep ? 'ml-cite' : ''}`}>
                {lu.principal && <div className="t-ink2 ml-texte">{avecLiens(lu.principal)}</div>}
                {lu.anciens.length > 0 && (
                  <div className="ml-fil">
                    {lu.principal && (
                      <button type="button" className="ml-fil-b no-touch-grow" onClick={() => setFil(v => !v)}>
                        {fil ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {pluriel(lu.anciens.length, 'message précédent', 'messages précédents')}
                      </button>
                    )}
                    {(fil || !lu.principal) && lu.anciens.map((a, k) => (
                      <div key={k} className="ml-ancien">
                        <div className="ml-ancien-t"><b className="t-ink3">{a.de || '—'}</b><span className="t-muted f-num">{a.date}</span></div>
                        <div className="ml-texte">{avecLiens(a.texte)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : <p className="t-muted text-xs">Contenu complet dans le webmail.</p>}
          </div>
        </Modal>
      )}
    </div>
  );
};
