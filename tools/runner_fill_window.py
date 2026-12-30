"""Let Run the level and Lane Run fill a big window. usage: size.py <site dir>"""
import sys
site=sys.argv[1]
def sub1(s,a,b):
    assert s.count(a)==1,(a[:70],s.count(a));return s.replace(a,b)
CSS='''
/* TD-BIG START: on a computer or whiteboard the game grows to fill the window (never smaller than before) */
@media (pointer:fine) and (min-width:1240px) and (min-height:800px){
  :root{--tdw:min(100vw - 16px,max(1200px,(100vh - 118px)*%s))}
  .top,.stage,.keys{max-width:var(--tdw)}
  .stage{padding:0}%s
}
@media (pointer:fine) and (min-width:1600px) and (min-height:950px){.box,.hud,.md,.pow,.bossbar{zoom:1.3}.keys{font-size:15px}}
@media (pointer:fine) and (min-width:2200px) and (min-height:1200px){.box,.hud,.md,.pow,.bossbar{zoom:1.7}.keys{font-size:17px}.b{font-size:17px}}
/* TD-BIG END */
</style></head><body>'''
p=site+'/runner.html';s=open(p,encoding='utf-8',newline='').read()
s=sub1(s,'\n</style></head><body>',CSS%('960/528',''))
s=sub1(s,"cx=cv.getContext('2d');","""cx=cv.getContext('2d');
/* draw at the size shown so a big window stays sharp; the game still thinks in 960 x 528 */
function sharp(){const k=Math.max(1,Math.min(2.5,(cv.clientWidth||960)*Math.min(devicePixelRatio||1,2)/960)),w=Math.round(960*k),h=Math.round(528*k);if(cv.width!==w){cv.width=w;cv.height=h}cx.setTransform(w/960,0,0,h/528,0,0)}
addEventListener('resize',sharp);sharp();""")
open(p,'w',encoding='utf-8',newline='').write(s)
p=site+'/lane.html';s=open(p,encoding='utf-8',newline='').read()
s=sub1(s,'\n</style></head><body>',CSS%('16/9','\n  .cvw{max-width:none}'))
open(p,'w',encoding='utf-8',newline='').write(s)
p=site+'/lane/lane.js';s=open(p,encoding='utf-8',newline='').read()
s=sub1(s,"const w = cv.clientWidth || 960, h = cv.clientHeight || 540; R.setSize","const w = cv.clientWidth || 960, h = cv.clientHeight || 540; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5, Math.max(1, 2400 / w))); R.setSize")
open(p,'w',encoding='utf-8',newline='').write(s)
