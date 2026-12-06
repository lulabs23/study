import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';

// ============================================================
// ICÔNES (tracés lucide dessinés localement : aucune dépendance)
// ============================================================

const Svg = ({ size = 24, strokeWidth = 2, className, style, children }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
    className={className} style={style} aria-hidden="true">{children}</svg>
);
const mk = (paths) => (p) => <Svg {...p}>{paths}</Svg>;

const CalendarDays = mk(<><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M16 2v4" /><path d="M8 2v4" /><path d="M3 10h18" /><path d="M8 14h.01" /><path d="M12 14h.01" /><path d="M16 14h.01" /><path d="M8 18h.01" /><path d="M12 18h.01" /><path d="M16 18h.01" /></>);
const GraduationCap = mk(<><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" /><path d="M22 10v6" /><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" /></>);
const FileText = mk(<><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></>);
const ListChecks = mk(<><path d="m3 17 2 2 4-4" /><path d="m3 7 2 2 4-4" /><path d="M13 6h8" /><path d="M13 12h8" /><path d="M13 18h8" /></>);
const Plus = mk(<><path d="M5 12h14" /><path d="M12 5v14" /></>);
const Upload = mk(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" /></>);
const Download = mk(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></>);
const X = mk(<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>);
const Check = mk(<path d="M20 6 9 17l-5-5" />);
const ChevronLeft = mk(<path d="m15 18-6-6 6-6" />);
const ChevronRight = mk(<path d="m9 18 6-6-6-6" />);
const ChevronDown = mk(<path d="m6 9 6 6 6-6" />);
const Pencil = mk(<><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></>);
const Trash2 = mk(<><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><path d="M10 11v6" /><path d="M14 11v6" /></>);
const Search = mk(<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>);
const RefreshCw = mk(<><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></>);
const AlertCircle = mk(<><circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" /></>);
const Eye = mk(<><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></>);
const EyeOff = mk(<><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" /></>);
const MapPin = mk(<><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>);
const UserIcon = mk(<><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>);
const Play = mk(<path d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z" />);
const RotateCcw = mk(<><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></>);
const FolderOpen = mk(<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />);
const Copy = mk(<><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>);
const Pin = mk(<><path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" /></>);
const Layers = mk(<><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" /><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" /><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" /></>);
const Heading = mk(<><path d="M6 12h12" /><path d="M6 20V4" /><path d="M18 20V4" /></>);
const Bold = mk(<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />);
const ListIcon = mk(<><path d="M3 12h.01" /><path d="M3 18h.01" /><path d="M3 6h.01" /><path d="M8 12h13" /><path d="M8 18h13" /><path d="M8 6h13" /></>);
const TextQuote = mk(<><path d="M17 6H3" /><path d="M21 12H8" /><path d="M21 18H8" /><path d="M3 12v6" /></>);
const TableIcon = mk(<><path d="M12 3v18" /><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" /><path d="M3 15h18" /></>);
const Highlighter = mk(<><path d="m9 11-6 6v3h9l3-3" /><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" /></>);
const Shuffle = mk(<><path d="m18 14 4 4-4 4" /><path d="m18 2 4 4-4 4" /><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-7.6a4 4 0 0 1 3.3-1.7H22" /><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" /><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" /></>);
const SlidersHorizontal = mk(<><path d="M21 4h-7" /><path d="M10 4H3" /><path d="M21 12h-9" /><path d="M8 12H3" /><path d="M21 20h-5" /><path d="M12 20H3" /><path d="M14 2v4" /><path d="M8 10v4" /><path d="M16 18v4" /></>);
const Mail = mk(<><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>);
const BookOpen = mk(<><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></>);
const ExternalLink = mk(<><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>);
const Paperclip = mk(<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />);
const ArrowRight = mk(<><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>);
const Headphones = mk(<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />);
const Library = mk(<><path d="m16 6 4 14" /><path d="M12 6v14" /><path d="M8 8v12" /><path d="M4 4v16" /></>);
const Reply = mk(<><path d="m9 17-5-5 5-5" /><path d="M20 18v-2a4 4 0 0 0-4-4H4" /></>);
const Send = mk(<><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" /><path d="m21.854 2.147-10.94 10.939" /></>);
const CheckCheck = mk(<><path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" /></>);
const LinkIcon = mk(<><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></>);
const Clock = mk(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>);
const Printer = mk(<><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" /><rect x="6" y="14" width="12" height="8" rx="1" /></>);
const Sparkles = mk(<><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /><path d="M20 3v4" /><path d="M22 5h-4" /><path d="M4 17v2" /><path d="M5 18H3" /></>);
const Archive = mk(<><rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" /></>);
const ArchiveRestore = mk(<><rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h2" /><path d="M20 8v11a2 2 0 0 1-2 2h-2" /><path d="m9 15 3-3 3 3" /><path d="M12 12v9" /></>);
const Ellipsis = mk(<><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></>);
const CircleUser = mk(<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3.5" /><path d="M6.17 18.5a7 7 0 0 1 11.66 0" /></>);
const Gem = mk(<><path d="M6 3h12l4 6-10 13L2 9Z" /><path d="M11 3 8 9l4 13 4-13-3-6" /><path d="M2 9h20" /></>);

// Logo : livre ouvert (même construction que le « compte en T » de Finances)
const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#1c1917"/><path d="M32 21c-5-3.6-11.5-4.4-18-2.8v24.6c6.5-1.6 13-.8 18 2.8 5-3.6 11.5-4.4 18-2.8V18.2c-6.5-1.6-13-.8-18 2.8zM32 21v24.6" stroke="#fafaf9" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M19.5 28.5h6.5M19.5 35h4.5" stroke="#6ee7b7" stroke-width="3.5" stroke-linecap="round"/><path d="M38 28.5h6.5M40 35h4.5" stroke="#a8a29e" stroke-width="3.5" stroke-linecap="round"/></svg>';
const LogoMark = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" className="f-logo" aria-hidden="true">
    <rect width="64" height="64" rx="15" fill="#1c1917" />
    <path d="M32 21c-5-3.6-11.5-4.4-18-2.8v24.6c6.5-1.6 13-.8 18 2.8 5-3.6 11.5-4.4 18-2.8V18.2c-6.5-1.6-13-.8-18 2.8zM32 21v24.6" stroke="#fafaf9" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M19.5 28.5h6.5M19.5 35h4.5" stroke="#6ee7b7" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M38 28.5h6.5M40 35h4.5" stroke="#a8a29e" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    const e = this.state.error;
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif', color: '#1c1917' }}>
        <h1 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>Erreur d'affichage</h1>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13, background: '#f5f5f4', padding: 12, borderRadius: 6 }}>
          {String((e && (e.stack || e.message)) || e)}
        </pre>
        <button onClick={() => window.location.reload()}
          style={{ marginTop: 12, padding: '8px 14px', border: '1px solid #d6d3d1', borderRadius: 6, background: '#fff', cursor: 'pointer' }}>
          Recharger
        </button>
      </div>
    );
  }
}

// ============================================================
// UTILITAIRES
// ============================================================

const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
const pad2 = (n) => String(n).padStart(2, '0');
const toISODate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fromISODate = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const startOfWeek = (d) => { const x = startOfDay(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const minutesDuJour = (d) => d.getHours() * 60 + d.getMinutes();

const JOURS_COURTS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const JOURS_LONGS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const jourIdx = (d) => (d.getDay() + 6) % 7;

const heure = (d) => `${d.getHours()}:${pad2(d.getMinutes())}`;
const duree = (min) => {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${pad2(m)}` : `${h} h`;
};
const dateCourte = (d) => `${d.getDate()} ${MOIS_COURTS[d.getMonth()]}`;
const dateLongue = (d) => `${JOURS_LONGS[jourIdx(d)]} ${d.getDate()} ${MOIS_LONGS[d.getMonth()]}`;
const dateCourteISO = (iso) => (iso ? dateCourte(fromISODate(iso)) : '');
const libelleSemaine = (lundi, nbJours) => {
  const fin = addDays(lundi, nbJours - 1);
  return lundi.getMonth() === fin.getMonth()
    ? `${lundi.getDate()} – ${fin.getDate()} ${MOIS_COURTS[fin.getMonth()]}`
    : `${dateCourte(lundi)} – ${dateCourte(fin)}`;
};
const horodatage = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return '—';
  return sameDay(d, new Date())
    ? `aujourd'hui ${heure(d)}`
    : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
};

const fmtNote = (n, dec = 2) => (n == null || Number.isNaN(n) ? '—' : Number(n).toFixed(dec).replace('.', ','));
const fmtNum = (n) => (n == null || Number.isNaN(n) ? '' : String(Math.round(n * 1000) / 1000).replace('.', ','));
const parseNum = (s) => {
  if (s === null || s === undefined) return null;
  const v = parseFloat(String(s).replace(',', '.').replace(/\s/g, ''));
  return Number.isFinite(v) ? v : null;
};
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const codeKey = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? (plusieurs || un + 's') : un}`;
const melanger = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const telecharger = (nom, contenu, type = 'application/json') => {
  const blob = new Blob([contenu], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
const nomFichier = (s) => norm(s).replace(/ /g, '-').slice(0, 60) || 'export';
const lireFichierTexte = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result || ''));
  r.onerror = () => reject(new Error('Lecture du fichier impossible'));
  r.readAsText(file, 'utf-8');
});

// Stockage local protégé (navigation privée, quotas…)
const LS = {
  get(key, fallback = '') { try { const v = window.localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; } },
  set(key, val) { try { if (val === '' || val === null || val === undefined) window.localStorage.removeItem(key); else window.localStorage.setItem(key, val); } catch { /* stockage indisponible */ } },
  getJSON(key) { try { const v = window.localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch { return null; } },
  setJSON(key, val) { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch { /* stockage indisponible */ } },
};

// ============================================================
// MAQUETTE PAR DÉFAUT — BUT GEA, semestre 1 (coefficients du relevé ScoDoc)
// ============================================================

const PALETTE = ['#52796f', '#3d5a80', '#b08968', '#6d597a', '#84a98c', '#e07a5f', '#a98467', '#577590', '#bb8588',
  '#b5935a', '#4f6d7a', '#d8a48f', '#7a9e7e', '#81667a', '#c08552', '#8d99ae', '#9c6644', '#a3b18a', '#5e6472', '#9a8c98'];

const RESSOURCES_GEA_S1 = [
  ['R1.01', 'Environnement économique', ['économie', 'economie generale']],
  ['R1.02', 'Environnement juridique', ['droit']],
  ['R1.03', 'Ressources humaines', ['grh']],
  ['R1.04', "Management d'activités", ['management des activites', 'management activites', 'management']],
  ['R1.05', 'Environnement sociologique', ['sociologie']],
  ['R1.06', 'Fiscalité', []],
  ['R1.07', 'Comptabilité', ['compta']],
  ['R1.08', 'Outils mathématiques de gestion', ['mathematiques', 'maths', 'outils statistiques', 'statistiques', 'outils mathematiques']],
  ['R1.09', 'Outils numériques de gestion', ['outils informatiques', 'informatique']],
  ['R1.10', 'Finance', []],
  ['R1.11', 'Gestion de projet', []],
  ['R1.12', 'Psychologie sociale', ['psychologie']],
  ['R1.13', 'Expression, communication et culture générale', ['expression communication', 'culture generale', 'expression']],
  ['R1.14', 'Anglais appliqué aux affaires', ['anglais']],
  ['R1.15', 'Projet Personnel et Professionnel', ['ppp', 'portfolio']],
  ['R1.16_E', 'Langue vivante 2 Espagnol', ['espagnol', 'lv2', 'lv2 espagnol', 'lv2 appliquee aux affaires']],
  ['R1.17', 'Contrôle de gestion', ['controle de gestion']],
  ['SAE1.01', 'Situer une organisation dans son environnement', []],
  ['SAE1.02', 'SI comptable', ['si comptable']],
  ['SAE1.03', 'Pitch pro', ['pitch']],
];

// Semestre 2 (programme national) : même couleur que la ressource équivalente du S1
const RESSOURCES_GEA_S2 = [
  ['R2.01', 'Environnement économique', 'R1.01'],
  ['R2.02', 'Environnement juridique', 'R1.02'],
  ['R2.03', 'Ressources humaines', 'R1.03'],
  ['R2.04', "Management d'activités", 'R1.04'],
  ['R2.05', 'Fiscalité', 'R1.06'],
  ['R2.06', 'Comptabilité', 'R1.07'],
  ['R2.07', 'Outils mathématiques de gestion', 'R1.08'],
  ['R2.08', 'Outils numériques de gestion', 'R1.09'],
  ['R2.09', 'Contrôle de gestion', 'R1.17'],
  ['R2.10', 'Finance', 'R1.10'],
  ['R2.11', 'Psychologie sociale', 'R1.12'],
  ['R2.12', 'Expression, communication et culture générale', 'R1.13'],
  ['R2.13', 'Anglais appliqué aux affaires', 'R1.14'],
  ['R2.14', 'Projet Personnel et Professionnel', 'R1.15'],
  ['R2.15_E', 'Langue vivante 2 Espagnol', 'R1.16_E'],
];

const ajouterRessourcesS2 = (ressources) => {
  if (!ressources.some(r => /^R1\.0\d/.test(r.code)) || ressources.some(r => /^R2\./.test(r.code))) return ressources;
  const alias = Object.fromEntries(RESSOURCES_GEA_S1.map(([code, , a]) => [code, a]));
  return [...ressources, ...RESSOURCES_GEA_S2.map(([code, nom, s1], i) => {
    const eq = ressources.find(r => r.code === s1);
    return { code, nom, alias: [...((eq && eq.alias) || alias[s1] || [])], couleur: (eq && eq.couleur) || PALETTE[i % PALETTE.length] };
  })];
};

const UES_GEA_S1 = [
  ['UE1.1', "Analyser les processus de l'organisation", [['R1.01', 13], ['R1.02', 22], ['R1.03', 7], ['R1.04', 10], ['R1.05', 6], ['R1.15', 2], ['SAE1.01', 40]]],
  ['UE1.2', 'Aider à la prise de décision', [['R1.06', 5], ['R1.07', 19], ['R1.08', 14], ['R1.09', 6], ['R1.10', 8], ['R1.15', 2], ['R1.17', 6], ['SAE1.02', 40]]],
  ['UE1.3', "Piloter les relations avec les acteurs de l'organisation", [['R1.11', 7], ['R1.12', 7], ['R1.13', 17], ['R1.14', 14], ['R1.15', 2], ['R1.16_E', 13], ['SAE1.03', 40]]],
];

const semestreGEA_S1 = () => ({
  id: uid('sem'),
  nom: 'S1',
  annee: '2026-2027',
  ues: UES_GEA_S1.map(([code, nom, res]) => ({
    id: uid('ue'), code, nom, ects: 10, bonus: 0,
    ressources: res.map(([c, coef]) => ({ code: c, coef })),
  })),
});

const donneesInitiales = () => {
  const s1 = semestreGEA_S1();
  return {
    version: 1,
    savedAt: null,
    ressources: RESSOURCES_GEA_S1.map(([code, nom, alias], i) => ({ code, nom, alias, couleur: PALETTE[i % PALETTE.length] })),
    semestres: [s1],
    semestreActif: s1.id,
    evaluations: [],
    fiches: [],
    qcms: [],
    edtImport: [],
    edtModifs: {},
    examensIgnores: [],
    gea: null,
    moodle: null,
    podcasts: [],
    flashcards: [],
    demandesQcm: [],
    mailsLus: [],
    boiteEnvoi: [],
    obsidian: null,
  };
};

// Complète un jeu de données ancien ou importé
const migrer = (d) => {
  const base = donneesInitiales();
  const out = { ...base, ...(d && typeof d === 'object' ? d : {}) };
  ['ressources', 'semestres', 'evaluations', 'fiches', 'qcms', 'edtImport', 'examensIgnores', 'podcasts', 'flashcards', 'demandesQcm', 'mailsLus', 'boiteEnvoi'].forEach(k => { if (!Array.isArray(out[k])) out[k] = base[k]; });
  if (!out.edtModifs || typeof out.edtModifs !== 'object') out.edtModifs = {};
  const defauts = Object.fromEntries(RESSOURCES_GEA_S1.map(([code, , alias]) => [code, alias]));
  out.ressources = out.ressources.map(r => (defauts[r.code]
    ? { ...r, alias: Array.from(new Set([...(Array.isArray(r.alias) ? r.alias : []), ...defauts[r.code]])) } : r));
  if (!out.ressourcesS2) { out.ressources = ajouterRessourcesS2(out.ressources); out.ressourcesS2 = true; }
  if (!out.semestres.length) out.semestres = base.semestres;
  if (!out.semestres.some(s => s.id === out.semestreActif)) out.semestreActif = out.semestres[out.semestres.length - 1].id;
  // Dates saisies dans le champ Année (« 1/9/26-17/1/27 ») : reprises en début et fin de semestre
  out.semestres = out.semestres.map(s => {
    const m = !s.debut && !s.fin && String(s.annee || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s*[-–]\s*(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!m) return s;
    const an = (y) => (y.length === 2 ? `20${y}` : y);
    const iso = (j, mo, y) => `${an(y)}-${mo.padStart(2, '0')}-${j.padStart(2, '0')}`;
    const debut = iso(m[1], m[2], m[3]), fin = iso(m[4], m[5], m[6]);
    if (isNaN(new Date(debut)) || isNaN(new Date(fin)) || fin < debut) return s;
    return { ...s, debut, fin, annee: an(m[3]) === an(m[6]) ? an(m[3]) : `${an(m[3])}-${an(m[6])}` };
  });
  // Malus : porté par le semestre et appliqué à toutes ses UE
  out.semestres = out.semestres.map(s => {
    if (s.malus !== undefined) return s;
    const m = Math.max(0, ...(s.ues || []).map(u => parseNum(u.malus) || 0));
    return { ...s, malus: m || '', ues: (s.ues || []).map(({ malus, ...u }) => u) };
  });
  out.qcms = out.qcms.map(q => ({ tentatives: [], ...q, questions: (q.questions || []).map(x => ({ id: x.id || uid('q'), ...x })) }));
  return out;
};

// ============================================================
// CALCULS — moyennes de ressources, d'UE, objectif à viser
// ============================================================

const noteSur20 = (e) => {
  const n = parseNum(e.note);
  if (n === null) return null;
  const sur = parseNum(e.sur) || 20;
  return (n / sur) * 20;
};
const coefEval = (e) => { const c = parseNum(e.coef); return c === null ? 1 : Math.max(0, c); };

const moyenneEvals = (evals) => {
  let s = 0, c = 0;
  for (const e of evals) {
    const v = noteSur20(e);
    if (v === null) continue;
    const w = coefEval(e);
    s += v * w; c += w;
  }
  return c > 0 ? s / c : null;
};

const evalsParRessource = (evaluations, semestreId) => {
  const map = {};
  for (const e of evaluations) {
    if (e.semestreId !== semestreId) continue;
    (map[e.ressource] = map[e.ressource] || []).push(e);
  }
  return map;
};

// Moyenne d'UE et note uniforme à obtenir sur tout ce qui reste à évaluer pour atteindre 10.
// Une ressource sans évaluation prévue compte comme entièrement à venir.
const statsUE = (ue, evalsMap, malusSemestre) => {
  const bonus = parseNum(ue.bonus) || 0, malus = parseNum(malusSemestre) || 0;
  let s = 0, c = 0, fixe = 0, variable = 0, total = 0;
  for (const r of ue.ressources) {
    const coefR = parseNum(r.coef) || 0;
    if (coefR <= 0) continue;
    // Absence ou non-évaluation : l'évaluation est neutralisée ; une ressource entièrement dispensée ne compte pas
    const prevues = evalsMap[r.code] || [];
    const evs = prevues.filter(e => !e.mention);
    if (prevues.length && !evs.length) continue;
    total += coefR;
    const moy = moyenneEvals(evs);
    if (moy !== null) { s += moy * coefR; c += coefR; }
    let wAll = 0, wKnown = 0, known = 0;
    for (const e of evs) {
      const w = coefEval(e);
      wAll += w;
      const v = noteSur20(e);
      if (v !== null) { wKnown += w; known += v * w; }
    }
    if (wAll <= 0) variable += coefR;
    else { fixe += coefR * known / wAll; variable += coefR * (wAll - wKnown) / wAll; }
  }
  const moyenne = c > 0 ? Math.max(0, Math.min(20, s / c + bonus - malus)) : null;
  const objectif = variable > 1e-9 && total > 0 ? ((10 - bonus + malus) * total - fixe) / variable : null;
  return { moyenne, objectif, complet: variable <= 1e-9, partNotee: total > 0 ? 1 - variable / total : 0 };
};

const statutUE = (m) => {
  if (m === null) return null;
  if (m >= 10) return { label: 'Validée', cls: 'f-b-ok' };
  if (m >= 8) return { label: 'Compensable', cls: 'f-b-wait' };
  return { label: 'Non validée', cls: 'f-b-neg' };
};

// ============================================================
// MATIÈRES — correspondance code / nom / alias
// ============================================================

const trouverRessource = (ressources, valeur) => {
  if (!valeur) return null;
  const k = codeKey(valeur);
  const parCode = ressources.find(r => codeKey(r.code) === k);
  if (parCode) return parCode;
  const n = norm(valeur);
  if (!n) return null;
  return ressources.find(r => norm(r.nom) === n)
    || ressources.find(r => (r.alias || []).some(a => norm(a) === n))
    || ressources.find(r => n.length > 3 && norm(r.nom).includes(n))
    || null;
};
// Libellé et couleur d'une matière (code de ressource ou texte libre)
const infoMatiere = (ressources, valeur) => {
  const r = trouverRessource(ressources, valeur);
  if (r) return { cle: r.code, nom: r.nom, code: r.code, couleur: r.couleur };
  const v = String(valeur || '').trim();
  return { cle: v || '_', nom: v || 'Sans matière', code: '', couleur: '#a8a29e' };
};

// ============================================================
// EMPLOI DU TEMPS — fichiers .ics et cours Unicaen
// ============================================================

const icsDate = (val, params) => {
  const m = String(val).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = '0', mi = '0', s = '0', z] = m;
  if (z) return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  if (/VALUE=DATE(?!-)/.test(params || '') || m[4] === undefined) return new Date(+y, +mo - 1, +d);
  return new Date(+y, +mo - 1, +d, +h, +mi, +s);
};
const icsTexte = (v) => String(v || '').replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');

const lireICS = (texte) => {
  const lignes = String(texte).replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const out = [];
  let cur = null;
  for (const ligne of lignes) {
    if (ligne === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (ligne === 'END:VEVENT') {
      if (cur && cur.debut && cur.fin) out.push(cur);
      cur = null; continue;
    }
    if (!cur) continue;
    const i = ligne.indexOf(':');
    if (i < 0) continue;
    const [nom, ...params] = ligne.slice(0, i).split(';');
    const val = ligne.slice(i + 1);
    const p = params.join(';');
    if (nom === 'DTSTART') { const d = icsDate(val, p); if (d) cur.debut = d.toISOString(); }
    else if (nom === 'DTEND') { const d = icsDate(val, p); if (d) cur.fin = d.toISOString(); }
    else if (nom === 'SUMMARY') cur.titre = icsTexte(val);
    else if (nom === 'LOCATION') cur.lieu = icsTexte(val);
    else if (nom === 'DESCRIPTION') cur.description = icsTexte(val);
    else if (nom === 'UID') cur.id = 'ics_' + val;
  }
  return out.map(c => ({ ...c, id: c.id || `ics_${c.debut}_${norm(c.titre).slice(0, 24)}` }));
};

const salleCourte = (s) => String(s || '').split(/\s*[,;]\s*/).map(x => {
  if (/travert/i.test(x)) return 'Amphi Travert';
  if (/charpak/i.test(x)) return 'Amphi Charpak';
  const te = x.match(/\bTE\s*-?\s*(\d+[A-Z]?)/i);
  if (te) return te[1];
  return x.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
}).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ');

const champDescription = (desc, re) => {
  const m = String(desc || '').match(re);
  return m ? m[1].trim().replace(/\.$/, '') : '';
};

// « S1-C Fiscalité » → « Fiscalité » ; « S1-SAE1.02 SI comptable » → « SAE1.02 SI comptable »
const sansPrefixe = (t) => String(t || '').trim().replace(/^S\d+\s*-\s*(?:[A-Z]{1,6}\d?\s+)?/, '').trim();

// S1-CM : cours magistral ; S1-C : groupe de TD ; S1-C2 : groupe de TP
const typeCours = (titre, groupes) => {
  const t = String(titre || '').trim();
  const g = String(groupes || '').trim();
  const estTP = /^TP/i.test(g) || /^S\d+\s*-\s*[A-Z]{0,3}2\b/.test(t) || /\bTP\b/.test(t);
  if (!estTP && /\bCC\s?\d*\b/.test(t)) return 'CC';
  const m = t.match(/^S\d+\s*-\s*([A-Z]{1,6})(\d?)(?=\s|$)/);
  if (m && ['CM', 'TD', 'TP'].includes(m[1])) return m[1];
  if (/^TP/i.test(g)) return 'TP';
  if (/^TD/i.test(g)) return 'TD';
  if (m) return m[1].length <= 2 ? (m[2] ? 'TP' : 'TD') : '';
  if (/\bCM\b/.test(t)) return 'CM';
  if (/\bTP\b/.test(t)) return 'TP';
  if (/\bTD\b/.test(t)) return 'TD';
  return '';
};

// Examen deviné d'après l'intitulé (le site GEA de l'IUT, lui, l'indique explicitement)
const estExamenTitre = (t) => {
  const brut = String(t || '').trim();
  const n = ` ${norm(brut)} `;
  if (/ (examens?|partiels?) /.test(n)) return true;
  if (/^S\d+\s*-/.test(brut)) return false;
  return /\s[—–]\s/.test(brut) || / (cc\d*|ds\d*|controle (continu|terminal)|rattrapage|soutenance|ecrit|oral) /.test(n);
};

// Ressource d'un intitulé : code [MOD:…], code dans le titre, puis nom ou alias
const ressourceDuTitre = (titre, desc, toutes) => {
  // « S2-… » : seulement les ressources du semestre 2 (aucune si la maquette n'en a pas)
  const semTitre = (String(titre).trim().match(/^S(\d+)\s*-/) || [])[1];
  const ressources = semTitre && toutes.some(r => /^(R|SAE)\d/i.test(r.code))
    ? toutes.filter(r => new RegExp(`^(R|SAE)${semTitre}\\.`, 'i').test(r.code)) : toutes;
  const mod = (titre + ' ' + (desc || '')).match(/\[\s*MOD\s*:\s*([^\]]+)\]/i);
  const code = mod ? mod[1] : ((titre.match(/\b(SAE\s?\d\.?\d{1,2}|R\s?\d\.\d{1,2}(?:_[A-Z])?)\b/i) || [])[1] || '');
  const parCode = code ? trouverRessource(ressources, code) : null;
  if (parCode) return parCode;
  // « CC2 coûts partiels — Contrôle de gestion » : le module est après le tiret
  const parties = String(titre).split(/\s[—–]\s/);
  const cibles = parties.length > 1 ? [parties[parties.length - 1], titre] : [titre];
  for (const cible of cibles) {
    const t = ` ${norm(sansPrefixe(cible))} `;
    let best = null, bestLen = 0;
    for (const r of ressources) {
      for (const cand of [r.nom, ...(r.alias || [])]) {
        const n = norm(cand);
        if (n.length > bestLen && t.includes(` ${n} `)) { best = r; bestLen = n.length; }
      }
    }
    if (best) return best;
  }
  return null;
};

const cleModifTitre = (titre) => `t:${norm(titre)}`;

// Transforme un cours brut (Unicaen, site GEA ou .ics) en cours affichable, modifications comprises
const nettoyerCours = (c, ressources, modifs = {}) => {
  const titre = String(c.titre || '').trim();
  const desc = String(c.description || '');
  const debut = new Date(c.debut), fin = new Date(c.fin);
  const mRegle = modifs[cleModifTitre(titre)] || null;
  const mCours = modifs[`id:${c.id}`] || null;
  const m = { ...(mRegle || {}), ...(mCours || {}) };
  let ressource = ressourceDuTitre(titre, desc, ressources);
  if (m.code !== undefined) ressource = m.code ? ressources.find(r => r.code === m.code) || null : null;
  const groupes = c.groupes || champDescription(desc, /Groupes? d'[ée]tudiants\s*:\s*([^\n]+)/i);
  const nettoye = sansPrefixe(titre.replace(/\[[^\]]*\]/g, ' ').replace(/\s+-\s+Salle\s*:.*$/i, ' ').replace(/\s{2,}/g, ' '));
  const parties = titre.split(/\s[—–]\s/);
  const typeEff = m.type !== undefined ? m.type : typeCours(titre, groupes);
  const examenSource = typeof c.examen === 'boolean' ? c.examen : estExamenTitre(titre);
  const examen = typeof m.examen === 'boolean' ? m.examen : (typeEff === 'CC' || examenSource);
  const lieu = c.lieu || champDescription(desc, /Salles?\s*:\s*([^\n]+)/i);
  return {
    id: c.id || `${c.debut}_${titre}`,
    debut, fin,
    titre: m.titre || (ressource ? ressource.nom : (nettoye || titre || 'Cours')),
    titreBrut: titre,
    source: { titre, description: desc, groupes, lieu, examen: c.examen },
    libelleExamen: parties.length > 1 ? parties.slice(0, -1).join(' — ').trim() : 'Examen',
    code: ressource ? ressource.code : '',
    couleur: ressource ? ressource.couleur : '#a8a29e',
    type: typeEff,
    salle: m.salle !== undefined ? m.salle : salleCourte(lieu),
    enseignant: c.enseignant || champDescription(desc, /Enseignants?\s*:\s*([^\n]+)/i),
    groupes,
    examen,
    masque: !!m.masque,
    modifie: !!(mRegle || mCours),
    regle: !!mRegle,
    minutes: Math.max(0, (fin - debut) / 60000),
  };
};

// Clé commune à un cours du webmail et au même cours vu sur le site GEA
const minuteISO = (d) => new Date(d).toISOString().slice(0, 16);

// Fusionne webmail, site GEA et .ics : le webmail prime, le site GEA apporte les examens
// et couvre les jours absents du webmail
const fusionnerCours = (zimbra, gea, ics) => {
  const geaParMinute = new Map();
  gea.forEach(c => { const k = minuteISO(c.debut); geaParMinute.set(k, [...(geaParMinute.get(k) || []), c]); });
  const joursZimbra = new Set(zimbra.map(c => toISODate(new Date(c.debut))));
  const apparies = new Set();
  const out = zimbra.map(c => {
    const memes = geaParMinute.get(minuteISO(c.debut)) || [];
    const g = memes.length === 1 ? memes[0] : memes.find(x => norm(sansPrefixe(x.titre)) === norm(sansPrefixe(c.titre)));
    if (g) apparies.add(g.id);
    return g ? { ...c, examen: g.examen, groupes: c.groupes || g.groupes, enseignant: c.enseignant || g.enseignant } : c;
  });
  // Cours du site GEA non appariés : gardés si le jour n'est pas couvert par le webmail, ou si c'est un examen
  gea.forEach(c => { if (!apparies.has(c.id) && (!joursZimbra.has(toISODate(new Date(c.debut))) || c.examen || estExamenTitre(c.titre))) out.push(c); });
  const vus = new Set();
  return [...out, ...ics].filter(c => c && c.debut && c.fin && !vus.has(c.id) && vus.add(c.id));
};

// Évaluations prévues : celles du site GEA (charge de travail) et les examens de l'emploi du temps.
// Renvoie la nouvelle liste d'évaluations, ou null si rien ne change.
const synchroExamens = (d, cours) => {
  const ignores = new Set(d.examensIgnores || []);
  const contient = (s, code) => s.ues.some(u => u.ressources.some(r => r.code === code));
  const dansDates = (s, date) => date && s.debut && s.fin && String(date).slice(0, 10) >= s.debut && String(date).slice(0, 10) <= s.fin;
  const semPour = (code, date) => d.semestres.find(s => dansDates(s, date) && contient(s, code))
    || d.semestres.find(s => s.id === d.semestreActif && contient(s, code))
    || d.semestres.find(s => contient(s, code));
  const voulues = new Map();
  const fenetres = new Map();
  for (const e of (d.gea && d.gea.evaluations) || []) {
    const r = trouverRessource(d.ressources, e.module) || ressourceDuTitre(e.module || '', '', d.ressources);
    const date = e.date || (e.entre && e.entre[0]) || null;
    const sem = r && semPour(r.code, date ? toISODate(new Date(date)) : null);
    if (!sem) continue;
    voulues.set(e.id, { ressource: r.code, semestreId: sem.id, libelle: e.libelle || 'Évaluation', date: date ? toISODate(new Date(date)) : '' });
    if (e.entre && e.entre[0] && e.entre[1]) fenetres.set(e.id, [toISODate(addDays(new Date(e.entre[0]), -1)), toISODate(addDays(new Date(e.entre[1]), 1))]);
  }
  const valeurs = () => [...voulues.values()];
  for (const c of cours) {
    if (!c.examen || c.masque || !c.code) continue;
    if (String(c.id).startsWith('geaeval_')) continue;
    const jour = toISODate(c.debut);
    const sem = semPour(c.code, jour);
    if (!sem) continue;
    if (valeurs().some(v => v.ressource === c.code && v.date === jour)) continue;
    voulues.set(`edt:${c.id}`, { ressource: c.code, semestreId: sem.id, libelle: c.libelleExamen || 'Examen', date: jour });
  }
  let change = false;
  const presentes = new Set();
  let suite = [];
  for (const e of d.evaluations) {
    if (!e.source) { suite.push(e); continue; }
    presentes.add(e.source);
    const v = !ignores.has(e.source) && voulues.get(e.source);
    if (!v) {
      if (parseNum(e.note) !== null || e.mention) suite.push(e); else change = true;
      continue;
    }
    const maj = { date: v.date, ressource: v.ressource, semestreId: v.semestreId, ...(e.libelleAuto ? { libelle: v.libelle } : {}) };
    if (Object.keys(maj).some(k => e[k] !== maj[k])) { change = true; suite.push({ ...e, ...maj }); } else suite.push(e);
  }
  for (const [source, v] of voulues) {
    if (presentes.has(source) || ignores.has(source)) continue;
    suite.push({ id: `auto_${source}`, source, libelleAuto: true, note: null, sur: 20, coef: 1, ...v });
    change = true;
  }
  // Une note saisie à la main pour une évaluation importée : les deux lignes n'en font qu'une
  const jour = (x) => new Date(`${x}T12:00:00`).getTime() / 864e5;
  const memeEval = (m, a) => {
    if (!m.date || !a.date) return false;
    const f = fenetres.get(a.source);
    return f ? m.date >= f[0] && m.date <= f[1] : Math.abs(jour(m.date) - jour(a.date)) <= 3;
  };
  const pris = new Set();
  const fusions = new Map();
  for (const a of suite) {
    if (!a.source || parseNum(a.note) !== null || a.mention || !voulues.has(a.source)) continue;
    const m = suite.find(x => !x.source && !pris.has(x.id) && x.ressource === a.ressource && x.semestreId === a.semestreId && memeEval(x, a));
    if (m) { pris.add(m.id); fusions.set(m.id, a); }
  }
  if (fusions.size) {
    change = true;
    const absorbees = new Set([...fusions.values()].map(a => a.id));
    suite = suite.filter(x => !absorbees.has(x.id)).map(x => {
      const a = fusions.get(x.id);
      if (!a) return x;
      const generique = !String(x.libelle || '').trim() || /^[ée]valuation\s*\d*$/i.test(String(x.libelle).trim());
      return { ...x, source: a.source, date: a.date, libelle: generique ? a.libelle : x.libelle, libelleAuto: generique };
    });
  }
  return change ? suite : null;
};

// Données envoyées par le favori d'import : #import=<gzip en base64url>
const decoderImport = async (texte) => {
  const b64 = texte.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((texte.length + 3) % 4);
  const bin = atob(b64);
  const octets = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
  const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(flux).text());
};

// Code du favori : charge import.js depuis l'adresse de l'application
const codeFavori = () => {
  const base = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}`;
  return `javascript:(()=>{const s=document.createElement('script');s.src='${base}import.js?v='+Date.now();document.body.appendChild(s)})();`;
};

// Ressource d'un cours Moodle : « (RGEA1H) Comptabilité » → ressources du semestre 1
const ressourceMoodle = (nom, ressources) => {
  const sem = (String(nom).match(/\([RS]GEA(\d)/i) || [])[1];
  const propre = String(nom).replace(/^\([^)]*\)\s*/, '');
  const candidates = sem ? ressources.filter(r => new RegExp(`^(R|SAE)${sem}\\.`, 'i').test(r.code)) : ressources;
  return trouverRessource(candidates, propre) || ressourceDuTitre(propre, '', candidates);
};
const nomMoodle = (nom) => String(nom || '').replace(/^\([^)]*\)\s*/, '').replace(/\s{2,}/g, ' ').trim();
const sansEmoji = (t) => String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s{2,}/g, ' ').replace(/\s*\|\s*/g, ' · ').trim();

// ============================================================
// GIST — sauvegarde entre appareils
// ============================================================

const GIST_FILENAME = 'etudes-data.json';
const GIST_EDT = 'edt.json';
const GIST_DESCRIPTION = 'Études — synchronisation';

const gh = async (token, url, opts = {}) => {
  const res = await fetch(url.startsWith('http') ? url : `https://api.github.com${url}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.headers || {}),
    },
  });
  return res;
};

const contenuFichier = async (file) => {
  if (!file) return null;
  const txt = file.truncated && file.raw_url ? await (await fetch(file.raw_url)).text() : file.content;
  try { return JSON.parse(txt); } catch { return null; }
};

const gistApi = {
  async checkToken(token) {
    const res = await gh(token, '/user');
    if (!res.ok) throw new Error('Token invalide ou expiré');
    return res.json();
  },
  async findExisting(token) {
    const res = await gh(token, '/gists?per_page=100');
    if (!res.ok) return [];
    const list = await res.json();
    return list.filter(g => g.files?.[GIST_FILENAME]);
  },
  async create(token, payload) {
    const res = await gh(token, '/gists', {
      method: 'POST',
      body: JSON.stringify({ description: GIST_DESCRIPTION, public: false, files: { [GIST_FILENAME]: { content: JSON.stringify(payload) } } }),
    });
    if (!res.ok) throw new Error('Création du gist échouée');
    return res.json();
  },
  async readAll(token, gistId) {
    const res = await gh(token, `/gists/${gistId}`, { cache: 'no-store' });
    if (res.status === 404) throw new Error('Gist introuvable');
    if (!res.ok) throw new Error('Lecture du gist échouée');
    const g = await res.json();
    return {
      data: await contenuFichier(g.files?.[GIST_FILENAME]),
      edt: await contenuFichier(g.files?.[GIST_EDT]),
      updatedAt: g.updated_at,
    };
  },
  // Ne modifie que le fichier de l'application : edt.json (écrit par GitHub Actions) reste intact
  async update(token, gistId, payload) {
    const res = await gh(token, `/gists/${gistId}`, {
      method: 'PATCH',
      body: JSON.stringify({ files: { [GIST_FILENAME]: { content: JSON.stringify(payload) } } }),
    });
    if (!res.ok) throw new Error('Sauvegarde sur gist échouée');
    return res.json();
  },
  // Relance le workflow de récupération de l'EDT Unicaen
  async lancerEdt(token, repo) {
    const res = await gh(token, `/repos/${repo}/actions/workflows/edt-unicaen.yml/dispatches`, {
      method: 'POST',
      body: JSON.stringify({ ref: 'main' }),
    });
    if (res.status !== 204) throw new Error(res.status === 403 || res.status === 404 ? 'Token sans accès aux Actions du dépôt' : `Lancement refusé (${res.status})`);
  },
};

// Coffre Obsidian publié dans un dépôt GitHub (extension Obsidian Git) : lecture seule
const cheminApi = (chemin) => String(chemin).split('/').map(encodeURIComponent).join('/');
const obsidianApi = {
  async arbre(token, depot) {
    const r = await gh(token, `/repos/${depot}`, { cache: 'no-store' });
    if (r.status === 404 || r.status === 403) throw new Error('Dépôt Obsidian inaccessible avec ce token');
    if (!r.ok) throw new Error(`Dépôt Obsidian : erreur ${r.status}`);
    const info = await r.json();
    const t = await gh(token, `/repos/${depot}/git/trees/${encodeURIComponent(info.default_branch)}?recursive=1`, { cache: 'no-store' });
    if (t.status === 409) return { fichiers: [], le: new Date().toISOString() };
    if (!t.ok) throw new Error(`Dépôt Obsidian : erreur ${t.status}`);
    const j = await t.json();
    const fichiers = (j.tree || [])
      .filter(x => x.type === 'blob' && !/(^|\/)\.(obsidian|trash|git)\//.test(x.path) && !/(^|\/)\./.test(x.path.split('/').pop()))
      .map(x => ({ path: x.path, sha: x.sha, taille: x.size || 0 }));
    return { fichiers, le: new Date().toISOString() };
  },
  async texte(token, depot, chemin) {
    const r = await gh(token, `/repos/${depot}/contents/${cheminApi(chemin)}`, { headers: { Accept: 'application/vnd.github.raw' }, cache: 'no-store' });
    if (!r.ok) throw new Error(`Lecture impossible (${r.status})`);
    return r.text();
  },
  // Ajoute un fichier (audio…) au coffre : blob → arbre → commit → branche
  async televerser(token, depot, chemin, fichier, message) {
    const appel = async (url, opts) => {
      const r = await gh(token, `/repos/${depot}${url}`, opts);
      if (r.status === 403 || r.status === 404) throw new Error('Le token de l’appli ne peut pas écrire dans le coffre');
      if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch { /* réponse vide */ } throw new Error(`Envoi impossible (${r.status}${m ? ` : ${m}` : ''})`); }
      return r.json();
    };
    const info = await appel('', { cache: 'no-store' });
    const branche = info.default_branch;
    const ref = await appel(`/git/ref/heads/${encodeURIComponent(branche)}`, { cache: 'no-store' });
    const parent = await appel(`/git/commits/${ref.object.sha}`, { cache: 'no-store' });
    const base64 = await new Promise((ok, ko) => {
      const lecteur = new FileReader();
      lecteur.onload = () => ok(String(lecteur.result).split(',')[1] || '');
      lecteur.onerror = () => ko(new Error('Lecture du fichier impossible'));
      lecteur.readAsDataURL(fichier);
    });
    const blob = await appel('/git/blobs', { method: 'POST', body: JSON.stringify({ content: base64, encoding: 'base64' }) });
    const arbre = await appel('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: parent.tree.sha, tree: [{ path: chemin, mode: '100644', type: 'blob', sha: blob.sha }] }) });
    const commit = await appel('/git/commits', { method: 'POST', body: JSON.stringify({ message: message || `Ajout de ${chemin}`, tree: arbre.sha, parents: [ref.object.sha] }) });
    await appel(`/git/refs/heads/${encodeURIComponent(branche)}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
    return { path: chemin, sha: blob.sha };
  },
  async audio(token, depot, sha, mime) {
    const r = await gh(token, `/repos/${depot}/git/blobs/${sha}`, { headers: { Accept: 'application/vnd.github.raw' } });
    if (!r.ok) throw new Error(`Lecture impossible (${r.status})`);
    const b = await r.blob();
    return URL.createObjectURL(mime ? new Blob([b], { type: mime }) : b);
  },
};

// Dépôt GitHub déduit de l'adresse (lulabs23.github.io/etudes → lulabs23/etudes)
const depotParDefaut = () => {
  try {
    const { hostname, pathname } = window.location;
    const m = hostname.match(/^([^.]+)\.github\.io$/i);
    const seg = pathname.split('/').filter(Boolean)[0];
    return m && seg ? `${m[1]}/${seg}` : '';
  } catch { return ''; }
};
