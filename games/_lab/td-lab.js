/* TD-LAB: teacher tuning panel for Teacher Dallas Math Arcade games.
   Only loads when the game link ends in ?lab (or #lab). Students never see it.

   Game API (the game owns its numbers; this file only draws the panel):
     TDLab.init({
       game: 'division-dash', title: 'Division Dash',
       params: [{k, label, group, min, max, step, pct?}  // slider
                {k, label, group, type:'check'}],        // on/off
       defaults: {...},             // the game's built-in values
       values:   {...},             // values in use right now
       apply(values, key),          // called on every change (key = what changed, or null)
       actions: [{label, fn}]       // extra buttons, e.g. New problem / Restart round
     })
   Saved per browser in localStorage 'td-lab:<game>': {cur, presets:{name:values}, a, b}.
   "Copy settings" gives text to paste back to Claude so the winning numbers become the defaults.
*/
(function(){
  const css = `
.tdl-btn{position:fixed;left:10px;top:10px;z-index:10050;font:800 14px Nunito,system-ui,sans-serif;background:#0f766e;color:#fff;border:2px solid #5eead4;border-radius:999px;padding:6px 14px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.tdl-btn:focus-visible,.tdl button:focus-visible,.tdl input:focus-visible,.tdl select:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}
.tdl{position:fixed;right:0;top:0;bottom:0;z-index:10051;width:min(360px,94vw);background:#0b1f24;color:#e6fffb;border-left:3px solid #2dd4bf;box-shadow:-8px 0 30px rgba(0,0,0,.45);font:14px/1.35 Nunito,system-ui,sans-serif;display:flex;flex-direction:column;transform:translateX(105%);transition:transform .2s}
.tdl.open{transform:none}
.tdl-hd{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #134e4a}
.tdl-hd h3{margin:0;flex:1;font:900 18px 'Baloo 2',Nunito,sans-serif;color:#5eead4}
.tdl-hd small{display:block;font:700 11px Nunito,sans-serif;color:#99f6e4;letter-spacing:.5px;text-transform:uppercase}
.tdl-body{overflow:auto;padding:8px 12px 16px;flex:1}
.tdl button,.tdl select,.tdl input[type=text]{font:800 13px Nunito,sans-serif;border:1.5px solid #2dd4bf;background:#134e4a;color:#fff;border-radius:999px;padding:4px 11px;min-height:32px;cursor:pointer}
.tdl input[type=text]{border-radius:8px;cursor:text;min-width:0;flex:1}
.tdl select{border-radius:8px;flex:1;min-width:0}
.tdl button.y{background:#fbbf24;border-color:#fbbf24;color:#0b1f24}
.tdl button.on{background:#2dd4bf;color:#0b1f24}
.tdl-row{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.tdl-g{margin:12px 0 4px;font:900 12px Nunito,sans-serif;color:#5eead4;letter-spacing:.8px;text-transform:uppercase;border-top:1px solid #134e4a;padding-top:8px}
.tdl-p{display:grid;grid-template-columns:1fr auto;gap:0 8px;align-items:center;margin:6px 0;padding:4px 6px;border-radius:8px}
.tdl-p.chg{background:rgba(251,191,36,.12);box-shadow:inset 3px 0 0 #fbbf24}
.tdl-p label{font-weight:700}
.tdl-p output{font:800 14px ui-monospace,monospace;color:#fde68a;min-width:3.5em;text-align:right}
.tdl-p input[type=range]{grid-column:1/3;width:100%;accent-color:#2dd4bf;margin:4px 0 0}
.tdl-p input[type=checkbox]{width:22px;height:22px;accent-color:#2dd4bf}
.tdl-p .def{grid-column:1/3;font-size:11px;color:#99f6e4}
.tdl-msg{min-height:18px;font-weight:800;color:#86efac;margin:4px 0}
.tdl textarea{width:100%;min-height:90px;font:12px ui-monospace,monospace;background:#042f2e;color:#e6fffb;border:1px solid #2dd4bf;border-radius:8px;padding:6px;box-sizing:border-box}
.tdl-tag{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:10049;background:#0f766e;color:#fff;font:900 12px Nunito,sans-serif;letter-spacing:1px;padding:2px 10px;border-radius:999px;pointer-events:none;opacity:.85}
@media(min-width:900px){body.tdl-open{margin-right:min(360px,94vw)!important}body.tdl-open .tdl-tag{left:calc(50% - 180px)}}
@media print{.tdl,.tdl-btn,.tdl-tag{display:none!important}}`;

  function el(tag, attrs, html){ const e = document.createElement(tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  function init(o){
    const KEY = 'td-lab:' + o.game;
    const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){ return {}; } };
    const store = load(); store.presets = store.presets || {};
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch(e){} };
    const D = Object.assign({}, o.defaults);
    let V = Object.assign({}, D, o.values || {});
    const P = o.params;

    const show = (p, v) => p.type === 'check' ? (v ? 'on' : 'off') : p.pct ? Math.round(v * 100) + '%' : String(v);
    const clean = v => { const out = {}; P.forEach(p => { if (p.k in v) out[p.k] = p.type === 'check' ? !!v[p.k] : Number(v[p.k]); }); return out; };

    document.head.appendChild(el('style', null, css));
    const tag = el('div', {class:'tdl-tag'}, 'LAB MODE · not saved for students');
    const btn = el('button', {class:'tdl-btn', type:'button', 'aria-expanded':'false'}, '🧪 Lab');
    const pan = el('aside', {class:'tdl', 'aria-label':'Game lab'});
    pan.innerHTML = `<div class="tdl-hd"><h3><small>Game lab</small>${esc(o.title || o.game)}</h3><button type="button" data-l="close" aria-label="Close lab">✕</button></div><div class="tdl-body"></div>`;
    document.body.append(tag, btn, pan);
    const body = pan.querySelector('.tdl-body');

    function paint(){
      const names = Object.keys(store.presets);
      let h = `<div class="tdl-row">${(o.actions || []).map((a, i) => `<button type="button" class="y" data-act="${i}">${esc(a.label)}</button>`).join('')}</div>
        <div class="tdl-row"><button type="button" data-l="reset">Reset to defaults</button><button type="button" data-l="rand">Randomize</button><button type="button" data-l="copy">Copy settings</button></div>
        <div class="tdl-row" title="Save two setups, then flip between them to feel the difference"><button type="button" data-l="sa">Save as A</button><button type="button" data-l="sb">Save as B</button><button type="button" data-l="pa" ${store.a ? '' : 'disabled'}>Play A</button><button type="button" data-l="pb" ${store.b ? '' : 'disabled'}>Play B</button></div>
        <div class="tdl-row"><input type="text" data-l="pname" placeholder="Preset name, e.g. Block 1 warm-up" maxlength="40"><button type="button" data-l="psave">Save preset</button></div>
        <div class="tdl-row"><select data-l="plist" aria-label="Saved presets"><option value="">${names.length ? 'Pick a saved preset' : 'No presets yet'}</option>${names.map(n => `<option>${esc(n)}</option>`).join('')}</select><button type="button" data-l="pload">Load</button><button type="button" data-l="pdel">Delete</button></div>
        <div class="tdl-msg" role="status"></div>`;
      let g = null;
      P.forEach(p => {
        if (p.group !== g){ g = p.group; h += `<div class="tdl-g">${esc(g)}</div>`; }
        const chg = V[p.k] !== D[p.k] ? ' chg' : '', id = 'tdl-' + p.k;
        h += p.type === 'check'
          ? `<div class="tdl-p${chg}"><label for="${id}">${esc(p.label)}</label><input id="${id}" type="checkbox" data-k="${p.k}" ${V[p.k] ? 'checked' : ''}><span class="def">Default: ${show(p, D[p.k])}</span></div>`
          : `<div class="tdl-p${chg}"><label for="${id}">${esc(p.label)}</label><output>${show(p, V[p.k])}</output><input id="${id}" type="range" data-k="${p.k}" min="${p.min}" max="${p.max}" step="${p.step || 1}" value="${V[p.k]}"><span class="def">Default: ${show(p, D[p.k])}</span></div>`;
      });
      body.innerHTML = h;
    }
    const msg = t => { const m = body.querySelector('.tdl-msg'); if (m) m.textContent = t; };
    function set(nv, key, note){ V = Object.assign({}, D, clean(nv)); store.cur = V; save(); try { o.apply(Object.assign({}, V), key || null); } catch(e){ console.error(e); } if (key == null){ paint(); if (note) msg(note); } }

    body.addEventListener('input', e => {
      const k = e.target.dataset && e.target.dataset.k; if (!k) return;
      const p = P.find(x => x.k === k), v = p.type === 'check' ? e.target.checked : Number(e.target.value);
      V[k] = v; store.cur = V; save();
      const row = e.target.closest('.tdl-p'); row.classList.toggle('chg', v !== D[k]);
      const out = row.querySelector('output'); if (out) out.textContent = show(p, v);
      try { o.apply(Object.assign({}, V), k); } catch(err){ console.error(err); }
    });
    function copyText(){
      const ch = P.filter(p => V[p.k] !== D[p.k]);
      const lines = ch.map(p => `- ${p.label}: ${show(p, V[p.k])} (default ${show(p, D[p.k])})`);
      const json = {}; ch.forEach(p => json[p.k] = V[p.k]);
      return `${o.title || o.game} lab settings${ch.length ? '' : ' (no changes from defaults)'}:\n${lines.join('\n')}\nLAB ${JSON.stringify(json)}`;
    }
    pan.addEventListener('click', e => {
      const a = e.target.closest('[data-act]'); if (a){ try { o.actions[Number(a.dataset.act)].fn(); } catch(err){ console.error(err); } return; }
      const b = e.target.closest('button[data-l]'); if (!b) return;
      const k = b.dataset.l, name = (body.querySelector('[data-l=pname]') || {}).value, pick = (body.querySelector('[data-l=plist]') || {}).value;
      if (k === 'close') return toggle(false);
      if (k === 'reset') return set(D, null, 'Back to the built-in defaults.');
      if (k === 'rand'){
        const r = {}; P.forEach(p => { if (p.type === 'check') r[p.k] = Math.random() < .5; else { const st = p.step || 1, n = Math.round((p.max - p.min) / st); r[p.k] = +(p.min + Math.floor(Math.random() * (n + 1)) * st).toFixed(4); } });
        return set(r, null, 'Random setup loaded. Save it as A or B to compare.');
      }
      if (k === 'sa' || k === 'sb'){ store[k[1]] = Object.assign({}, V); save(); paint(); return msg(`Saved as ${k[1].toUpperCase()}.`); }
      if (k === 'pa' || k === 'pb'){ const s = store[k[1]]; if (s) set(s, null, `Playing ${k[1].toUpperCase()}.`); return; }
      if (k === 'psave'){ const n = (name || '').trim(); if (!n) return msg('Type a name first.'); store.presets[n] = Object.assign({}, V); save(); paint(); return msg(`Saved preset “${n}”.`); }
      if (k === 'pload'){ if (pick && store.presets[pick]) set(store.presets[pick], null, `Loaded “${pick}”.`); return; }
      if (k === 'pdel'){ if (pick && store.presets[pick]){ delete store.presets[pick]; save(); paint(); msg(`Deleted “${pick}”.`); } return; }
      if (k === 'copy'){
        const t = copyText();
        let ta = body.querySelector('textarea'); if (!ta){ ta = el('textarea', {readonly:'', 'aria-label':'Lab settings to paste'}); body.querySelector('.tdl-msg').after(ta); }
        ta.value = t; ta.select();
        const ok = () => msg('Copied! Paste it to Claude to make these the new defaults.');
        try { navigator.clipboard.writeText(t).then(ok, () => msg('Select the text below and copy it (Ctrl + C).')); } catch(err){ msg('Select the text below and copy it (Ctrl + C).'); }
      }
    });
    function toggle(on){ pan.classList.toggle('open', on); document.body.classList.toggle('tdl-open', on); window.dispatchEvent(new Event('resize')); btn.setAttribute('aria-expanded', on); btn.style.display = on ? 'none' : ''; }
    btn.addEventListener('click', () => toggle(true));
    paint();
    return { get: () => Object.assign({}, V), set: v => set(v, null), copyText, open: () => toggle(true) };
  }
  window.TDLab = { init };
  if (window.TDLabQueue) window.TDLabQueue.forEach(f => f());
})();
