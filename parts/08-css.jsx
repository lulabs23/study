
// ============================================================
// FEUILLE DE STYLE — variables et classes f-* reprises de Finances
// ============================================================

const APP_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400&display=swap');

:root {
  --bg: #fafaf9; --side: #f5f5f4; --surface: #ffffff; --surface-2: #fafaf9;
  --line: #e7e5e4; --line-soft: #f0eeec; --line-strong: #d6d3d1;
  --ink: #1c1917; --ink-2: #44403c; --ink-3: #57534e; --muted: #78716c; --faint: #a8a29e;
  --hover: #f5f5f4; --hover-2: #ecebe9; --seg: #ecebe9; --seg-on: #ffffff;
  --pos: #047857; --neg: #be123c; --warn: #b45309;
  --warn-bg: #fef3c7; --warn-ink: #92400e; --ok-bg: #d1fae5; --ok-ink: #065f46; --n-bg: #f0eeec; --n-ink: #57534e;
  --neg-bg: #ffe4e6; --neg-ink: #9f1239; --mark: rgba(252, 211, 77, 0.55);
  --m-ok: #059669; --m-wait: #f59e0b; --m-wait-2: #d97706;
  --primary: #1c1917; --primary-h: #292524; --on-primary: #fafaf9;
  --overlay: rgba(28, 25, 23, 0.36); --shadow: 0 16px 40px rgba(28, 25, 23, 0.14);
}
html.dark {
  color-scheme: dark;
  --bg: #1c1917; --side: #181513; --surface: #262220; --surface-2: #211d1b;
  --line: #3d3835; --line-soft: #322e2b; --line-strong: #57534e;
  --ink: #fafaf9; --ink-2: #e7e5e4; --ink-3: #d6d3d1; --muted: #a8a29e; --faint: #78716c;
  --hover: #2f2a27; --hover-2: #36312e; --seg: #171412; --seg-on: #36312e;
  --pos: #6ee7b7; --neg: #fda4af; --warn: #fcd34d;
  --warn-bg: rgba(180, 83, 9, 0.24); --warn-ink: #fde68a; --ok-bg: rgba(5, 150, 105, 0.24); --ok-ink: #a7f3d0; --n-bg: #36312e; --n-ink: #d6d3d1;
  --neg-bg: rgba(190, 18, 60, 0.24); --neg-ink: #fecdd3; --mark: rgba(252, 211, 77, 0.28);
  --m-ok: #10b981; --m-wait: #f59e0b; --m-wait-2: #f59e0b;
  --primary: #fafaf9; --primary-h: #e7e5e4; --on-primary: #1c1917;
  --overlay: rgba(0, 0, 0, 0.6); --shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
}

*, *::before, *::after { box-sizing: border-box; }
body, html { margin: 0; font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: var(--bg); }
.f-app { min-height: 100vh; color: var(--ink); font-size: 13px; line-height: 1.45; -webkit-font-smoothing: antialiased; font-feature-settings: 'cv11' 1; }
.f-app button { cursor: pointer; font-family: inherit; }
.f-app button:disabled { cursor: not-allowed; }
.f-app h1, .f-app h2, .f-app h3, .f-app h4, .f-app p { margin: 0; }
.f-app :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.f-num { font-variant-numeric: tabular-nums; }
.f-mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }

/* Utilitaires */
.flex { display: flex; } .grid { display: grid; } .relative { position: relative; }
.flex-col { flex-direction: column; } .flex-wrap { flex-wrap: wrap; } .flex-1 { flex: 1 1 0%; }
.items-center { align-items: center; } .items-end { align-items: flex-end; } .items-baseline { align-items: baseline; } .self-start { align-self: flex-start; }
.justify-between { justify-content: space-between; } .justify-end { justify-content: flex-end; } .justify-center { justify-content: center; }
.gap-1 { gap: 4px; } .gap-2 { gap: 8px; } .gap-3 { gap: 12px; } .gap-4 { gap: 16px; } .gap-6 { gap: 24px; }
.min-w-0 { min-width: 0; } .shrink-0 { flex-shrink: 0; } .mt-auto { margin-top: auto; } .ml-auto { margin-left: auto; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.text-right { text-align: right; } .text-left { text-align: left; } .text-xs { font-size: 12px; }
.font-medium { font-weight: 500; } .font-semibold { font-weight: 600; } .overflow-hidden { overflow: hidden; }
.first-up::first-letter { text-transform: uppercase; }
.animate-spin { animation: f-spin 1s linear infinite; }
@keyframes f-spin { to { transform: rotate(360deg); } }
.t-ink { color: var(--ink); } .t-ink2 { color: var(--ink-2); } .t-ink3 { color: var(--ink-3); }
.t-muted { color: var(--muted); } .t-faint { color: var(--faint); }
.t-pos { color: var(--pos); } .t-neg { color: var(--neg); } .t-warn { color: var(--warn); }

/* Structure */
.f-shell { display: flex; min-height: 100vh; }
.f-side {
  position: sticky; top: 0; height: 100vh; width: 232px; flex: none; overflow-y: auto;
  display: flex; flex-direction: column; gap: 18px; padding: 16px 12px;
  background: var(--side); border-right: 1px solid var(--line);
}
.f-brand { padding: 4px 8px; }
.f-logo { flex: none; display: block; border-radius: 27%; }
html.dark .f-logo { box-shadow: 0 0 0 1px var(--line); }
.f-nav {
  display: flex; align-items: center; gap: 10px; width: 100%; height: 32px; padding: 0 10px; border: 0; border-radius: 6px;
  background: transparent; color: var(--ink-3); font-size: 13px; font-weight: 500; text-align: left; transition: background-color .12s, color .12s;
}
.f-nav:hover { background: var(--hover-2); color: var(--ink); }
.f-nav.on, .f-nav.on:hover { background: var(--line); color: var(--ink); }
.f-nav-sync { font-weight: 400; font-size: 12px; }
.f-ic16 { width: 16px; display: flex; justify-content: center; flex: none; }
.f-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; display: inline-block; }
.f-main { flex: 1; min-width: 0; padding: 24px 32px 56px; }
.f-wrap { max-width: 1180px; margin: 0 auto; }
.f-topbar {
  display: none; position: sticky; top: 0; z-index: 30; align-items: center; gap: 8px; min-height: 56px;
  padding: calc(6px + env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) 6px max(16px, env(safe-area-inset-left, 0px));
  background: var(--bg); border-bottom: 1px solid var(--line);
}
.f-bottom {
  display: none; position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; gap: 0;
  padding: 6px max(4px, env(safe-area-inset-right, 0px)) calc(6px + env(safe-area-inset-bottom, 0px)) max(4px, env(safe-area-inset-left, 0px));
  background: var(--bg); border-top: 1px solid var(--line);
}
.f-tb {
  flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  height: 60px; padding: 0; border: 0; border-radius: 14px; background: transparent; color: var(--ink-3);
  font-size: clamp(8.5px, 2.6vw, 12px); font-weight: 500; letter-spacing: -0.02em; line-height: 1.1;
}
.f-tb.on { background: var(--primary); color: var(--on-primary); }
.f-tb-l { display: none; max-width: 100%; overflow: hidden; white-space: nowrap; }
@media (min-width: 640px) { .f-tb { height: 64px; } .f-tb-l { display: block; } }
@media (max-width: 1023px) {
  .f-side, .only-desk, .only-desk-i { display: none !important; }
  .f-topbar, .f-bottom { display: flex; }
  .f-main { padding: 16px max(16px, env(safe-area-inset-right, 0px)) calc(112px + env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px)); }
}
.f-ibtn-lg { width: 40px; height: 40px; border-radius: 10px; }
.f-add { background: var(--primary); color: var(--on-primary); }
.f-add:hover { background: var(--primary-h); color: var(--on-primary); }
.f-toast {
  position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(92px + env(safe-area-inset-bottom, 0px)); z-index: 70;
  max-width: calc(100vw - 32px); padding: 9px 14px; border-radius: 8px; background: var(--primary); color: var(--on-primary);
  font-weight: 500; box-shadow: var(--shadow); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
@media (min-width: 1024px) { .f-toast { bottom: 24px; } }

/* En-têtes et panneaux */
.f-page-h { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; min-height: 36px; }
.f-page-h h1 { font-size: 20px; font-weight: 600; letter-spacing: -0.01em; color: var(--ink); }
.f-panel { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; }
.f-ph { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 10px 16px; border-bottom: 1px solid var(--line); }
.f-ph h2 { font-size: 13px; font-weight: 600; color: var(--ink); }
.f-strip { display: grid; gap: 1px; background: var(--line); }
.f-kpi { display: flex; flex-direction: column; gap: 4px; padding: 16px 18px; background: var(--surface); min-width: 0; border: 0; text-align: left; font: inherit; color: inherit; }
.f-kpi-btn { transition: background-color .12s; }
.f-kpi-btn:hover { background: var(--surface-2); }
.f-kpi-l { display: inline-flex; align-items: center; gap: 8px; color: var(--ink-3); }
.f-kpi-v { font-size: 22px; font-weight: 600; letter-spacing: -0.01em; color: var(--ink); line-height: 1.25; }
.f-kpi-v.t-faint { color: var(--faint); } .f-kpi-v.t-warn { color: var(--warn); } .f-kpi-v.t-neg { color: var(--neg); }
.f-kpi-s { font-size: 12px; color: var(--muted); }
.f-group-h {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2px 12px;
  padding: 9px 16px; background: var(--surface-2); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line-soft);
}
.f-toolbar + div > .f-group-h, .f-toolbar + .f-vide { border-top: 0; }
.f-line, .f-app .f-line { border-top: 1px solid var(--line-soft); }
a.f-btn, a.f-ibtn, a.f-row { text-decoration: none; }
.f-row { transition: background-color .12s; }
.f-row:hover { background: var(--surface-2); }
.f-sec-h { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 30px; margin-bottom: 6px; }
.f-sec-h h4 { font-size: 13px; font-weight: 600; color: var(--ink); }
.f-box { border: 1px solid var(--line); border-radius: 8px; padding: 0 14px; background: var(--surface); }
.f-ln { display: flex; align-items: center; gap: 12px; min-height: 46px; width: 100%; padding: 6px 0; }
.f-ln-btn { border: 0; background: transparent; font: inherit; color: inherit; text-align: left; }
.f-ln-btn:hover { opacity: .7; }
.f-ln + .f-ln, .f-box > * + * { border-top: 1px solid var(--line-soft); }
.f-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px; border-bottom: 1px solid var(--line); }
@media (min-width: 768px) { .f-toolbar { padding: 12px 16px; } .f-toolbar select { max-width: 320px; } }
.f-vide { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 40px 16px; color: var(--muted); text-align: center; }
.f-grid2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
@media (min-width: 560px) { .f-grid2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.f-grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }

/* Boutons */
.f-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px;
  border: 1px solid var(--line-strong); border-radius: 6px; background: var(--surface); color: var(--ink);
  font-size: 13px; font-weight: 500; white-space: nowrap; transition: background-color .12s, border-color .12s, color .12s, opacity .12s;
}
.f-btn:hover { background: var(--hover); }
.f-btn:disabled { opacity: .45; }
.f-btn-p { background: var(--primary); border-color: var(--primary); color: var(--on-primary); }
.f-btn-p:hover { background: var(--primary-h); border-color: var(--primary-h); }
.f-btn-g { background: transparent; border-color: transparent; color: var(--ink-3); padding: 0 8px; }
.f-btn-g:hover { background: var(--hover); color: var(--ink); }
.f-btn-d { background: #be123c; border-color: #be123c; color: #fff; }
.f-btn-d:hover { background: #9f1239; border-color: #9f1239; }
.f-btn-sm { height: 28px; padding: 0 10px; font-size: 12.5px; }
.f-btn-lg { height: 38px; padding: 0 16px; font-size: 14px; min-width: 132px; }
.f-btn-icon { width: 34px; padding: 0; flex: none; }
.f-ibtn {
  display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex: none; padding: 0;
  border: 0; border-radius: 6px; background: transparent; color: var(--muted); transition: background-color .12s, color .12s;
}
.f-ibtn:hover { background: var(--hover-2); color: var(--ink); }
.f-ibtn:disabled { opacity: .35; background: transparent; }
.f-ibtn.danger:hover { color: var(--neg); }
.f-ibtn-bd { width: 32px; height: 32px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); }
.f-ibtn-on, .f-ibtn-on:hover { background: var(--seg); color: var(--ink); }
.f-eye { position: absolute; right: 4px; }
.f-chip {
  display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border: 1px solid var(--line);
  border-radius: 6px; background: var(--surface); color: var(--ink); font-size: 12.5px; font-weight: 500; white-space: nowrap;
  transition: border-color .12s, background-color .12s;
}
.f-chip:hover { border-color: var(--line-strong); background: var(--hover); }
.f-switch { position: relative; width: 36px; height: 20px; flex: none; border: 0; border-radius: 10px; padding: 0; background: var(--line-strong); transition: background-color .15s; }
.f-switch > span { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(28, 25, 23, 0.25); transition: transform .15s; }
.f-switch.on { background: var(--primary); }
.f-switch.on > span { transform: translateX(16px); background: var(--on-primary); }
.f-lien { font-size: 12.5px; color: var(--ink-3); text-decoration: underline; text-underline-offset: 2px; }
.f-lien:hover { opacity: .7; }
.f-copy { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 8px; border: 0; border-radius: 6px; background: transparent; color: var(--ink-3); font-size: 12px; }
.f-copy:hover { background: var(--hover); }

/* Champs */
.f-fl { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.f-label { font-size: 12.5px; font-weight: 500; color: var(--ink-2); }
.f-field {
  width: 100%; height: 34px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: 6px;
  background: var(--surface); color: var(--ink); font: inherit; font-size: 13px; transition: border-color .12s, box-shadow .12s;
}
.f-field::placeholder { color: var(--faint); }
.f-field:focus { outline: none; border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); }
textarea.f-field { height: auto; padding: 8px 10px; line-height: 1.5; resize: vertical; }
.f-field-sm { height: 30px; padding: 0 8px; font-size: 12.5px; }
.f-select {
  appearance: none; -webkit-appearance: none; padding-right: 28px; text-overflow: ellipsis;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2378716c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 8px center; background-size: 14px;
}
.f-search { position: relative; display: flex; align-items: center; min-width: 0; }
.f-search > svg { position: absolute; left: 10px; color: var(--muted); pointer-events: none; }
.f-search > input { padding-left: 32px; }
.f-color { width: 34px; height: 30px; flex: none; padding: 2px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--surface); cursor: pointer; }
.f-inset { display: flex; flex-direction: column; gap: 14px; padding: 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-2); }
.f-drop {
  display: flex; align-items: center; justify-content: center; gap: 8px; height: 44px; border: 1px dashed var(--line-strong);
  border-radius: 8px; background: var(--surface); color: var(--ink-3); font-weight: 500; cursor: pointer; transition: border-color .12s, color .12s;
}
.f-drop:hover { border-color: var(--muted); color: var(--ink); }

/* Contrôle segmenté, onglets, badges */
.f-seg { display: inline-flex; gap: 2px; padding: 2px; border-radius: 7px; background: var(--seg); max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.f-seg::-webkit-scrollbar { display: none; }
.f-seg > button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex: none; height: 28px; padding: 0 10px;
  border: 0; border-radius: 5px; background: transparent; color: var(--ink-3); font-size: 12.5px; font-weight: 500; white-space: nowrap;
  transition: background-color .12s, color .12s;
}
.f-seg > button:hover { color: var(--ink); }
.f-seg > button.on { background: var(--seg-on); color: var(--ink); box-shadow: 0 1px 2px rgba(28, 25, 23, 0.08), 0 0 0 1px var(--line); }
.f-seg.f-seg-fill { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); width: 100%; }
.f-seg .ct { font-size: 11.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.f-tabs { display: flex; gap: 24px; overflow-x: auto; border-bottom: 1px solid var(--line); scrollbar-width: none; }
.f-tabs::-webkit-scrollbar { display: none; }
.f-tab { height: 40px; padding: 0 2px; margin-bottom: -1px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--ink-3); font-size: 13px; font-weight: 500; white-space: nowrap; }
.f-tab:hover { color: var(--ink); }
.f-tab.on { color: var(--ink); border-bottom-color: var(--ink); }
.f-badge { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 6px; border-radius: 4px; font-size: 11.5px; font-weight: 500; white-space: nowrap; flex: none; }
.f-b-wait { background: var(--warn-bg); color: var(--warn-ink); }
.f-b-ok { background: var(--ok-bg); color: var(--ok-ink); }
.f-b-n { background: var(--n-bg); color: var(--n-ink); }
.f-b-neg { background: var(--neg-bg); color: var(--neg-ink); }
.f-sq { display: inline-block; width: 8px; height: 8px; border-radius: 2px; flex: none; }
.f-cat { display: inline-flex; align-items: center; gap: 6px; color: var(--ink-3); white-space: nowrap; }
.f-group-h .f-cat { color: var(--ink); font-weight: 600; }
.f-track { display: block; height: 6px; border-radius: 3px; background: var(--line-soft); overflow: hidden; }
.f-track > span { display: block; height: 100%; border-radius: 3px; transition: width .3s; }

/* Fenêtres */
.f-overlay {
  position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 16px;
  background: var(--overlay); backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px);
}
.f-modal { display: flex; flex-direction: column; width: 100%; max-height: 90vh; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow); overflow: hidden; }
.m-sm { max-width: 448px; } .m-md { max-width: 576px; } .m-lg { max-width: 780px; } .m-xl { max-width: 1024px; }
.f-modal-h { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 12px 12px 20px; border-bottom: 1px solid var(--line); }
.f-modal-h h3 { font-size: 15px; font-weight: 600; color: var(--ink); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.f-modal-h h3::first-letter { text-transform: uppercase; }
.f-modal-b { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding: 20px; }
input[type="date"].f-field, input[type="time"].f-field { -webkit-appearance: none; appearance: none; display: block; width: 100%; min-width: 0; max-width: 100%; text-align: left; }
input[type="date"].f-field::-webkit-date-and-time-value, input[type="time"].f-field::-webkit-date-and-time-value { text-align: left; margin: 0; min-height: 1.4em; }
html[data-touch="1"] .f-overlay { overscroll-behavior: none; touch-action: none; }
html[data-touch="1"] .f-modal-b { touch-action: pan-y; }
.f-modal-f { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--line); background: var(--surface-2); }

/* Emploi du temps */
.edt-nav { display: flex; align-items: center; gap: 4px; }
.edt-sem { height: 32px; width: 150px; padding: 0 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); color: var(--ink); font-size: 13px; font-weight: 600; }
.edt-sem:hover { background: var(--hover); }
.edt-outils { flex-wrap: nowrap !important; }
.edt-outils .edt-vide { visibility: hidden; pointer-events: none; }
.edt-cm { flex: 0 0 auto; font-size: 11.5px; font-weight: 650; letter-spacing: .02em; }
.edt-cm.off { background: var(--seg); color: var(--muted); text-decoration: line-through; }
@media (max-width: 760px) {
  .edt-outils { width: 100%; gap: 6px !important; }
  .edt-outils .edt-nav { flex: 1 1 auto; min-width: 0; }
  .edt-outils .edt-sem { flex: 1 1 auto; width: auto; min-width: 0; padding: 0 6px; }
  .edt-outils .edt-vide { display: none; }
  .edt-outils .f-seg { flex: 0 0 auto; }
  .edt-outils .f-seg > button { padding: 0 8px; }
  .edt-outils .edt-nav > .f-ibtn { width: 36px; }
}
.edt-sem-c { display: none; }
@media (max-width: 440px) {
  .edt-sem-l { display: none; }
  .edt-sem-c { display: inline; }
  .edt-outils { gap: 5px !important; }
  .edt-outils .edt-nav { gap: 3px; }
  .edt-outils .edt-sem { padding: 0 4px; font-size: 12.5px; }
  .edt-outils .f-seg > button { padding: 0 7px; }
  .edt-outils .edt-cm { width: 36px; }
}
.edt-days { display: grid; gap: 6px; }
.edt-day {
  display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 7px 0 6px; min-width: 0;
  border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--muted);
}
.edt-day-l { font-size: 11.5px; }
.edt-day b { font-size: 17px; font-weight: 600; color: var(--ink); line-height: 1.2; }
.edt-day.today .edt-day-l { color: var(--ink); font-weight: 600; }
.edt-day.today b { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
.edt-day.on { background: var(--primary); border-color: var(--primary); }
.edt-day.on b, .edt-day.on .edt-day-l { color: var(--on-primary); }
.edt-dots { display: flex; gap: 2px; height: 5px; }
.edt-dots i { width: 5px; height: 5px; border-radius: 2px; }
.edt-row {
  display: grid; grid-template-columns: 44px 3px minmax(0, 1fr); column-gap: 12px; width: 100%; padding: 11px 16px;
  border: 0; border-top: 1px solid var(--line-soft); background: transparent; color: inherit; font: inherit; text-align: left; transition: background-color .12s;
}
.f-ph + .edt-row, .edt-pause + .edt-row { border-top: 0; }
.edt-row:hover { background: var(--surface-2); }
.edt-row.exam { background: var(--warn-bg); }
.edt-row.exam:hover { background: var(--warn-bg); opacity: .9; }
.edt-h { display: flex; flex-direction: column; gap: 2px; padding-top: 1px; font-size: 12px; color: var(--muted); }
.edt-h b { font-size: 13.5px; font-weight: 600; color: var(--ink); }
.edt-row.now .edt-h b { color: var(--pos); }
.edt-bar { border-radius: 2px; background: var(--c); }
.edt-c { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.edt-t { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 14px; font-weight: 600; color: var(--ink); }
.edt-m { display: flex; flex-wrap: wrap; gap: 3px 14px; font-size: 12.5px; color: var(--ink-3); min-width: 0; }
.edt-m > span { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.edt-m svg { color: var(--faint); flex: none; }
.edt-pause { display: flex; align-items: center; gap: 10px; padding: 3px 16px 3px 72px; border-top: 1px dashed var(--line); color: var(--faint); font-size: 11.5px; }
.edt-wk { --hh: 46px; }
.edt-wh, .edt-wb { display: grid; grid-template-columns: 40px repeat(var(--cols), minmax(0, 1fr)); }
.edt-wh { border-bottom: 1px solid var(--line); background: var(--surface-2); }
.edt-wd {
  display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 4px; border: 0; border-left: 1px solid var(--line-soft);
  background: transparent; color: var(--muted); font-size: 12px;
}
.edt-wd b { display: inline-flex; align-items: center; justify-content: center; min-width: 24px; height: 24px; border-radius: 50%; font-size: 13px; font-weight: 600; color: var(--ink); }
.edt-wd.today b { background: var(--primary); color: var(--on-primary); }
.edt-wb { position: relative; }
.edt-axis { position: relative; }
.edt-axis span { position: absolute; right: 6px; transform: translateY(-50%); font-size: 10.5px; color: var(--faint); }
.edt-axis span:first-child { transform: translateY(2px); }
.edt-axis span:last-child { transform: translateY(-100%); }
.edt-col {
  position: relative; border-left: 1px solid var(--line-soft);
  background-image: repeating-linear-gradient(to bottom, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent var(--hh));
}
.edt-col.today { background-color: var(--surface-2); }
.edt-blk {
  position: absolute; display: flex; flex-direction: column; gap: 1px; padding: 4px 6px; overflow: hidden;
  border: 0; border-left: 3px solid var(--c); border-radius: 5px; background: var(--surface-2); color: var(--ink);
  background: color-mix(in srgb, var(--c) 17%, var(--surface)); font-size: 11px; line-height: 1.25; text-align: left;
}
.edt-blk:hover { filter: brightness(0.97); }
.edt-blk b { font-size: 11.5px; font-weight: 600; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.edt-blk span { color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.edt-blk.exam {
  border-left-color: var(--m-wait);
  background: repeating-linear-gradient(135deg, var(--warn-bg) 0 6px, var(--surface) 6px 12px);
}
.edt-now { position: absolute; left: 0; right: 0; height: 2px; background: var(--neg); z-index: 3; pointer-events: none; }
.edt-now::before { content: ''; position: absolute; left: -4px; top: -3px; width: 8px; height: 8px; border-radius: 50%; background: var(--neg); }
@media (max-width: 640px) {
  .edt-wh, .edt-wb { grid-template-columns: 28px repeat(var(--cols), minmax(0, 1fr)); }
  .edt-wd { flex-direction: column; gap: 0; padding: 6px 0; font-size: 10.5px; }
  .edt-wd b { min-width: 22px; height: 22px; font-size: 12px; }
  .edt-axis span { right: 3px; font-size: 9.5px; }
  .edt-blk { padding: 3px 3px 3px 4px; border-left-width: 2px; }
  .edt-blk b { font-size: 10px; -webkit-line-clamp: 3; }
  .edt-blk span { font-size: 9.5px; }
}
.edt-ex {
  display: grid; grid-template-columns: 8px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; width: 100%; min-height: 44px;
  padding: 6px 16px; border: 0; border-top: 1px solid var(--line-soft); background: transparent; color: inherit; font: inherit; text-align: left;
}
.f-ph + .edt-ex { border-top: 0; }
.edt-liens { display: flex; flex-wrap: wrap; gap: 8px; }

/* Notes */
.n-ue .f-ph h2 { line-height: 1.35; }
.n-moy { min-width: 44px; text-align: right; font-size: 15px; font-weight: 600; }
.n-bm { display: flex; gap: 14px; padding: 7px 16px; font-size: 12px; color: var(--muted); background: var(--surface-2); border-bottom: 1px solid var(--line-soft); }
.n-row {
  display: grid; grid-template-columns: 8px minmax(0, 1fr) 96px 48px 16px; align-items: center; column-gap: 12px; width: 100%;
  min-height: 54px; padding: 8px 16px; border: 0; background: transparent; color: inherit; font: inherit; text-align: left;
}
.n-lib { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.n-chev { transition: transform .15s; }
.n-chev.on { transform: rotate(180deg); }
@media (max-width: 520px) {
  .n-row { grid-template-columns: 8px minmax(0, 1fr) 46px 14px; column-gap: 10px; padding: 8px 12px; }
  .n-track { display: none; }
}
.n-evals { display: flex; flex-direction: column; padding: 0 16px 12px 36px; background: var(--surface-2); border-top: 1px solid var(--line-soft); }
.n-ev { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; column-gap: 12px; min-height: 48px; border-bottom: 1px solid var(--line-soft); }
.n-add {
  display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; margin-top: 10px; height: 30px; padding: 0 10px;
  border: 1px dashed var(--line-strong); border-radius: 6px; background: transparent; color: var(--ink-3); font-size: 12.5px; font-weight: 500;
}
.n-add:hover { border-color: var(--muted); color: var(--ink); }
@media (max-width: 520px) { .n-evals { padding-left: 30px; padding-right: 12px; } }

/* Maquette */
.mq-ue { display: grid; grid-template-columns: 96px minmax(0, 1fr) 72px 28px; gap: 10px; align-items: end; }
.n-sem { display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px; margin: -3px -8px; border: 0; border-radius: 7px; background: transparent; color: var(--muted); font: inherit; }
.n-sem:hover { background: var(--hover-2); color: var(--ink-3); }
.mq-del { margin-bottom: 3px; }
.mq-res { display: grid; grid-template-columns: minmax(0, 1fr) 72px 28px; gap: 8px; align-items: center; padding: 7px 0; }
.mq-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 0; margin-left: -8px; }
.mq-r { display: grid; grid-template-columns: 34px 92px minmax(0, 1fr) minmax(0, 170px) 28px; gap: 8px; align-items: center; padding: 7px 0; }
@media (max-width: 560px) {
  .mq-ue { grid-template-columns: repeat(2, minmax(0, 1fr)) 28px; }
  .mq-ue > :nth-child(2) { grid-column: 1 / -1; order: -1; }
  .mq-r { grid-template-columns: 34px 84px minmax(0, 1fr) 28px; }
  .mq-alias { grid-column: 2 / 4; }
}

/* Listes de fiches et de QCM */
.l-row {
  display: grid; grid-template-columns: minmax(0, 1fr) auto 16px; align-items: center; column-gap: 12px; width: 100%; min-height: 58px;
  padding: 8px 16px; border: 0; background: transparent; color: inherit; font: inherit; text-align: left;
}
.l-lib { display: flex; flex-direction: column; gap: 2px; min-width: 0; border: 0; background: transparent; padding: 0; color: inherit; font: inherit; }
.q-row { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto auto; align-items: center; column-gap: 12px; min-height: 60px; padding: 8px 10px 8px 16px; }
.q-play { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0 0 0 2px; border: 0; border-radius: 50%; background: var(--primary); color: var(--on-primary); }
.q-play:hover { background: var(--primary-h); }
.q-mini { display: block; height: 3px; margin-top: 4px; max-width: 160px; border-radius: 2px; background: var(--line-soft); overflow: hidden; }
.q-mini > span { display: block; height: 100%; background: var(--m-ok); border-radius: 2px; }

/* Séance de QCM */
.qs-maitrise { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-2); }
.qs-opts .f-ln { flex-wrap: wrap; row-gap: 6px; }
.qs-opts .f-seg { max-width: 100%; }
.qs-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.qs-chip { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink-3); font-size: 12px; }
.qs-chip span { color: var(--faint); }
.qs-chip.on { border-color: var(--ink); background: var(--primary); color: var(--on-primary); }
.qs-chip.on span { color: var(--on-primary); opacity: .7; }
.qs-chrono { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: var(--n-bg); color: var(--n-ink); }
.qs-chrono.urgent { background: var(--neg-bg); color: var(--neg-ink); }
.qs-grille { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 4px; }
.qs-case { width: 32px; height: 32px; border: 1px solid var(--line); border-radius: 7px; background: var(--surface); color: var(--muted); font-size: 12px; }
.qs-case.rep { background: var(--n-bg); color: var(--ink); }
.qs-case.on { border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); color: var(--ink); }
.qs-theme { display: grid; grid-template-columns: minmax(0, 40%) minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 8px 0; font-size: 13px; }
.qs-mark { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 18px; height: 18px; margin-top: 2px; border-radius: 50%; color: #fff; }
.qs-mark.ok { background: var(--m-ok); } .qs-mark.ko { background: #be123c; }
.qs-rep { display: inline-flex; align-items: flex-start; gap: 6px; padding-left: 26px; }
.qs-rep svg { margin-top: 3px; flex: none; }
.qz-score .ml-auto { display: inline-flex; align-items: center; gap: 4px; }

/* Flashcards */
.fc-boites { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-2); }
.fc-boite { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.fc-barre { display: flex; align-items: flex-end; width: 100%; max-width: 34px; height: 54px; border-radius: 5px; background: var(--line-soft); overflow: hidden; }
.fc-barre > span { display: block; width: 100%; background: var(--ink); border-radius: 5px; }
.fc-carte { display: flex; flex-direction: column; justify-content: center; gap: 16px; min-height: 260px; padding: 28px 22px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); text-align: center; box-shadow: 0 1px 2px rgba(28, 25, 23, .05); transition: border-color .15s; }
.fc-carte:hover { border-color: var(--line-strong); }
.fc-face { display: block; }
.fc-txt { font-size: 18px; font-weight: 600; line-height: 1.45; color: var(--ink); white-space: pre-wrap; }
.fc-verso .fc-txt { font-size: 16px; font-weight: 400; color: var(--ink-2); }
.fc-sep { display: block; height: 1px; margin: 0 auto; width: 60%; background: var(--line); }
.fc-notes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; width: 100%; }
.fc-note { height: 44px; border: 1px solid var(--line); border-radius: 9px; background: var(--surface); font-size: 14px; font-weight: 600; }
.fc-note.rate { color: var(--neg); } .fc-note.rate:hover { background: var(--neg-bg); }
.fc-note.difficile { color: var(--warn); } .fc-note.difficile:hover { background: var(--warn-bg); }
.fc-note.su { border-color: var(--m-ok); background: var(--m-ok); color: #fff; } .fc-note.su:hover { filter: brightness(1.05); }
.fc-edit { display: grid; grid-template-columns: 22px minmax(0, 1fr) minmax(0, 1fr) auto; align-items: start; gap: 8px; }
.fc-num { padding-top: 10px; text-align: right; }
@media (max-width: 640px) {
  .fc-edit { grid-template-columns: 18px minmax(0, 1fr) auto; }
  .fc-edit textarea:nth-of-type(2) { grid-column: 2; }
  .fc-carte { min-height: 220px; }
}

/* Fiches */
textarea.fe-zone { min-height: 46vh; padding: 12px; font-size: 14px; line-height: 1.6; resize: none; overflow: hidden; }
.fe-barre { position: sticky; top: -20px; z-index: 2; margin: -8px -20px 0; padding: 8px 20px; background: var(--surface); }
.fe-outils { flex-wrap: wrap; }
html[data-touch="1"] .fe .f-grid2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
html[data-touch="1"] .fe .f-label { display: none; }
html[data-touch="1"] .fe-barre { flex-wrap: nowrap; gap: 6px; }
html[data-touch="1"] .fe-outils { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; min-width: 0; }
html[data-touch="1"] .fe-outils::-webkit-scrollbar { display: none; }
html[data-touch="1"] .fe-tool { width: 36px !important; height: 36px !important; flex: none; }
html[data-touch="1"] textarea.fe-zone { min-height: calc(100dvh - 250px); padding: 12px 2px; border: 0; box-shadow: none; background: transparent; font-size: 16px !important; line-height: 1.55; }
html[data-touch="1"] .fe-apercu { min-height: calc(100dvh - 250px); }
.fe-apercu { min-height: 46vh; }
.fe-tool { width: 32px; height: 32px; color: var(--ink-3); }
.f-md { max-width: 74ch; font-size: 15px; line-height: 1.65; color: var(--ink-2); overflow-wrap: anywhere; }
.f-md > * + * { margin-top: 10px; }
.f-md h2 { margin-top: 26px; padding-bottom: 6px; border-bottom: 1px solid var(--line); font-size: 19px; font-weight: 600; letter-spacing: -0.01em; color: var(--ink); line-height: 1.3; }
.f-md h3 { margin-top: 22px; font-size: 16px; font-weight: 600; color: var(--ink); line-height: 1.35; }
.f-md h4 { margin-top: 16px; font-size: 14.5px; font-weight: 600; color: var(--ink); }
.f-md > :first-child { margin-top: 0; }
.f-md p { margin: 0; }
.f-md ul, .f-md ol { margin-bottom: 0; padding-left: 1.35em; }
.f-md li + li { margin-top: 4px; }
.f-md li > ul, .f-md li > ol { margin-top: 4px; }
.f-md li::marker { color: var(--faint); }
.f-md strong { font-weight: 600; color: var(--ink); }
.f-md mark { padding: 0 2px; border-radius: 2px; background: var(--mark); color: inherit; }
.f-md code { padding: 1px 5px; border-radius: 4px; background: var(--n-bg); color: var(--ink); font-family: 'JetBrains Mono', ui-monospace, Menlo, monospace; font-size: .86em; }
.f-md pre { padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-2); overflow-x: auto; }
.f-md pre code { padding: 0; background: none; }
.f-md blockquote { margin-left: 0; margin-right: 0; padding: 10px 14px; border-left: 3px solid var(--ink); border-radius: 0 8px 8px 0; background: var(--surface-2); color: var(--ink-2); }
.f-md blockquote > * + * { margin-top: 8px; }
.f-md hr { margin: 20px 0; border: 0; border-top: 1px solid var(--line); }
.f-md a { color: var(--ink); text-decoration: underline; text-underline-offset: 2px; }
.md-table { overflow-x: auto; border: 1px solid var(--line); border-radius: 8px; }
.md-table table { width: 100%; border-collapse: collapse; font-size: 13.5px; line-height: 1.45; }
.md-table th { background: var(--surface-2); color: var(--ink); font-weight: 600; text-align: left; }
.md-table th, .md-table td { padding: 7px 10px; border-bottom: 1px solid var(--line-soft); vertical-align: top; }
.md-table th + th, .md-table td + td { border-left: 1px solid var(--line-soft); }
.md-table tr:last-child td { border-bottom: 0; }
.md-check { display: flex; gap: 8px; margin-left: -1.35em; list-style: none; }
.md-box { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 16px; height: 16px; margin-top: 4px; border: 1.5px solid var(--line-strong); border-radius: 4px; }
.md-box.on { background: var(--ink); border-color: var(--ink); color: var(--on-primary); }
.md-cache { border-radius: 6px; cursor: pointer; transition: filter .15s, opacity .15s; }
.md-cache:not(.vu) { filter: blur(6px); opacity: .65; user-select: none; -webkit-user-select: none; }
.md-cache:not(.vu) * { pointer-events: none; }

/* QCM */
.qz-q { font-size: 17px; font-weight: 600; line-height: 1.45; color: var(--ink); }
.qz-opt {
  display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 12px 14px; border: 1px solid var(--line-strong); border-radius: 10px;
  background: var(--surface); color: var(--ink); font-size: 14.5px; line-height: 1.45; text-align: left; transition: border-color .12s, background-color .12s;
}
.qz-opt:hover { background: var(--hover); }
.qz-l { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; border-radius: 6px; background: var(--seg); color: var(--ink-3); font-size: 12px; font-weight: 600; }
.qz-t { padding-top: 2px; min-width: 0; }
.qz-opt.sel { border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); }
.qz-opt.sel .qz-l { background: var(--primary); color: var(--on-primary); }
.qz-opt.ok, .qz-opt.ok:hover { border-color: var(--m-ok); background: var(--ok-bg); }
.qz-opt.ok .qz-l { background: var(--m-ok); color: #fff; }
.qz-opt.manque, .qz-opt.manque:hover { border-color: var(--m-ok); border-style: dashed; background: var(--surface); }
.qz-opt.manque .qz-l { background: var(--ok-bg); color: var(--ok-ink); }
.qz-opt.ko, .qz-opt.ko:hover { border-color: #be123c; background: var(--neg-bg); }
.qz-opt.ko .qz-l { background: #be123c; color: #fff; }
.qz-opt.off { opacity: .5; }
.qz-exp { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-2); line-height: 1.55; color: var(--ink-2); }
.qz-exp.ok b { color: var(--pos); } .qz-exp.ko b { color: var(--neg); }
.qz-score { display: flex; align-items: baseline; gap: 12px; }
.qz-score > span:first-child { font-size: 18px; color: var(--muted); }
.qz-score b { font-size: 40px; font-weight: 600; letter-spacing: -0.02em; color: var(--ink); }
.qz-err { display: flex; flex-direction: column; gap: 4px; padding: 10px 0; }
.qz-err .t-pos { display: inline-flex; align-items: flex-start; gap: 6px; }
.qz-err .t-pos svg { margin-top: 3px; flex: none; }
.qe-prop { display: grid; grid-template-columns: 32px minmax(0, 1fr) 28px; gap: 8px; align-items: center; }
.qe-ok { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: 1px solid var(--line-strong); border-radius: 7px; background: var(--surface); color: var(--muted); font-size: 12px; font-weight: 600; }
.qe-ok.on { background: var(--m-ok); border-color: var(--m-ok); color: #fff; }
.f-inset .f-box { background: var(--surface); }

/* Cours masqués, absences */
.edt-row.masque, .edt-blk.masque { opacity: .45; }
.n-abs { display: grid; grid-template-columns: 8px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; min-height: 52px; padding: 8px 16px; }
.n-abs-st { max-width: 46vw; overflow: hidden; text-overflow: ellipsis; }

/* Moodle */
.mo-ech, .mo-cm {
  display: grid; align-items: center; column-gap: 12px; min-height: 54px; padding: 8px 16px; color: inherit; text-decoration: none;
}
.mo-ech { grid-template-columns: 8px minmax(0, 1fr) auto; border-top: 1px solid var(--line-soft); }
.f-ph + .mo-ech { border-top: 0; }
.mo-cm { grid-template-columns: 16px minmax(0, 1fr) 14px; }
.mo-note { display: grid; grid-template-columns: 8px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; min-height: 46px; padding: 8px 16px; }
.mo-lien { color: inherit; text-decoration: none; }

/* Mails */
.ml-row { display: grid; grid-template-columns: 8px minmax(0, 1fr); column-gap: 10px; width: 100%; padding: 10px 16px; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; }
.ml-dot { width: 7px; height: 7px; margin-top: 6px; border-radius: 50%; background: transparent; }
.ml-row.nonlu .ml-dot { background: var(--m-ok); }
.ml-de { color: var(--ink-3); font-weight: 500; }
.ml-row.nonlu .ml-de { color: var(--ink); font-weight: 600; }
.ml-texte { font-size: 14px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.ml-texte a { color: var(--ink); text-decoration: underline; text-underline-offset: 2px; text-decoration-color: var(--line-strong); }
.ml-su { color: var(--ink-3); }
.ml-row.nonlu .ml-su { color: var(--ink); font-weight: 500; }
.ml-cite { padding-left: 12px; border-left: 2px solid var(--line); color: var(--muted); font-size: 13px; max-height: 260px; overflow-y: auto; }
.ml-suivi { display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 4px 6px 4px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: var(--ink-3); font-size: 13px; }
.ml-suivi.echec { color: var(--neg); }
.ml-compose textarea { min-height: 150px; }
.ml-sig { padding: 2px 2px 0; color: var(--muted); font-size: 13px; line-height: 1.5; white-space: pre-wrap; }
.ml-sig-html { white-space: normal; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: #fff; color: #1c1917; overflow-x: auto; }
.ml-sig-html img { max-width: 100%; height: auto; display: inline-block; vertical-align: middle; }
.ml-sig-html a { color: inherit; }
.ml-sig-html table { border-collapse: collapse; }

/* Podcasts */
.pd-audio { width: 100%; }

/* Impression des fiches */
.f-print { display: none; }
@media print {
  @page { margin: 15mm 14mm; }
  :root, :root[data-theme] { color-scheme: light !important; --bg: #fff !important; }
  html, body { background: #fff !important; }
  body > *:not(.f-print) { display: none !important; }
  .f-print {
    display: block !important; color: #111; background: #fff; font-size: 11pt; line-height: 1.5;
    --ink: #111; --ink-2: #222; --ink-3: #333; --muted: #555; --faint: #777;
    --line: #ccc; --line-soft: #e5e5e5; --line-strong: #999; --surface: #fff; --surface-2: #f6f6f6;
    --hover: #f2f2f2; --n-bg: #eee; --n-ink: #333; --mark: rgba(252, 211, 77, 0.6);
  }
  .f-print-fiche + .f-print-fiche { break-before: page; }
  .f-print-tete { margin-bottom: 14pt; padding-bottom: 8pt; border-bottom: 1.5pt solid #111; }
  .f-print-tete h1 { margin: 0; font-size: 18pt; font-weight: 700; color: #111; }
  .f-print-tete p { margin: 3pt 0 0; font-size: 9.5pt; color: #555; }
  .f-print table, .f-print blockquote, .f-print pre, .f-print li { break-inside: avoid; }
  .f-print h1, .f-print h2, .f-print h3 { break-after: avoid; }
  .f-print * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
.q-attente { pointer-events: none; }
.q-attente .q-play { opacity: .6; animation: pulse 1.6s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .25; } }
@media (max-width: 520px) { .res-seg .ct { display: none; } .res-seg > button { padding: 0 4px; gap: 5px; } }
.pd-ecoute .l-lib .t-ink { color: var(--ink-3); }

/* Navigation : compteurs */
.f-nav .ct { margin-left: auto; font-size: 12px; font-weight: 500; color: var(--muted); font-variant-numeric: tabular-nums; }
.f-tb-dot { position: absolute; top: -2px; right: -4px; width: 8px; height: 8px; border-radius: 50%; background: var(--m-ok); box-shadow: 0 0 0 2px var(--bg); }
.f-tb.on .f-tb-dot { box-shadow: 0 0 0 2px var(--primary); }
.f-tb-ic { position: relative; display: inline-flex; }

/* Mobile : pas d'effet élastique, pas de zoom */
html, body { overscroll-behavior: none; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
.f-app { overflow-x: clip; }
html[data-touch="1"], html[data-touch="1"] body, html[data-touch="1"] .f-app * { touch-action: pan-x pan-y; }
html[data-touch="1"] .f-app * { -webkit-tap-highlight-color: transparent; }
html[data-touch="1"] *:hover { transition: none !important; }
html[data-touch="1"] .f-btn:not(.no-touch-grow) { min-height: 40px; }
html[data-touch="1"] .f-ibtn { width: 40px; height: 40px; }
html[data-touch="1"] .f-ibtn-bd { width: 40px; height: 40px; }
html[data-touch="1"] .edt-sem { height: 40px; }
html[data-touch="1"] .f-seg > button { height: 34px; }
html[data-touch="1"] .f-chip { height: 36px; }
html[data-touch="1"] input, html[data-touch="1"] select, html[data-touch="1"] textarea { font-size: 16px !important; }
html[data-touch="1"] .f-field { height: auto; min-height: 42px; padding-top: 8px; padding-bottom: 8px; }
html[data-touch="1"] .f-field-sm { min-height: 38px; }
html[data-touch="1"] .f-overlay:has(> .f-modal:not(.m-sm)) { padding: 0; }
html[data-touch="1"] .f-overlay > .f-modal:not(.m-sm) {
  max-width: none; max-height: 100dvh; height: 100dvh; border: 0; border-radius: 0;
  padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px);
}
html[data-touch="1"] .f-modal-f .f-btn { flex: 1 1 auto; }
/* Ressources réunies */
.res-row { grid-template-columns: 34px minmax(0, 1fr) auto auto; }
.res-ic { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 9px; background: var(--seg); color: var(--ink-2); }
.res-ic:hover { background: var(--line); color: var(--ink); }
.res-choix { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.res-choix-b { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 92px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--ink); font-size: 13.5px; font-weight: 550; }
.res-choix-b:hover { background: var(--hover-2); }
.res-choix-b.on { border-color: var(--line-strong); background: var(--surface-2); }
@media (min-width: 1024px) { .only-mob { display: none !important; } }
@media (max-width: 1023px) { .res-row .f-badge { font-size: 11px; } }
@media (max-width: 520px) { .res-seg svg { display: none; } .res-seg > button { padding: 0 6px; } }
/* Profil */
.f-nav-etat { margin-left: auto; display: inline-flex; align-items: center; }
.pf-btn { position: relative; }
.pf-etat { position: absolute; top: 8px; right: 8px; width: 7px; height: 7px; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg); }
.pf-attente { animation: pulse 1.6s ease-in-out infinite; }
.pf-tete { display: flex; align-items: center; gap: 14px; }
.pf-av { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 52px; height: 52px; border-radius: 50%; background: var(--primary); color: var(--on-primary); font-size: 18px; font-weight: 600; letter-spacing: .02em; }
.pf-tete b { font-size: 16px; font-weight: 600; }
.ml-masques { width: auto !important; padding: 0 9px; gap: 5px; font-size: 12px; }
.ml-raison { font-size: 10.5px; padding: 1px 6px; }
.ml-fil { display: flex; flex-direction: column; margin-top: 14px; }
.ml-fil-b { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; padding: 4px 8px 4px 4px; border: 0; border-radius: 6px; background: transparent; color: var(--muted); font-size: 12.5px; font-weight: 500; }
.ml-fil-b:hover { background: var(--hover-2); color: var(--ink); }
.ml-ancien { margin-top: 10px; padding: 2px 0 2px 12px; border-left: 2px solid var(--line); }
.ml-ancien-t { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-bottom: 4px; font-size: 12.5px; }
.ml-ancien .ml-texte { font-size: 13px; color: var(--ink-3); }
.pf-bio { font-size: 13px; }
.pf-etat-l { font-size: 13px; color: var(--ink-3); }
.pf-gist { padding: 0; border: 0; background: transparent; color: var(--ink-2); font-size: 13.5px; text-decoration: underline; text-underline-offset: 3px; }
.pf-actions { gap: 18px; margin-left: -8px; }
.pf-deco { color: var(--neg-soft, var(--neg)); }
`;
