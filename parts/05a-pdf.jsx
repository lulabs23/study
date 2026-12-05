// ============================================================
// FICHES EN PDF — impression depuis l'iPhone (window.print ne fait rien dans une appli
// installée sur l'écran d'accueil). Polices standard du PDF, aucune dépendance.
// ============================================================

const PDF_W80 = "\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178";
const PDF_W80C = [128, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 142, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 158, 159];
const PDF_LARG = { R: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500], B: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556] };
const PDF_SYM = (() => {
  const u = [..."∀∃∋∗−≅ΑΒΧ∆ΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ∴⊥αβχδεφγηιϕκλνοπθρστυϖωξψζ∼ϒ′≤⁄∞♣♦♥♠↔←↑→↓″≥∝∂≠≡≈↵ℵℑℜ℘⊗⊕∅∩∪⊃⊇⊄⊂⊆∈∉∠∇∏√⋅∧∨⇔⇐⇑⇒⇓◊〈∑〉∫⌠⌡"], c = [34, 36, 39, 42, 45, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 92, 94, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 126, 161, 162, 163, 164, 165, 167, 168, 169, 170, 171, 172, 173, 174, 175, 178, 179, 181, 182, 185, 186, 187, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254], w = [713, 549, 439, 500, 549, 549, 722, 667, 722, 612, 611, 763, 603, 722, 333, 631, 722, 686, 889, 722, 722, 768, 741, 556, 592, 611, 690, 439, 768, 645, 795, 611, 863, 658, 500, 631, 549, 549, 494, 439, 521, 411, 603, 329, 603, 549, 549, 521, 549, 549, 521, 549, 603, 439, 576, 713, 686, 493, 686, 494, 549, 620, 247, 549, 167, 713, 753, 753, 753, 753, 1042, 987, 603, 987, 603, 411, 549, 713, 494, 549, 549, 549, 603, 1000, 658, 823, 686, 795, 987, 768, 768, 823, 768, 768, 713, 713, 713, 713, 713, 713, 713, 768, 713, 790, 790, 890, 823, 549, 250, 603, 603, 1042, 987, 603, 987, 603, 494, 329, 790, 790, 786, 713, 384, 384, 384, 384, 384, 384, 494, 494, 494, 494, 329, 274, 686, 686, 686, 384, 384, 384, 384, 384, 384, 494, 494, 494];
  const m = new Map(u.map((ch, i) => [ch, [c[i], w[i]]]));
  m.set('Δ', m.get('∆'));
  m.set('Ω', m.get('Ω'));
  return m;
})();
const PDF_ZAPF = new Map([['✓', [0x33, 755]], ['✔', [0x34, 846]], ['✕', [0x35, 762]], ['✖', [0x36, 761]], ['✗', [0x37, 571]], ['✘', [0x38, 677]],
  ['★', [0x48, 816]], ['●', [0x6c, 791]], ['■', [0x6e, 761]], ['▲', [0x73, 892]], ['▼', [0x74, 892]], ['◆', [0x75, 788]]]);
const PDF_EQUIV = {
  '✅': '✔', '☑': '✔', '✔': '✔', '❌': '✘', '❎': '✘', '⭐': '★', '🟢': '●', '🔴': '●', '🟠': '●', '🔵': '●', '▪': '■', '▫': '□',
  '➡': '→', '⬅': '←', '⟶': '→', '⟵': '←', '➜': '→', '➔': '→', '↦': '→', '⟹': '⇒', '⟸': '⇐', '⟺': '⇔', '↗': '↑', '↘': '↓',
  '≃': '≈', '⩽': '≤', '⩾': '≥', '≦': '≤', '≧': '≥', 'μ': 'µ', '⚠': '(!)', '‐': '-', '‑': '-', '□': '[ ]',
  ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', '\t': '    ',
};

const PDF_PAGE = { w: 595.28, h: 841.89, g: 54, haut: 58, bas: 64 };
const PDF_COUL = { ink: '#1c1917', ink2: '#3f3a36', muted: '#78716c', line: '#d6d3d1', mark: '#fde68a', fond: '#f5f5f4', lien: '#1d4ed8' };

const pdfNum = (n) => String(Math.round(n * 100) / 100);
const pdfRgb = (hex) => {
  const h = String(hex || '#000').replace('#', '');
  const v = h.length === 3 ? h.split('').map(x => x + x).join('') : h.padEnd(6, '0');
  return [0, 2, 4].map(i => pdfNum(parseInt(v.slice(i, i + 2), 16) / 255 || 0)).join(' ');
};
const pdfEchapper = (s) => s.replace(/[\\()]/g, m => '\\' + m).replace(/[^\x20-\x7e]/g, ch => '\\' + ch.charCodeAt(0).toString(8).padStart(3, '0'));

// Glyphe d'un caractère : [police, code, largeur pour 1000]
const pdfGlyphe = (ch, f) => {
  const cp = ch.codePointAt(0);
  let code = null;
  if ((cp >= 32 && cp < 127) || (cp >= 160 && cp < 256)) code = cp;
  else { const i = PDF_W80.indexOf(ch); if (i >= 0) code = PDF_W80C[i]; }
  if (code !== null) return [f, code, f === 'C' ? 600 : PDF_LARG[f === 'B' || f === 'BI' ? 'B' : 'R'][code - 32]];
  if (PDF_SYM.has(ch)) { const [c, w] = PDF_SYM.get(ch); return ['S', c, w]; }
  if (PDF_ZAPF.has(ch)) { const [c, w] = PDF_ZAPF.get(ch); return ['Z', c, w]; }
  return null;
};
const pdfGlyphes = (texte, f, taille) => {
  const out = [];
  let s = '';
  for (const ch of String(texte)) {
    if (/[​-‍︎️]/.test(ch)) continue;
    s += PDF_EQUIV[ch] !== undefined ? PDF_EQUIV[ch] : ch;
  }
  for (const ch of s) {
    let g = pdfGlyphe(ch, f);
    if (!g) {
      const base = ch.normalize('NFD')[0];
      if (base !== ch) g = pdfGlyphe(base, f);
      if (!g) { if (/\p{Extended_Pictographic}/u.test(ch)) continue; g = pdfGlyphe('?', f); }
    }
    out.push([g[0], g[1], g[2] * taille / 1000]);
  }
  return out;
};

// Texte en ligne → morceaux stylés (mêmes règles que l'affichage des fiches)
const pdfRuns = (texte, st = {}) => {
  const out = [];
  let reste = String(texte || '');
  while (reste) {
    const m = reste.match(RE_INLINE);
    if (!m) { out.push({ ...st, t: reste }); break; }
    if (m.index) out.push({ ...st, t: reste.slice(0, m.index) });
    if (m[2] || m[3]) out.push(...pdfRuns(m[2] || m[3], { ...st, b: true }));
    else if (m[4]) out.push(...pdfRuns(m[4], { ...st, mark: true }));
    else if (m[5]) out.push({ ...st, code: true, t: m[5] });
    else if (m[6]) out.push(...pdfRuns(m[6], { ...st, i: true }));
    else if (m[7]) out.push({ ...st, lien: true, t: m[7] });
    reste = reste.slice(m.index + m[0].length);
  }
  return out;
};
const pdfPolice = (st) => (st.code ? 'C' : st.b && st.i ? 'BI' : st.b ? 'B' : st.i ? 'I' : 'R');

// Mots (séparés par des espaces), en lignes dures (retours à la ligne du texte)
const pdfMots = (runs, taille) => {
  const lignes = [[]];
  let mot = null, espace = null;
  const finir = () => { if (mot) { lignes[lignes.length - 1].push(mot); mot = null; } };
  runs.forEach(st => {
    const tz = st.code ? taille * 0.9 : taille;
    String(st.t).split(/(\n| +)/).forEach(p => {
      if (!p) return;
      if (p === '\n') { finir(); lignes.push([]); espace = null; return; }
      if (/^ +$/.test(p)) { finir(); espace = st; return; }
      if (!mot) { mot = { mc: [], w: 0, esp: espace }; espace = null; }
      const g = pdfGlyphes(p, pdfPolice(st), tz);
      const w = g.reduce((s, x) => s + x[2], 0);
      mot.mc.push({ st, tz, g, w });
      mot.w += w;
    });
  });
  finir();
  return lignes;
};

// Coupe un mot trop long pour la largeur disponible
const pdfCouper = (mot, largeur) => {
  const out = [];
  let cur = { mc: [], w: 0, esp: mot.esp };
  mot.mc.forEach(mc => {
    let part = { ...mc, g: [], w: 0 };
    mc.g.forEach(gl => {
      if (cur.w + part.w + gl[2] > largeur && (cur.w + part.w) > 0) {
        if (part.g.length) { cur.mc.push(part); cur.w += part.w; }
        out.push(cur);
        cur = { mc: [], w: 0, esp: null };
        part = { ...mc, g: [], w: 0 };
      }
      part.g.push(gl); part.w += gl[2];
    });
    if (part.g.length) { cur.mc.push(part); cur.w += part.w; }
  });
  if (cur.mc.length) out.push(cur);
  return out;
};

const pdfLignes = (dures, largeur, taille) => {
  const out = [];
  const esp = taille * 0.278;
  dures.forEach(mots => {
    let ligne = [], w = 0;
    const pousser = () => { out.push({ mots: ligne, w }); ligne = []; w = 0; };
    mots.forEach(m => {
      if (m.w > largeur) {
        if (ligne.length) pousser();
        const bouts = pdfCouper(m, largeur);
        bouts.forEach((x, i) => { if (i < bouts.length - 1) out.push({ mots: [x], w: x.w }); else { ligne = [x]; w = x.w; } });
        return;
      }
      const ajout = (ligne.length ? esp : 0) + m.w;
      if (ligne.length && w + ajout > largeur) { pousser(); ligne = [m]; w = m.w; } else { ligne.push(m); w += ajout; }
    });
    if (ligne.length || !mots.length) pousser();
  });
  return out;
};

const pdfFiches = (fiches, ressources) => {
  const P = PDF_PAGE;
  const pages = [];
  let pg = null, y = 0, titreCourant = '';
  const decors = [];
  const Y = (v) => pdfNum(P.h - v);

  const nouvellePage = () => { pg = { fonds: [], ops: [], titre: titreCourant }; pages.push(pg); y = P.haut; };
  const rect = (dest, x, yh, w, h, coul) => dest.push(`${pdfRgb(coul)} rg ${pdfNum(x)} ${Y(yh + h)} ${pdfNum(w)} ${pdfNum(h)} re f`);
  const trait = (x1, y1, x2, y2, ep, coul) => pg.ops.push(`${pdfRgb(coul)} RG ${pdfNum(ep)} w ${pdfNum(x1)} ${Y(y1)} m ${pdfNum(x2)} ${Y(y2)} l S`);
  const glyphesOps = (g, x, base, taille, coul) => {
    let cx = x, i = 0;
    while (i < g.length) {
      const f = g[i][0];
      let s = '', w = 0;
      while (i < g.length && g[i][0] === f) { s += String.fromCharCode(g[i][1]); w += g[i][2]; i++; }
      const fn = { R: 'F1', B: 'F2', I: 'F3', BI: 'F4', C: 'F5', S: 'F6', Z: 'F7' }[f];
      pg.ops.push(`BT ${pdfRgb(coul)} rg /${fn} ${pdfNum(taille)} Tf ${pdfNum(cx)} ${Y(base)} Td (${pdfEchapper(s)}) Tj ET`);
      cx += w;
    }
    return cx - x;
  };
  const texteSimple = (t, f, taille, x, base, coul) => glyphesOps(pdfGlyphes(t, f, taille), x, base, taille, coul);

  // Décors des blocs (citation, code) dessinés sur chaque tranche de hauteur occupée
  const peindre = (h) => decors.forEach(d => {
    if (d.fond) rect(pg.fonds, d.x, y, d.w, h, d.fond);
    if (d.barre) rect(pg.fonds, d.x, y, 2.5, h, d.barre);
  });
  const tranche = (h) => { if (y + h > P.h - P.bas) nouvellePage(); peindre(h); const haut = y; y += h; return haut; };
  const ecart = (h) => { if (y + h > P.h - P.bas) { y = P.h - P.bas; return; } peindre(h); y += h; };
  const besoin = (h) => { if (y + h > P.h - P.bas) nouvellePage(); };

  const dessinerLigne = (l, x, base, taille, coul) => {
    let cx = x;
    const esp = taille * 0.278;
    l.mots.forEach((m, i) => {
      if (i) {
        const avant = l.mots[i - 1].mc[l.mots[i - 1].mc.length - 1];
        if (m.esp && m.esp.mark && avant.st.mark && m.mc[0].st.mark) rect(pg.fonds, cx, base - taille * 0.82, esp, taille * 1.08, PDF_COUL.mark);
        cx += esp;
      }
      m.mc.forEach(mc => {
        if (mc.st.mark) rect(pg.fonds, cx - (i || mc !== m.mc[0] ? 0 : 1), base - taille * 0.82, mc.w + 1, taille * 1.08, PDF_COUL.mark);
        if (mc.st.code) rect(pg.fonds, cx - 1.5, base - taille * 0.8, mc.w + 3, taille * 1.06, '#ebe9e7');
        const c = mc.st.lien ? PDF_COUL.lien : (mc.st.b && coul === PDF_COUL.ink2 ? PDF_COUL.ink : coul);
        glyphesOps(mc.g, cx, base, mc.tz, c);
        if (mc.st.lien) trait(cx, base + 1.4, cx + mc.w, base + 1.4, 0.5, PDF_COUL.lien);
        cx += mc.w;
      });
    });
  };

  // Paragraphe : renvoie la ligne de base de la première ligne via premier()
  const texte = (runs, x, largeur, o = {}) => {
    const taille = o.taille || 10.5;
    const L = o.L || taille * 1.45;
    const lignes = pdfLignes(pdfMots(runs, taille), largeur, taille);
    lignes.forEach((l, i) => {
      const haut = tranche(L);
      const base = haut + (L - taille) / 2 + taille * 0.78;
      if (i === 0 && o.premier) o.premier(base);
      dessinerLigne(l, x, base, taille, o.coul || PDF_COUL.ink2);
    });
  };

  const liste = (items, ordonnee, x, largeur, o, niveau = 0) => {
    const ind = 15;
    items.forEach((it, k) => {
      texte(pdfRuns(it.v), x + ind, largeur - ind, {
        ...o,
        premier: (base) => {
          if (it.coche !== null) {
            const c = 7.2, cx = x + 3.5, cy = base - c + 0.6;
            pg.ops.push(`${pdfRgb(PDF_COUL.muted)} RG 0.7 w ${pdfNum(cx)} ${Y(cy + c)} ${pdfNum(c)} ${pdfNum(c)} re S`);
            if (it.coche) pg.ops.push(`${pdfRgb(PDF_COUL.ink)} RG 1.2 w 1 J 1 j ${pdfNum(cx + 1.6)} ${Y(cy + c * 0.52)} m ${pdfNum(cx + c * 0.42)} ${Y(cy + c - 1.6)} l ${pdfNum(cx + c - 1.3)} ${Y(cy + 1.4)} l S 0 J 0 j`);
          } else if (ordonnee) {
            const lib = `${k + 1}.`;
            const w = pdfGlyphes(lib, 'R', 10.5).reduce((s, g) => s + g[2], 0);
            texteSimple(lib, 'R', 10.5, x + ind - 4 - w, base, PDF_COUL.muted);
          } else {
            texteSimple(niveau ? '–' : '•', 'R', 10.5, x + 4, base, PDF_COUL.muted);
          }
        },
      });
      if (it.sous.length) liste(it.sous, false, x + ind, largeur - ind, o, niveau + 1);
      if (k < items.length - 1) ecart(2.5);
    });
  };

  const tableau = (b, x, largeur) => {
    const taille = 9.5, L = 12.8, pad = 4.5;
    const n = Math.max(1, b.tete.length);
    const lignesTab = [b.tete, ...b.rows].map((r, ri) => Array.from({ length: n }, (_, j) => pdfMots(pdfRuns(r[j] || '', ri ? {} : { b: true }), taille)));
    const esp = taille * 0.278;
    const nat = Array(n).fill(0), min = Array(n).fill(24);
    lignesTab.forEach(r => r.forEach((dures, j) => dures.forEach(mots => {
      const w = mots.reduce((s, m, i) => s + m.w + (i ? esp : 0), 0);
      nat[j] = Math.max(nat[j], w + 2 * pad);
      mots.forEach(m => { min[j] = Math.max(min[j], Math.min(m.w + 2 * pad, largeur / n)); });
    })));
    let larg;
    const totNat = nat.reduce((s, v) => s + v, 0), totMin = min.reduce((s, v) => s + v, 0);
    if (totNat <= largeur) larg = nat.map(v => v + (largeur - totNat) * (v / totNat));
    else if (totMin >= largeur) larg = min.map(v => v * largeur / totMin);
    else { const reste = largeur - totMin, surplus = totNat - totMin; larg = min.map((v, j) => v + reste * ((nat[j] - min[j]) / surplus)); }
    const cellules = lignesTab.map(r => r.map((dures, j) => pdfLignes(dures, larg[j] - 2 * pad, taille)));
    const hauteur = (cells) => Math.max(1, ...cells.map(c => c.length)) * L + 2 * pad;
    const ligneTab = (cells, tete) => {
      const h = hauteur(cells);
      if (y + h > P.h - P.bas) { nouvellePage(); if (!tete) ligneTab(cellules[0], true); }
      const haut = y;
      if (tete) rect(pg.fonds, x, haut, largeur, h, PDF_COUL.fond);
      let cx = x;
      cells.forEach((lignes, j) => {
        lignes.forEach((l, i) => dessinerLigne(l, cx + pad, haut + pad + i * L + (L - taille) / 2 + taille * 0.78, taille, tete ? PDF_COUL.ink : PDF_COUL.ink2));
        cx += larg[j];
      });
      trait(x, haut, x + largeur, haut, 0.6, PDF_COUL.line);
      trait(x, haut + h, x + largeur, haut + h, 0.6, PDF_COUL.line);
      let vx = x;
      [0, ...larg].forEach(w => { vx += w; trait(vx, haut, vx, haut + h, 0.6, PDF_COUL.line); });
      y += h;
    };
    cellules.forEach((cells, i) => ligneTab(cells, i === 0));
  };

  const code = (v, x, largeur) => {
    const taille = 8.8, L = 12, pad = 7;
    const parLigne = Math.max(10, Math.floor((largeur - 2 * pad) / (taille * 0.6)));
    const lignes = String(v).replace(/\t/g, '    ').split('\n').flatMap(l => {
      if (!l) return [''];
      const out = [];
      for (let i = 0; i < l.length; i += parLigne) out.push(l.slice(i, i + parLigne));
      return out;
    });
    besoin(pad + L);
    decors.push({ x, w: largeur, fond: PDF_COUL.fond });
    ecart(pad);
    lignes.forEach(l => {
      const haut = tranche(L);
      texteSimple(l, 'C', taille, x + pad, haut + (L - taille) / 2 + taille * 0.78, PDF_COUL.ink);
    });
    ecart(pad);
    decors.pop();
  };

  const blocs = (liste_, x, largeur, coul) => {
    liste_.forEach((b, i) => {
      if (i) ecart(b.t === 'h' ? 0 : 6);
      switch (b.t) {
        case 'h': {
          const taille = b.n === 1 ? 14 : b.n === 2 ? 12 : 10.8;
          if (i) ecart(b.n === 1 ? 12 : 9);
          besoin(taille * 1.4 + 3 * 15);
          texte(pdfRuns(b.v, { b: true }), x, largeur, { taille, L: taille * 1.3, coul: PDF_COUL.ink });
          if (b.n === 1) { ecart(2); trait(x, y, x + largeur, y, 0.6, PDF_COUL.line); }
          ecart(b.n === 1 ? 6 : 3);
          break;
        }
        case 'hr': besoin(14); ecart(7); trait(x, y, x + largeur, y, 0.6, PDF_COUL.line); ecart(7); break;
        case 'code': code(b.v, x, largeur); break;
        case 'quote':
          besoin(30);
          decors.push({ x, w: largeur, fond: PDF_COUL.fond, barre: PDF_COUL.ink });
          ecart(7);
          blocs(b.v, x + 13, largeur - 22, PDF_COUL.ink2);
          ecart(7);
          decors.pop();
          break;
        case 'table': tableau(b, x, largeur); break;
        case 'ul': case 'ol': liste(b.items, b.t === 'ol', x, largeur, { coul }); break;
        default: texte(pdfRuns(b.v), x, largeur, { coul });
      }
    });
  };

  const largeur = P.w - 2 * P.g;
  fiches.forEach(f => {
    titreCourant = f.titre || '';
    nouvellePage();
    texte(pdfRuns(f.titre || 'Fiche', { b: true }), P.g, largeur, { taille: 18, L: 22, coul: PDF_COUL.ink });
    const info = infoMatiere(ressources, f.matiere);
    const meta = [f.matiere ? info.nom : '', f.modifieLe ? dateCourte(new Date(f.modifieLe)) : ''].filter(Boolean).join(' · ');
    if (meta) {
      ecart(2);
      const haut = tranche(14);
      let mx = P.g;
      if (f.matiere) { rect(pg.fonds, mx, haut + 3.2, 7, 7, info.couleur || PDF_COUL.muted); mx += 11; }
      texteSimple(meta, 'R', 9, mx, haut + 10.2, PDF_COUL.muted);
    }
    ecart(8);
    trait(P.g, y, P.g + largeur, y, 1.2, PDF_COUL.ink);
    ecart(16);
    blocs(analyserBlocs(f.contenu), P.g, largeur, PDF_COUL.ink2);
  });

  // Pieds de page
  pages.forEach((p, i) => {
    pg = p;
    const num = `${i + 1} / ${pages.length}`;
    const wNum = pdfGlyphes(num, 'R', 8).reduce((s, g) => s + g[2], 0);
    texteSimple(num, 'R', 8, P.w - P.g - wNum, P.h - 34, PDF_COUL.muted);
    const largeurDe = (s) => pdfGlyphes(s, 'R', 8).reduce((s2, g) => s2 + g[2], 0);
    const max = largeur - wNum - 24;
    let t = p.titre;
    if (largeurDe(t) > max) { while (t.length > 1 && largeurDe(`${t}…`) > max) t = t.slice(0, -1); t = `${t.trimEnd()}…`; }
    texteSimple(t, 'R', 8, P.g, P.h - 34, PDF_COUL.muted);
  });

  // Assemblage
  const objets = [];
  const ajouter = (s) => { objets.push(s); return objets.length; };
  ajouter('<< /Type /Catalog /Pages 2 0 R >>');
  ajouter('');
  const polices = ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique', 'Courier']
    .map(nom => ajouter(`<< /Type /Font /Subtype /Type1 /BaseFont /${nom} /Encoding /WinAnsiEncoding >>`));
  polices.push(ajouter('<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>'));
  polices.push(ajouter('<< /Type /Font /Subtype /Type1 /BaseFont /ZapfDingbats >>'));
  const res = `<< /Font << ${polices.map((n, i) => `/F${i + 1} ${n} 0 R`).join(' ')} >> >>`;
  const kids = pages.map(p => {
    const flux = [...p.fonds, ...p.ops].join('\n');
    const c = ajouter(`<< /Length ${flux.length} >>\nstream\n${flux}\nendstream`);
    return ajouter(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${P.w} ${P.h}] /Resources ${res} /Contents ${c} 0 R >>`);
  });
  objets[1] = `<< /Type /Pages /Kids [${kids.map(k => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
  const titreDoc = fiches.length === 1 ? (fiches[0].titre || 'Fiche') : 'Fiches';
  const hex = '<FEFF' + [...titreDoc].map(ch => {
    const cp = ch.codePointAt(0);
    if (cp < 0x10000) return cp.toString(16).padStart(4, '0');
    const v = cp - 0x10000;
    return (0xd800 + (v >> 10)).toString(16) + (0xdc00 + (v & 0x3ff)).toString(16);
  }).join('').toUpperCase() + '>';
  const info = ajouter(`<< /Title ${hex} /Producer (Etudes) >>`);
  let out = '%PDF-1.4\n%âãÏÓ\n';
  const offsets = objets.map((o, i) => { const off = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return off; });
  const xref = out.length;
  out += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const octets = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) octets[i] = out.charCodeAt(i) & 0xff;
  return octets;
};

const estIOS = () => typeof navigator !== 'undefined'
  && (/iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

// Sur iPhone : PDF ouvert dans la feuille de partage (Imprimer, Enregistrer dans Fichiers…)
const partagerFichesPdf = (fiches, ressources) => {
  const octets = pdfFiches(fiches, ressources);
  const nom = `${fiches.length === 1 ? nomFichier(fiches[0].titre) : 'fiches'}.pdf`;
  const fichier = new File([octets], nom, { type: 'application/pdf' });
  const secours = () => {
    const url = URL.createObjectURL(fichier);
    const a = document.createElement('a');
    a.href = url; a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    navigator.share({ files: [fichier] }).catch(e => { if (!e || e.name !== 'AbortError') secours(); });
  } else secours();
};

