import re,glob,os,sys
"""Make Math Arcade games open inside the arcade window. usage: build.py <site dir> <standalone dir>"""
site,solo=sys.argv[1:3]
BLOCK='''<!-- TD-HOME START (way back to the arcade; shows only when the arcade opened this game with ?from=list or ?from=map) -->
<style>
.tdh-back{font:800 15px/1 Nunito,system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;margin-right:14px;border-radius:999px;border:2px solid rgba(255,255,255,.28);background:rgba(15,20,60,.72);color:#fff;text-decoration:none;white-space:nowrap;flex:0 0 auto}
.tdh-back:hover,.tdh-back:focus-visible{border-color:#ffd84a}
.wrap > .top.tdh{justify-content:flex-start!important;align-items:center!important}
.wrap > .top.tdh > .stats{margin-left:auto!important}
@media (max-width:700px){.tdh-back{width:44px;padding:0;margin-right:2px;justify-content:center}.tdh-back span{display:none}.wrap > .top.tdh{flex-wrap:nowrap!important}.wrap > .top.tdh h1{font-size:24px!important}}
</style>
<script>
(()=>{
  const from=new URLSearchParams(location.search).get('from');
  if(from!=='list'&&from!=='map')return;
  const top=document.querySelector('.wrap > .top');if(!top)return;
  const a=document.createElement('a');a.className='tdh-back';
  a.href='../../index.html#'+(from==='map'?'realm':'hall');
  const label=from==='map'?'World Map':'All games';
  a.setAttribute('aria-label','Back to '+label);
  a.innerHTML='← <span>'+label+'</span>';
  top.classList.add('tdh');top.prepend(a);
})();
</script>
<!-- TD-HOME END -->
'''
def sub1(s,a,b,n=1):
    assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
games=sorted(os.listdir(site+'/games'));games=[g for g in games if g[0]!='_']
assert len(games)==14
for g in games:
    p=f'{site}/games/{g}/index.html';s=open(p,encoding='utf-8',newline='').read()
    if solo!='-':
        t=open(f'{solo}/{g}.html',encoding='utf-8',newline='').read()
        card=lambda x:[l for l in x.split('\n') if l.startswith('    return `<div class="tdt-card" data-tdt-card')]
        (o,),(n,)=card(s),card(t)
        v=t[t.index('  // Realm Village: every saved'):];v='\n'.join(v.split('\n')[:2])
        assert 'function villageLink()' in v and 'villageLink' not in s
        s=sub1(s,o+'\n  }\n',n+'\n  }\n'+v+'\n')
    i=s.rfind('</body>')
    if i<0:
        assert s.rstrip().endswith(('</script>','-->')),g
        i=len(s)
        if not s.endswith('\n'): s+='\n';i+=1
    s=s[:i]+BLOCK+s[i:]
    open(p,'w',encoding='utf-8',newline='').write(s)
if solo=='-':sys.exit()
def urls(s,frm):
    ids=dict(re.findall(r'"([a-z-]+)":"(https://claude\.ai/artifact/\w+)"',s))
    ids={g:u for g,u in ids.items() if g in games};assert len(ids)==14
    return ids
hub=open(site+'/index.html',encoding='utf-8',newline='').read()
ids=urls(hub,'map')
for g,u in ids.items():
    hub=sub1(hub,f'"{g}":"{u}"',f'"{g}":"games/{g}/index.html?from=map"')
    hub=sub1(hub,f'url: "{u}"',f'url: "games/{g}/index.html?from=list"')
hub=sub1(hub,'''${u?`href="${u}" target="_blank" rel="noopener"`''','''${u?`href="${u}"`''')
hub=sub1(hub,'''href="${esc(u)}" target="_blank" rel="noopener">⚔️ Boss game''','''href="${esc(u)}">⚔️ Boss game''')
hub=sub1(hub,'''<a class="play" href="${esc(g.url)}" target="_blank" rel="noopener">''','''<a class="play" href="${esc(g.url)}">''')
open(site+'/index.html','w',encoding='utf-8',newline='').write(hub)
for f in ('runner.html','lane.html'):
    s=open(f'{site}/{f}',encoding='utf-8',newline='').read()
    for g,u in ids.items(): s=sub1(s,f'"{g}":"{u}"',f'"{g}":"games/{g}/index.html?from=map"')
    if f=='runner.html': s=sub1(s,'''href="${esc(u)}" target="_blank" rel="noopener">⚔️ Fight''','''href="${esc(u)}">⚔️ Fight''')
    open(f'{site}/{f}','w',encoding='utf-8',newline='').write(s)
s=open(site+'/lane/lane.js',encoding='utf-8',newline='').read()
s=sub1(s,'''href="${esc(u)}" target="_blank" rel="noopener">⚔️ Fight''','''href="${esc(u)}">⚔️ Fight''')
open(site+'/lane/lane.js','w',encoding='utf-8',newline='').write(s)
