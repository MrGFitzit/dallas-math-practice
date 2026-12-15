/* TD-SHEET: packet page viewer + deep links for Teacher Dallas arcade games (sheetlink/build_sheet.py copies this beside each game). */
(function(){var st=document.createElement('style');st.textContent='.tds{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0 0;justify-content:center}.tds-open{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border:2px solid #1b2450;border-radius:12px;background:#ffd23f;color:#1b2450;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 3px 0 #1b2450;text-align:left;min-height:44px}.tds-open:hover{background:#ffe27a}.tds-open:active{transform:translateY(2px);box-shadow:0 1px 0 #1b2450}.tds-open:focus-visible{outline:3px solid #4aa3ff;outline-offset:2px}.tds-open img{width:46px;height:60px;object-fit:cover;object-position:top;border-radius:3px;border:1.5px solid #1b2450;background:#fff;flex:none}.tds-open b{display:block;font-size:16px;line-height:1.1}.tds-open small{display:block;font-weight:600;font-size:13px;opacity:.85}#tdsv{position:fixed;inset:0;z-index:2147483000;background:rgba(10,14,40,.94);display:none;flex-direction:column;font-family:inherit}#tdsv.on{display:flex}#tdsv .bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;background:#1b2450;color:#fff}#tdsv .ttl{flex:1 1 200px;font-weight:800;font-size:17px;line-height:1.2}#tdsv .ttl small{display:block;font-weight:600;font-size:13px;color:#c9d3ff}#tdsv button{font:inherit;font-weight:800;font-size:15px;min-height:44px;min-width:44px;padding:0 14px;border-radius:10px;border:2px solid #fff;background:transparent;color:#fff;cursor:pointer}#tdsv button.go{background:#ffd23f;color:#1b2450;border-color:#ffd23f}#tdsv button:disabled{opacity:.35;cursor:default}#tdsv button:focus-visible{outline:3px solid #4aa3ff;outline-offset:2px}#tdsv .pg{flex:1;overflow:auto;padding:14px;text-align:center;-webkit-overflow-scrolling:touch}#tdsv .pg img{width:min(100%,860px);height:auto;background:#fff;border-radius:6px;box-shadow:0 8px 30px rgba(0,0,0,.5)}#tdsv.big .pg img{width:1400px;max-width:none}#tdsv .tip{color:#ffd23f;font-weight:700;font-size:14px;padding:6px 12px 10px;text-align:center;background:#1b2450}';(document.head||document.documentElement).appendChild(st)})();
window.TDSheet=(function(){
  // Packet page pictures live beside the game in pages/<packet>-NN.webp (+ -t.webp thumbnails).
  const PK={dld:'Decimals & Long Division packet',mmm1:'Mean, Median, Mode & Range · Level 1',mmm2:'Mean, Median, Mode & Range · Level 2',
    cubes:'CUBES Word Problems packet',quad:'Quadrilaterals packet'};
  const reg=[];let cur=null,ix=0,v=null;
  const src=(pk,p,t)=>'pages/'+pk+'-'+String(p).padStart(2,'0')+(t?'-t':'')+'.webp';
  function label(ps){const r=[];let a=ps[0],b=ps[0];
    for(let i=1;i<=ps.length;i++){const p=ps[i];if(p===b+1){b=p;continue}r.push(a===b?''+a:a+'–'+b);a=b=p}
    return (ps.length>1?'pages ':'page ')+r.join(', ')}
  function html(specs){
    if(!specs) return '';if(!Array.isArray(specs)) specs=[specs];
    const out=specs.filter(s=>s&&s.p&&s.p.length).map(s=>{const i=reg.push(s)-1;
      return '<button type="button" class="tds-open" data-tds="'+i+'"><img src="'+src(s.pk,s.p[0],1)+'" alt="" loading="lazy"><span><b>'+(s.b||'Open my page')+'</b><small>'+(s.t?s.t+': ':'')+label(s.p)+'</small></span></button>'}).join('');
    return out?'<div class="tds">'+out+'</div>':''}
  function build(){
    v=document.createElement('div');v.id='tdsv';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label','Packet page');
    v.innerHTML='<div class="bar"><div class="ttl"><span></span><small></small></div><button type="button" data-v="prev" aria-label="Previous page">◀</button><button type="button" data-v="next" aria-label="Next page">▶</button><button type="button" data-v="zoom">Bigger</button><button type="button" class="go" data-v="close">Back to game</button></div><div class="pg"><img alt=""></div><div class="tip">Do these problems on your paper packet. Show your work.</div>';
    document.body.appendChild(v)}
  function show(){const p=cur.p[ix];
    v.querySelector('.ttl span').textContent=(PK[cur.pk]||'Packet')+' · page '+p;
    v.querySelector('.ttl small').textContent=cur.p.length>1?'Page '+(ix+1)+' of '+cur.p.length+' for this set':'Your page for this set';
    const im=v.querySelector('.pg img');im.src=src(cur.pk,p);im.alt='Packet page '+p;
    v.querySelector('[data-v=prev]').disabled=ix<=0;v.querySelector('[data-v=next]').disabled=ix>=cur.p.length-1;
    v.querySelector('[data-v=prev]').style.display=v.querySelector('[data-v=next]').style.display=cur.p.length>1?'':'none';
    v.querySelector('.pg').scrollTop=0}
  function open(s,start){if(!v) build();cur=s;ix=start||0;v.classList.remove('big');v.querySelector('[data-v=zoom]').textContent='Bigger';v.classList.add('on');show();
    setTimeout(()=>{try{v.querySelector('[data-v=close]').focus()}catch(e){}},30)}
  function close(){if(v) v.classList.remove('on')}
  window.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('[data-tds],#tdsv [data-v]');if(!b) return;
    e.stopPropagation();e.preventDefault();
    if(b.dataset.tds!==undefined){const s=reg[+b.dataset.tds];if(s) open(s);return}
    const a=b.dataset.v;
    if(a==='close') close();
    else if(a==='prev'&&ix>0){ix--;show()}
    else if(a==='next'&&ix<cur.p.length-1){ix++;show()}
    else if(a==='zoom'){const on=v.classList.toggle('big');b.textContent=on?'Smaller':'Bigger'}
  },true);
  window.addEventListener('keydown',e=>{if(!v||!v.classList.contains('on')) return;
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();close()}
    else if(e.key==='ArrowLeft'&&ix>0){e.preventDefault();ix--;show()}
    else if(e.key==='ArrowRight'&&cur&&ix<cur.p.length-1){e.preventDefault();ix++;show()}
  },true);
  // Deep links from the packet QR codes: game-url#set-a clicks the matching mode buttons.
  function jump(map){
    const go=()=>{const h=(location.hash||'').slice(1);const steps=map[h];if(!steps) return;
      steps.forEach(sel=>{const el=document.querySelector(sel);if(el) el.click()})};
    const run=()=>setTimeout(go,60);
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run);else run();
    window.addEventListener('hashchange',go)}
  return {html,open,close,jump,label};
})();
