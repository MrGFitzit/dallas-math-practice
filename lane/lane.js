(function(){
// Realm Lane Run: 3-lane forward runner (camera behind the fighter). Original game for the Teacher Dallas Math Arcade.
// Build: node build.mjs (bundles three + GLTFLoader into lane.bundle.js), then python3 build_lane.py OUT_DIR
// three.js r128 comes from cdnjs (three.min.js) + lane/gltf.js (GLTFLoader r128), loaded before this file.
const THREE = window.THREE, GLTFLoader = THREE.GLTFLoader;

const C = window.LANE || {};
const CFG = C.cfg, URLS = C.urls || {}, QG = window.QG;
const SKILLS = {'division-dash':['div'],'value-vault':['pv','p10','rnd','cmp'],'decimal-zap':['decm','p10'],'fraction-factory':['fadd','fmul','fdiv'],'times-tower':['mult'],
 'order-up':['ooo'],'decimal-diner':['decas','decm'],'data-drop':['decas','cmp','rnd'],'shape-spin':['vol'],'quad-squad':['vol','mult','ooo'],'fence-fill':['mult','fmul','decm'],
 'measure-machine':['p10','decm','mult'],'plot-pilot':['ooo','mult','decas'],'cubes-quest':['div','mult','fadd','ooo']};
const WORLD = {'division-dash':1,'value-vault':1,'times-tower':1,'order-up':1,'decimal-zap':2,'measure-machine':2,'decimal-diner':2,'fraction-factory':3,'fence-fill':3,'shape-spin':3,'plot-pilot':4,'quad-squad':4,'cubes-quest':4,'data-drop':4};
const WNAME = {1:'Number Meadows',2:'Decimal Harbor',3:'Fraction Peaks',4:'Sky Data Isles'};
const THEME = {
  1:{fog:0x9fd8a8,sky:0x8fd3ff,side:0x4fbf5f,prop:[0x58d66b,0xffd23f,0xff7ad9],rail:0xffd23f,ground:0x3f8f45},
  2:{fog:0x7fd0e0,sky:0x7fd7e8,side:0x2c6f8f,prop:[0x7cf9ff,0xf2d27a,0x2a6cff],rail:0x7cf9ff,ground:0x245a78},
  3:{fog:0xb9c0e8,sky:0xb9c8ff,side:0x6b5a8f,prop:[0xeef6ff,0xb388ff,0xff9a3c],rail:0xff9a3c,ground:0x51456f},
  4:{fog:0xc9b8ff,sky:0xc9b8ff,side:0x8a6be0,prop:[0xffffff,0x7cf9ff,0xff7ad9],rail:0xff7ad9,ground:0x6a4fc0}};
const FIGHTERS = ['kai','tora','aria','volt','momo','nova'];
const NAMES = {kai:'Kai',tora:'Tora',aria:'Aria',volt:'Volt',momo:'Momo',nova:'Nova'};

const qs = new URLSearchParams(location.search);
const QUICK = qs.get('quick') === '1', BOT = qs.get('bot') === '1';
let KEY = qs.get('g'); if (!CFG.g[KEY]) KEY = 'division-dash';
const G = CFG.g[KEY], W = WORLD[KEY] || 1, TH = THEME[W];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ld = k => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } };
const LK = 'realm-lane-v1', OK = 'realm-ow-v1';
let SAVE = ld(LK); SAVE.lv = SAVE.lv || {}; let OW = ld(OK);
let CHAR = qs.get('f') && FIGHTERS.includes(qs.get('f')) ? qs.get('f') : (OW.ch && FIGHTERS.includes(OW.ch) ? OW.ch : 'kai');
let SND = SAVE.snd !== false;
function save() { try { localStorage.setItem(LK, JSON.stringify(SAVE)) } catch (e) {} }
$('title').textContent = 'Realm Lane Run · ' + G.d; $('sub').textContent = 'World ' + W + ': ' + WNAME[W] + ' · Boss: ' + G.b;

// ---------- sound ----------
let ac = null;
function tone(f, d, type, v, slide) { if (!SND) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(v || .06, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02) } catch (e) {} }
const SFX = { jump: () => tone(330, .18, 'square', .05, 660), lane: () => tone(520, .05, 'triangle', .03, 700), slide: () => tone(260, .2, 'sawtooth', .03, 120),
  gem: () => { tone(988, .06, 'triangle', .05); setTimeout(() => tone(1318, .1, 'triangle', .05), 50) }, stomp: () => { tone(180, .12, 'square', .07, 90); tone(520, .08, 'triangle', .05) },
  hurt: () => tone(200, .35, 'sawtooth', .06, 60), power: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .06), i * 80)),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .07), i * 110)), q: () => [880, 660].forEach((f, i) => setTimeout(() => tone(f, .12, 'triangle', .05), i * 90)),
  beam: () => tone(1200, .4, 'sawtooth', .05, 200), boss: () => tone(90, .5, 'sawtooth', .07, 50), count: () => tone(660, .12, 'triangle', .06), go: () => tone(990, .25, 'triangle', .07) };
function ensureAudio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume && ac.resume() } catch (e) {} }
$('snd').onclick = () => { SND = !SND; SAVE.snd = SND; save(); $('snd').textContent = SND ? '🔊' : '🔇'; $('snd').setAttribute('aria-pressed', SND) }; $('snd').textContent = SND ? '🔊' : '🔇';

// ---------- renderer / scene ----------
const cv = $('cv');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); R.outputEncoding = THREE.sRGBEncoding;
const scene = new THREE.Scene(); scene.background = new THREE.Color(TH.sky); scene.fog = new THREE.Fog(TH.fog, 34, 95);
const cam = new THREE.PerspectiveCamera(62, 16 / 9, .1, 240);
scene.add(new THREE.HemisphereLight(0xffffff, 0x554466, 1.5));
const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(3, 8, 6); scene.add(sun);
function resize() { const w = cv.clientWidth || 960, h = cv.clientHeight || 540; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5, Math.max(1, 2400 / w))); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
window.addEventListener('resize', resize);
const TL = new THREE.TextureLoader();
const tex = (u, rep) => { const t = TL.load(u); t.encoding = THREE.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } t.anisotropy = 4; return t };

// backdrop (district painting), fog-free, far away
const bgT = tex('run/' + KEY + '.webp');
const bg = new THREE.Mesh(new THREE.PlaneGeometry(420, 231), new THREE.MeshBasicMaterial({ map: bgT, fog: false, depthWrite: false }));
bg.position.set(0, 62, -175); scene.add(bg);
{ const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d'); x.drawImage(im, 0, im.height * .72, im.width, im.height * .28, 0, 0, 32, 32);
  const d = x.getImageData(0, 0, 32, 32).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2] } const n = d.length / 4;
  const col = new THREE.Color(r / n / 255, g / n / 255, b / n / 255); col.convertSRGBToLinear(); scene.fog.color.copy(col); scene.background = col.clone() } catch (e) {} }; im.src = 'run/' + KEY + '.webp' }
// ground on both sides
const gnd = new THREE.Mesh(new THREE.PlaneGeometry(240, 260), new THREE.MeshLambertMaterial({ color: TH.ground }));
gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, -.06, -100); scene.add(gnd);
// road
const LANE = 2.1, RW = 7.2, RL = 220;
const roadT = tex('lane/road-' + W + '.webp', [2, RL / 3.6]);
const road = new THREE.Mesh(new THREE.PlaneGeometry(RW, RL), new THREE.MeshLambertMaterial({ map: roadT }));
road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -RL / 2 + 12); scene.add(road);
const glow = c => new THREE.MeshBasicMaterial({ color: c, fog: true });
for (const x of [-LANE / 2, LANE / 2]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.09, RL), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); s.rotation.x = -Math.PI / 2; s.position.set(x, .012, -RL / 2 + 12); scene.add(s) }
for (const x of [-RW / 2, RW / 2]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.28, .32, RL), glow(TH.rail)); s.position.set(x, .16, -RL / 2 + 12); scene.add(s) }
// side scenery (wraps around)
const props = [];
{ const geos = [new THREE.OctahedronGeometry(1, 0), new THREE.DodecahedronGeometry(1, 0), new THREE.CylinderGeometry(.25, .35, 1, 6)];
  for (let i = 0; i < 44; i++) { const side = i % 2 ? 1 : -1, k = i % 3; const col = TH.prop[(i * 7) % 3];
    const m = new THREE.Mesh(geos[k], new THREE.MeshLambertMaterial({ color: col, emissive: k === 0 ? col : 0x000000, emissiveIntensity: k === 0 ? .35 : 0 }));
    const s = k === 2 ? 1 : .6 + Math.random() * 1.4; m.scale.set(s, k === 0 ? s * 2.2 : (k === 2 ? 3 + Math.random() * 3 : s), s);
    m.position.set(side * (RW / 2 + 1.6 + Math.random() * 9), k === 2 ? m.scale.y / 2 : m.scale.y * .6, -i * 5);
    m.rotation.y = Math.random() * 6; scene.add(m); props.push(m);
    if (k === 2) { const orb = new THREE.Mesh(new THREE.SphereGeometry(.45, 12, 8), glow(TH.prop[(i + 1) % 3])); orb.position.y = .5 + .45 / m.scale.y; orb.scale.set(1, 1 / m.scale.y, 1); m.add(orb) } } }

// ---------- assets: b64 GLB loader ----------
const GL = new GLTFLoader();
async function glb(url) { const t = await (await fetch(url)).text(); const b = Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)); return new Promise((ok, no) => GL.parse(b.buffer, '', ok, no)) }
const _q = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _v = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function unYaw(t) { const v = t.values; for (let i = 0; i < v.length; i += 4) { _q.set(v[i], v[i + 1], v[i + 2], v[i + 3]); _v.set(0, 0, 1).applyQuaternion(_q); _qy.setFromAxisAngle(_up, -Math.atan2(_v.x, _v.z)); _q.premultiply(_qy); v[i] = _q.x; v[i + 1] = _q.y; v[i + 2] = _q.z; v[i + 3] = _q.w } }
function cleanClip(clip, lockY, noYaw) { clip.tracks = clip.tracks.filter(t => !t.name.endsWith('.scale')); if (noYaw) for (const t of clip.tracks) if (/Hips\.quaternion$/.test(t.name)) unYaw(t); for (const t of clip.tracks) { if (t.name.endsWith('.position')) { const v = t.values, x0 = v[0], y0 = v[1], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; if (lockY) v[i + 1] = y0 } } } return clip }

function fitBox(root) { // height from the skeleton (works the same on every three.js version)
  root.updateMatrixWorld(true); const B = {}; root.traverse(o => { if (o.isBone) B[o.name] = o });
  const v = new THREE.Vector3(), y = n => B[n] ? B[n].getWorldPosition(v).y : null;
  const top = y('head_end') ?? y('headfront') ?? y('Head'), bots = ['LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot'].map(y).filter(x => x != null);
  if (top == null || !bots.length) { const b = new THREE.Box3().setFromObject(root); return { min: b.min.y, h: b.max.y - b.min.y } }
  const min = Math.min(...bots) - .04 * (top - Math.min(...bots)); return { min, h: (top - min) * 1.03 } }
const player = new THREE.Group(); scene.add(player);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(.55, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .3, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = .02; scene.add(shadow);
const aura = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .22, depthWrite: false }));
aura.position.y = .9; aura.visible = false; player.add(aura);
let FIG = null; // {root, mixer, act:{run,jump,slide}, cur}
const figCache = {};
async function loadFighter(c) {
  if (figCache[c]) return figCache[c];
  const p = (async () => {
    const g = await glb('lane/f/' + c + '.txt'); const root = g.scene;
    root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material.side = THREE.FrontSide } });
    const mixer = new THREE.AnimationMixer(root); const act = {};
    const stance = g.animations[0] ? cleanClip(g.animations[0]) : null;
    const want = c === 'nova' ? ['jump'] : ['run', 'jump', 'slide'];
    await Promise.all(want.map(async k => { try { const a = await glb('lane/a/' + c + '-' + k + '.txt'); const clip = cleanClip(a.animations[0], k === 'jump', k !== 'run'); act[k] = mixer.clipAction(clip) } catch (e) { console.warn('anim', c, k, e) } }));
    if (!act.run && stance) act.run = mixer.clipAction(stance);
    if (!act.slide) act.slide = act.run;
    act.run.play(); mixer.update(0); root.updateMatrixWorld(true);
    const fb = fitBox(root); const s = (c === 'nova' ? 1.45 : 1.75) / (fb.h || 1);
    root.scale.multiplyScalar(s); root.position.y = -fb.min * s; root.rotation.y = Math.PI;
    const wrap = new THREE.Group(); wrap.add(root);
    return { c, wrap, root, mixer, act, cur: 'run', hover: c === 'nova' };
  })();
  figCache[c] = p; return p;
}
function setAnim(k, from) {
  if (!FIG || !FIG.act[k]) return; if (FIG.cur === k && k === 'run') return;
  const a = FIG.act[k], prev = FIG.act[FIG.cur];
  a.reset(); a.enabled = true; a.setEffectiveWeight(1);
  if (k !== 'run') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true }
  if (from != null) a.time = from * a.getClip().duration;
  a.timeScale = k === 'jump' ? 1.15 : (k === 'slide' ? 1.25 : 1);
  if (prev && prev !== a) { a.play(); prev.crossFadeTo(a, k === 'run' ? .18 : .1, false) } else a.play();
  FIG.cur = k;
}
async function useFighter(c) {
  CHAR = c; const f = await loadFighter(c); if (CHAR !== c) return;
  if (FIG) player.remove(FIG.wrap); FIG = f; player.add(f.wrap); f.cur = 'run'; Object.values(f.act).forEach(a => { a.stop() }); f.act.run.reset().play();
}

// Mr. Dallas at the start line: the purple-coat hero (hand-drawn victory pose) standing beside the road
let MD = null;
new THREE.TextureLoader().load('lane/md-hero.webp', t => { t.encoding = THREE.sRGBEncoding;
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: .05, fog: true }); const sp = new THREE.Sprite(m);
  const h = 2.1, a = t.image.width / t.image.height; sp.center.set(.5, 0); sp.scale.set(h * a, h, 1);
  const w = new THREE.Group(); w.add(sp); scene.add(w); MD = { wrap: w, mixer: { update() {} }, d: 9 } });

// ---------- world objects ----------
const shared = {
  gem: new THREE.OctahedronGeometry(.32, 0), gemM: new THREE.MeshStandardMaterial({ color: 0x7cf9ff, emissive: 0x2ad0ff, emissiveIntensity: .7, metalness: .2, roughness: .25, flatShading: true }),
  bar: new THREE.BoxGeometry(1.9, .34, .34), post: new THREE.BoxGeometry(.18, .95, .18),
  hurM: new THREE.MeshStandardMaterial({ color: 0xff4fd8, emissive: 0xff2fb0, emissiveIntensity: .55, roughness: .4 }),
  postM: new THREE.MeshLambertMaterial({ color: 0x3a1c6e }),
  wall: new THREE.BoxGeometry(1.85, 2.5, 1.3), wallM: new THREE.MeshLambertMaterial({ map: tex('run/art/blk-' + W + '.webp', [1, 1.4]) }),
  beam: new THREE.CylinderGeometry(.16, .16, RW, 10), beamM: new THREE.MeshBasicMaterial({ color: 0xff4fd8 }),
  beamGlow: new THREE.PlaneGeometry(RW, .9), beamGlowM: new THREE.MeshBasicMaterial({ color: 0xff7ad9, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  pole: new THREE.CylinderGeometry(.14, .14, 3.2, 8), poleM: new THREE.MeshLambertMaterial({ color: 0x2a1650 }),
  walkM: new THREE.SpriteMaterial({ map: tex('run/art/walk.webp') }),
  orb: new THREE.SphereGeometry(.5, 16, 12), orbM: new THREE.MeshBasicMaterial({ color: 0xff3b6b }),
  warnM: new THREE.MeshBasicMaterial({ color: 0xff3b6b, transparent: true, opacity: .28, depthWrite: false }),
};
function label(text, w, h, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = 128 * (h / w * 4); const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(4, 4, c.width - 8, c.height - 8, 40) : x.rect(4, 4, c.width - 8, c.height - 8); x.fill(); x.lineWidth = 8; x.strokeStyle = '#ffd23f'; x.stroke();
  x.fillStyle = fg; x.font = '900 72px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })) }
const gateLabel = () => label('⚡ MATH GATE', 6, 1.5, 'rgba(42,20,80,.92)', '#ffffff');
const gateArch = new THREE.TorusGeometry(3.7, .32, 10, 40, Math.PI), gateM = new THREE.MeshBasicMaterial({ color: 0xffd23f });
const gateFill = new THREE.CircleGeometry(3.6, 40, 0, Math.PI), gateFillM = new THREE.MeshBasicMaterial({ color: 0x7cf9ff, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });

let objs = [];
function addObj(o) { o.mesh.position.set(o.x, o.y || 0, 0); scene.add(o.mesh); objs.push(o); return o }
function mkGem(d, lane, y) { return addObj({ t: 'gem', d, lane, x: lane * LANE, y: (y || 0) + .7, mesh: new THREE.Mesh(shared.gem, shared.gemM), len: .6 }) }
function mkHurdle(d, lane) { const g = new THREE.Group(); const b = new THREE.Mesh(shared.bar, shared.hurM); b.position.y = .78; g.add(b); for (const s of [-.85, .85]) { const p = new THREE.Mesh(shared.post, shared.postM); p.position.set(s, .47, 0); g.add(p) } return addObj({ t: 'hurdle', d, lane, x: lane * LANE, mesh: g, len: .5, y0: 0, y1: .92 }) }
function mkWall(d, lane) { const m = new THREE.Mesh(shared.wall, shared.wallM); m.position.y = 1.25; const g = new THREE.Group(); g.add(m); return addObj({ t: 'wall', d, lane, x: lane * LANE, mesh: g, len: 1.3, y0: 0, y1: 2.5 }) }
function mkBeam(d) { const g = new THREE.Group(); const b = new THREE.Mesh(shared.beam, shared.beamM); b.rotation.z = Math.PI / 2; b.position.y = 1.45; g.add(b);
  const gl = new THREE.Mesh(shared.beamGlow, shared.beamGlowM); gl.position.y = 1.45; g.add(gl); for (const s of [-RW / 2 - .1, RW / 2 + .1]) { const p = new THREE.Mesh(shared.pole, shared.poleM); p.position.set(s, 1.6, 0); g.add(p) }
  return addObj({ t: 'beam', d, lane: 9, x: 0, mesh: g, len: .4, y0: 1.05, y1: 3 }) }
function mkWalker(d, lane) { const s = new THREE.Sprite(shared.walkM); s.scale.set(1.25, 1.2, 1); s.position.y = .6; const g = new THREE.Group(); g.add(s); return addObj({ t: 'walk', d, lane, x: lane * LANE, mesh: g, len: .7, y0: 0, y1: 1.1, spr: s, v: 3 }) }
function mkGate(d, boss) { const g = new THREE.Group(); const a = new THREE.Mesh(gateArch, gateM); g.add(a); const f = new THREE.Mesh(gateFill, gateFillM); g.add(f); const l = gateLabel(); l.position.y = 4.9; g.add(l);
  return addObj({ t: 'gate', d, lane: 9, x: 0, mesh: g, len: .5, boss }) }
function mkOrb(d, lane) { const g = new THREE.Group(); const m = new THREE.Mesh(shared.orb, shared.orbM); m.position.y = .8; g.add(m); return addObj({ t: 'orb', d, lane, x: lane * LANE, mesh: g, len: .9, y0: .2, y1: 1.4, v: 14 }) }
function clearObjs() { for (const o of objs) scene.remove(o.mesh); objs = [] }

// ---------- level plan (seeded per district) ----------
function rng(seed) { let s = 0; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const LEN = 1150 + W * 120, GATE1 = 230, GATEGAP = 330;
let rnd, nextD, nextGate;
function spawnTo(limit) {
  while (nextD < limit && nextD < LEN - 20) {
    const d = nextD, diff = Math.min(1, d / LEN * .8 + W * .06); const r = rnd();
    if (nextGate < LEN - 60 && d >= nextGate) { mkGate(nextGate); nextD = nextGate + 22; nextGate += GATEGAP; for (let i = 0; i < 6; i++) mkGem(nextGate - GATEGAP - 14 + i * 1.6 - 9, 0); continue }
    const lanes = [-1, 0, 1]; const pick = () => lanes[Math.floor(rnd() * 3)];
    if (r < .2) { const l = pick(); mkHurdle(d, l); for (let i = -2; i <= 2; i++) mkGem(d + i * 1.4, l, 1.25 - Math.abs(i) * .35); }
    else if (r < .36) { const free = pick(); for (const l of lanes) if (l !== free) mkWall(d, l); for (let i = 0; i < 6; i++) mkGem(d - 4 + i * 1.5, free) }
    else if (r < .48 && d > 120) { mkBeam(d); for (let i = 0; i < 5; i++) mkGem(d - 3 + i * 1.5, pick() * 0 + (Math.floor(d) % 3) - 1, -.4) }
    else if (r < .6 && d > 80) { const l = pick(); mkWalker(d + 8, l); }
    else if (r < .72) { const a = pick(), b = lanes.filter(x => x !== a)[Math.floor(rnd() * 2)]; mkHurdle(d, a); mkWall(d, b); }
    else if (r < .8 && diff > .45) { for (const l of lanes) mkHurdle(d, l) }
    else { const l = pick(); for (let i = 0; i < 8; i++) mkGem(d + i * 1.6, l) }
    nextD += Math.max(11, 21 - diff * 9) + rnd() * 5;
  }
}

// ---------- state ----------
let st, mode = 'intro', paused = true, last = 0;
const P = { lane: 0, x: 0, y: 0, vy: 0, slide: 0, inv: 0, pow: 0, on: true, dj: 0 };
function reset(fromD) {
  clearObjs(); rnd = rng('realm-lane:' + KEY); nextD = 40; nextGate = GATE1;
  st = { d: 0, t: 0, speed: 11, gems: 0, hearts: 3, right: 0, asked: 0, stomps: 0, boss: null, cpD: 0, done: 0, count: 0 };
  if (fromD) { // checkpoint at a math gate: fast-forward the plan
    while (nextD < fromD) spawnTo(fromD); clearObjs(); st.d = fromD; st.cpD = fromD }
  Object.assign(P, { lane: 0, x: 0, y: 0, vy: 0, slide: 0, inv: 0, pow: 0, on: true, dj: 0 });
  bossMesh.visible = false; if (FIG) setAnim('run'); hud();
}

// ---------- boss ----------
const bossMesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('lane/boss/' + KEY + '.webp'), fog: false }));
bossMesh.scale.set(9.5, 9.9, 1); bossMesh.visible = false; scene.add(bossMesh);
const beamFx = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 1, 8), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .9 }));
beamFx.visible = false; scene.add(beamFx); let beamT = 0;
function startBoss() { st.boss = { hp: 3, t: 0, orbT: 2.5, gateT: 5, gates: 0, x: 0, hitT: 0 }; bossMesh.visible = true; SFX.boss(); say(`${esc(G.b)} blocks the road! Dodge the glitch orbs and run through the ⚡ gates. Every right answer blasts it!`, 5) }
function bossHit() { const b = st.boss; b.hp--; b.hitT = .5; beamT = .45; SFX.beam(); flash('💥 DIRECT HIT!', '#ffd23f'); if (b.hp <= 0) b.dieT = 1.2 }

// ---------- input ----------
const K = {};
function lane(d) { if (mode !== 'play') return; const n = Math.max(-1, Math.min(1, P.lane + d)); if (n !== P.lane) { P.lane = n; SFX.lane() } }
function jump() { if (mode !== 'play') return; if (P.on) { P.vy = 11.2; P.on = false; P.dj = 1; P.slide = 0; SFX.jump(); setAnim('jump', .22) } else if (P.dj) { P.vy = 9.5; P.dj = 0; SFX.jump(); setAnim('jump', .26) } }
function slide() { if (mode !== 'play') return; if (!P.on) { P.vy = Math.min(P.vy, -16); P.slideQ = 1; return } if (P.slide <= 0) { P.slide = .8; SFX.slide(); setAnim('slide', .2) } }
addEventListener('keydown', e => { if (e.repeat) return; const k = e.key;
  if (mode === 'play') { if (k === 'ArrowLeft' || k === 'a' || k === 'A') { lane(-1); e.preventDefault() } else if (k === 'ArrowRight' || k === 'd' || k === 'D') { lane(1); e.preventDefault() }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { jump(); e.preventDefault() } else if (k === 'ArrowDown' || k === 's' || k === 'S') { slide(); e.preventDefault() } }
  if ((k === 'p' || k === 'P' || k === 'Escape') && (mode === 'play' || mode === 'pause')) { mode === 'play' ? pause() : resume() } });
let sw = null;
cv.addEventListener('pointerdown', e => { sw = { x: e.clientX, y: e.clientY, t: performance.now(), used: false }; ensureAudio() });
cv.addEventListener('pointermove', e => { if (!sw || sw.used) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return; sw.used = true;
  if (Math.abs(dx) > Math.abs(dy)) lane(dx > 0 ? 1 : -1); else if (dy < 0) jump(); else slide() });
cv.addEventListener('pointerup', () => { if (sw && !sw.used && performance.now() - sw.t < 300) jump(); sw = null });
document.querySelectorAll('#pad [data-k]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); ensureAudio(); const k = b.dataset.k; if (k === 'L') lane(-1); else if (k === 'R') lane(1); else if (k === 'J') jump(); else slide() }));
$('pauseB').onclick = () => mode === 'play' ? pause() : (mode === 'pause' ? resume() : 0);

// ---------- overlays ----------
const ov = $('ov'), box = $('box');
function show(h) { box.innerHTML = h; ov.hidden = false } function hide() { ov.hidden = true }
let sayT = 0;
function say(html, sec) { $('mdT').innerHTML = html; $('mdB').hidden = false; sayT = sec || 4 }
let flashT = 0; function flash(t, c) { const f = $('flash'); f.textContent = t; f.style.color = c || '#fff'; f.hidden = false; f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; flashT = 1.1 }
function hud() { if (!st) return; $('hH').textContent = '❤'.repeat(Math.max(0, st.hearts)) + '♡'.repeat(Math.max(0, 3 - st.hearts)); $('hG').textContent = '💎 ' + st.gems; $('hM').textContent = '🧠 ' + st.right + '/' + st.asked;
  $('hD').textContent = Math.floor(st.d) + ' m'; $('hP').style.width = Math.min(100, st.d / LEN * 100) + '%';
  $('hPow').hidden = !(P.pow > 0); $('hPow').textContent = '⚡ POWER ' + Math.ceil(P.pow) + 's';
  const b = st.boss; $('hB').hidden = !b; if (b) $('hBh').textContent = '❤'.repeat(Math.max(0, b.hp)) }
function intro() {
  mode = 'intro'; paused = true; const best = SAVE.lv[KEY];
  show(`<div class="intro"><img src="lane/boss/${KEY}.webp" alt=""><div><div class="sk">World ${W} · ${esc(WNAME[W])}</div><h2>Lane Run: ${esc(G.d)}</h2>
  <p style="margin:0;font-weight:700">Run the road to <b>${esc(G.b)}</b>. Switch lanes, jump hurdles, slide under glitch beams, grab gems. Run through ⚡ Math Gates to solve a problem in the real game. Right answers power you up and blast the boss!</p></div></div>
  ${best ? `<p class="note">Best: ${'⭐'.repeat(best.stars)} · ${best.gems} gems</p>` : ''}
  <div class="sk" style="text-align:center;margin-top:8px">Pick your fighter</div>
  <div class="fighters" id="fpick">${FIGHTERS.map(c => `<button data-c="${c}" aria-pressed="${c === CHAR}" aria-label="${NAMES[c]}" style="background-image:url(ow/f-${c}.webp)"></button>`).join('')}</div>
  <p class="note" id="ld">Loading ${NAMES[CHAR]}…</p>
  <div class="row" style="justify-content:center"><button class="b y" id="go" disabled>▶ Start running</button></div>`);
  const ready = () => { const l = $('ld'); if (l) l.textContent = NAMES[CHAR] + ' is ready!'; const g = $('go'); if (g) g.disabled = false };
  useFighter(CHAR).then(ready).catch(e => { $('ld').textContent = 'Could not load the 3D fighter. Check your connection and reload.'; console.error(e) });
  $('fpick').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c; $('go').disabled = true; $('ld').textContent = 'Loading ' + NAMES[c] + '…';
    OW.ch = c; try { localStorage.setItem(OK, JSON.stringify(OW)) } catch (_) {} $('fpick').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); useFighter(c).then(ready) };
  $('go').onclick = () => { ensureAudio(); hide(); reset(); countdown(); if (!QUICK) lzLoad() };
}
function countdown() { mode = 'count'; paused = false; st.count = 3.2; say(`Ready, ${NAMES[CHAR]}? <b>Swipe</b> or use <kbd>←</kbd><kbd>→</kbd> to switch lanes, <kbd>↑</kbd> jump, <kbd>↓</kbd> slide. Run through the ⚡ gates and show me that math!`, 5) }
function pause() { mode = 'pause'; paused = true; show(`<h2>Paused</h2><div class="res"><span>📏 Distance</span><b>${Math.floor(st.d)} m</b><span>💎 Gems</span><b>${st.gems}</b><span>🧠 Math</span><b>${st.right} of ${st.asked}</b></div><div class="row"><a class="b" href="index.html#realm">🗺 World Map</a><button class="b" id="rs">↺ Restart</button><button class="b y" id="rsm">▶ Keep going</button></div>`);
  $('rsm').onclick = resume; $('rs').onclick = () => { hide(); reset(); countdown() }; $('rsm').focus() }
function resume() { hide(); mode = 'play'; paused = false }

// ---------- math challenges: the real arcade game opens inside the run ----------
const LZ = { el: $('lz'), f: $('lzF'), ready: false, failed: false, ok: 0, tries: 0, loading: false };
$('lzBoss').src = 'lane/boss/' + KEY + '.webp';
function lzHook() { try { const w = LZ.f.contentWindow; if (!w || !w.TDTrack || w.__rrHooked) return !!(w && w.__rrHooked); const orig = w.TDTrack.answer;
  w.TDTrack.answer = function (o) { const r = orig.apply(this, arguments); try { lzAnswer(o || {}) } catch (e) {} return r }; w.__rrHooked = 1; LZ.ready = true; return true } catch (e) { LZ.failed = true; return false } }
function lzLoad() { if (LZ.loading) return; LZ.loading = true; LZ.f.src = 'games/' + KEY + '/index.html?runner=1';
  LZ.f.addEventListener('load', () => { let n = 0; const iv = setInterval(() => { if (lzHook() || ++n > 40) { clearInterval(iv); if (!LZ.ready) LZ.failed = true } }, 150) }) }
function lzAnswer(o) { if (LZ.el.hidden) return; if (o.ok) { LZ.ok = 1; $('lzSt').className = 'lz-st ok'; $('lzSt').textContent = st.boss ? '✅ Correct! Your power beam is charged' : '✅ Correct! Power Crystal earned'; SFX.power(); $('lzBack').disabled = false; $('lzBack').focus() }
  else { LZ.tries++; $('lzSt').className = 'lz-st'; $('lzSt').textContent = LZ.tries >= 3 ? 'Keep learning, or head back to the run' : 'Not yet. Use the steps and try again (' + LZ.tries + ')'; if (LZ.tries >= 3) $('lzBack').disabled = false } }
function lzOpen() { LZ.ok = 0; LZ.tries = 0; $('lzSt').textContent = ''; $('lzBack').disabled = true;
  $('lzMsg').textContent = LZ.opened ? 'Solve the next problem in ' + G.d + '. Get one right to power up!' : 'Pick a level in the game, then solve a problem. Mr. Dallas walks you through it. Get one right to power up!'; LZ.opened = 1;
  LZ.el.hidden = false; document.body.style.overflow = 'hidden'; SFX.q() }
function lzAudio() { try { const d = LZ.f.contentDocument; d.querySelectorAll('audio,video').forEach(a => { try { a.pause() } catch (e) {} }); const w = LZ.f.contentWindow; w.TDCoach && w.TDCoach.stop && w.TDCoach.stop(); w.speechSynthesis && w.speechSynthesis.cancel() } catch (e) {} }
$('lzBack').onclick = () => { lzAudio(); LZ.el.hidden = true; document.body.style.overflow = ''; answered(!!LZ.ok) };
let curQ = null, tries = 0;
function ask() { st.asked++; paused = true; mode = 'q';
  if (LZ.ready && !LZ.failed && !QUICK && !BOT) { lzOpen(); return }
  if (BOT) { answered(Math.random() < .7); return }
  SFX.q(); curQ = QG.make(SKILLS[KEY]); tries = 0;
  show(`<div class="sk">⚡ Math gate · ${esc(curQ.sn)}</div><h2>${st.boss ? 'Charge your power beam!' : 'Power-up question!'}</h2><div class="q">${curQ.q}</div>${curQ.note ? `<p class="note">${esc(curQ.note)}</p>` : ''}
  <input id="ans" inputmode="text" autocomplete="off" aria-label="Your answer"><div class="kp" id="kp">${['1','2','3','4','5','6','7','8','9','0','.','/','R',' ','⌫'].map(k => `<button data-v="${k}">${k === ' ' ? 'space' : k}</button>`).join('')}</div>
  <div class="fb" id="fb" aria-live="polite"></div><div class="row"><button class="b y" id="sub">Check ✓</button></div>`);
  const a = $('ans'); setTimeout(() => { if (matchMedia('(pointer:fine)').matches) a.focus() }, 50);
  $('kp').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; a.value = v === '⌫' ? a.value.slice(0, -1) : a.value + v };
  a.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check() } }); $('sub').onclick = check }
function check() { const a = $('ans'), fb = $('fb'); if (!a.value.trim()) { fb.className = 'fb no'; fb.textContent = 'Type an answer first.'; return }
  if (QG.check(curQ, a.value)) { SFX.power(); fb.className = 'fb ok'; fb.innerHTML = '✅ Correct!'; a.disabled = true; $('sub').textContent = 'Run! ▶'; $('sub').onclick = () => { hide(); answered(true) }; setTimeout(() => $('sub').focus(), 30) }
  else { tries++; if (tries < 2) { fb.className = 'fb no'; fb.textContent = 'Not yet. Check your work and try once more.'; a.select(); return }
    fb.className = 'fb no'; fb.innerHTML = `The answer is <b style="color:#ffd23f">${curQ.a}</b>. You'll get the next one!`; a.disabled = true; $('sub').textContent = 'Keep running ▶'; $('sub').onclick = () => { hide(); answered(false) }; setTimeout(() => $('sub').focus(), 30) } }
function answered(ok) { mode = 'play'; paused = false; if (ok) { st.right++; if (st.boss) bossHit(); else { P.pow = 8; st.gems += 5; if (st.hearts < 3) st.hearts++; flash('⚡ POWER!', '#ffd23f') } } else if (st.boss) flash('The boss blocked it!', '#ff9fb3'); hud() }

function finish(beat) { if (st.done) return; st.done = 1; mode = 'done'; paused = true; SFX.win();
  const pct = st.asked ? st.right / st.asked : 0; const stars = 1 + (st.asked >= 2 && pct >= .6 ? 1 : 0) + (st.asked >= 3 && pct >= .8 ? 1 : 0);
  const prev = SAVE.lv[KEY] || {}; SAVE.lv[KEY] = { stars: Math.max(stars, prev.stars || 0), gems: Math.max(st.gems, prev.gems || 0), right: (prev.right || 0) + st.right, asked: (prev.asked || 0) + st.asked, at: Date.now() }; save();
  const u = URLS[KEY];
  show(`<div class="intro"><img src="lane/boss/${KEY}.webp" alt=""><div><h2>${beat ? esc(G.b) + ' is beaten!' : esc(G.b) + ' ran away!'}</h2><p style="margin:0;font-weight:800">${beat ? 'Your math blasted it off the road.' : 'It escaped this time. More right answers blast it next run.'} Beat it in the real game to win the crystal shard.</p></div></div>
  <div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
  <div class="res"><span>🧠 Math right</span><b>${st.right} of ${st.asked}</b><span>💎 Gems</span><b>${st.gems}</b><span>👾 Glitchlings stomped</span><b>${st.stomps}</b><span>📏 Distance</span><b>${Math.floor(st.d)} m</b></div>
  <p class="note">⭐⭐ = 60% of the math right · ⭐⭐⭐ = 80% right (3+ questions)</p>
  <div class="row"><button class="b" id="again">↺ Run again</button><a class="b" href="index.html#realm">🗺 World Map</a>${u ? `<a class="b y" href="${esc(u)}" target="_blank" rel="noopener">⚔️ Fight ${esc(G.b)}</a>` : ''}</div>`);
  $('again').onclick = () => { hide(); reset(); countdown() } }
function gameOver() { mode = 'over'; paused = true; SFX.hurt(); setAnim('run');
  show(`<h2>Out of hearts!</h2><p style="font-weight:800">The Glitch got you this time. Math Gates give hearts back.</p><div class="res"><span>📏 Distance</span><b>${Math.floor(st.d)} m</b><span>🧠 Math</span><b>${st.right} of ${st.asked}</b><span>💎 Gems</span><b>${st.gems}</b></div>
  <div class="row"><a class="b" href="index.html#realm">🗺 World Map</a>${st.cpD ? '<button class="b" id="cp">⚡ From the last gate</button>' : ''}<button class="b y" id="again">↺ Try again</button></div>`);
  $('again').onclick = () => { hide(); reset(); countdown() }; if ($('cp')) $('cp').onclick = () => { const d = st.cpD; hide(); reset(d); countdown() }; $('again').focus() }

// ---------- simulation ----------
function hurt(o) { if (P.inv > 0 || P.pow > 0) { if (o) smash(o); return } st.hearts--; P.inv = 1.6; SFX.hurt(); flash('OUCH!', '#ff9fb3'); if (o) smash(o); st.speed = Math.max(10, st.speed - 2); hud(); if (st.hearts <= 0) gameOver() }
const bits = [];
function smash(o) { o.dead = 1; scene.remove(o.mesh); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(shared.gem, o.t === 'walk' ? shared.hurM : shared.gemM); m.scale.setScalar(.45); m.position.set(o.x, .8, 0); scene.add(m); bits.push({ m, vx: (Math.random() - .5) * 6, vy: 3 + Math.random() * 5, vz: (Math.random() - .3) * 6, l: .8 }) } }
function step(dt) {
  if (mode === 'count') { st.count -= dt; const n = Math.ceil(st.count); if (n !== st.cn) { st.cn = n; if (n > 0) { flash(String(n), '#fff'); SFX.count() } else { flash('GO!', '#2ee59d'); SFX.go(); mode = 'play' } } }
  const moving = mode === 'play';
  st.t += dt;
  if (moving) {
    const sp = st.boss ? Math.min(st.speed, 14) : Math.min(22, 11 + st.t * .09); st.speed += (sp + (P.pow > 0 ? 3 : 0) - st.speed) * Math.min(1, dt * 1.5);
    st.d += st.speed * dt; if (P.inv > 0) P.inv -= dt; if (P.pow > 0) P.pow -= dt;
    // vertical
    if (!P.on) { P.vy -= 32 * dt; P.y += P.vy * dt; if (P.y <= 0) { P.y = 0; P.vy = 0; P.on = true; if (P.slideQ) { P.slideQ = 0; P.slide = .8; SFX.slide(); setAnim('slide', .2) } else setAnim('run') } }
    if (P.slide > 0) { P.slide -= dt; if (P.slide <= 0 && P.on) setAnim('run') }
    if (!st.boss && st.d >= LEN) startBoss();
    spawnTo(st.d + 95);
  }
  P.x += (P.lane * LANE - P.x) * Math.min(1, dt * 14);
  // boss behaviour
  const b = st.boss;
  if (b && b.dieT > 0) { b.dieT -= dt; if (b.dieT <= 0) { finish(true); return } }
  if (b && moving) { b.t += dt; b.orbT -= dt; b.gateT -= dt; if (b.hitT > 0) b.hitT -= dt;
    b.x += ((P.lane * LANE * .6) - b.x) * dt * .8;
    if (b.orbT <= 0 && b.hp > 0) { b.orbT = Math.max(.9, 1.7 - (3 - b.hp) * .25); const l = [-1, 0, 1][Math.floor(Math.random() * 3)]; const o = mkOrb(st.d + 34, l); o.warn = 1 }
    if (b.gateT <= 0 && b.hp > 0) { b.gateT = 7.5; b.gates++; if (b.gates > 7) { finish(false); return } mkGate(st.d + 40, true) } }
  // objects
  const hy0 = P.y, hy1 = P.y + (P.slide > 0 ? .8 : 1.7);
  for (const o of objs) { if (o.dead) continue;
    if (o.v && moving) o.d -= o.v * dt; // walkers and orbs come toward you
    const z = -(o.d - st.d); o.mesh.position.set(o.x, o.mesh.position.y, z);
    if (o.t === 'gem') { o.mesh.rotation.y += dt * 3; o.mesh.position.y = o.y + Math.sin(st.t * 4 + o.d) * .08;
      if (P.pow > 0 && z > -9 && z < 2) { o.x += (P.x - o.x) * Math.min(1, dt * 8) } }
    if (o.t === 'walk') { o.spr.position.y = .6 + Math.abs(Math.sin(st.t * 9 + o.d)) * .12 }
    if (o.t === 'gate') o.mesh.children[1].material.opacity = .14 + Math.sin(st.t * 5) * .06;
    if (z > 9) { o.dead = 1; scene.remove(o.mesh); continue }
    if (!moving || Math.abs(z) > o.len / 2 + .35) continue;
    if (o.t === 'gate') { o.dead = 1; scene.remove(o.mesh); st.cpD = Math.max(st.cpD, Math.floor(o.d) - 25); ask(); break }
    const hitX = o.lane === 9 || Math.abs(P.x - o.x) < (o.t === 'gem' ? .9 : 1.05);
    if (!hitX) continue;
    if (o.t === 'gem') { if (Math.abs((o.mesh.position.y) - (hy0 + .9)) < 1.3) { o.dead = 1; scene.remove(o.mesh); st.gems++; SFX.gem(); hud() } continue }
    if (hy1 <= o.y0 + .02 || hy0 >= o.y1 - .02) continue;
    if (o.t === 'walk' && !P.on && P.vy < 0 && P.y > .45) { smash(o); st.stomps++; P.vy = 9; P.dj = 1; SFX.stomp(); flash('STOMP!', '#fff'); continue }
    if (o.t === 'walk' && P.slide > 0) { smash(o); st.stomps++; SFX.stomp(); continue }
    hurt(o) }
  objs = objs.filter(o => !o.dead);
  for (const p of bits) { p.l -= dt; p.vy -= 18 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.m.rotation.x += dt * 8; if (p.l <= 0) scene.remove(p.m) }
  for (let i = bits.length - 1; i >= 0; i--) if (bits[i].l <= 0) bits.splice(i, 1);
  // scenery + road scroll
  roadT.offset.y = (st.d / 3.6) % 1;
  props.forEach((m, i) => { m.position.z = ((st.d + i * 5) % 220) - 210 })
  if (MD) { const z = -(MD.d - st.d); MD.wrap.position.set(RW / 2 + 1.2, 0, z); MD.wrap.visible = z < 10; MD.mixer.update(dt) }
  // player
  player.position.set(P.x, P.y, 0); player.rotation.z = (P.lane * LANE - P.x) * -.08; player.visible = !(P.inv > 0 && Math.floor(P.inv * 12) % 2);
  if (FIG) { FIG.mixer.update(moving || mode === 'count' ? dt * (mode === 'count' ? .5 : Math.max(.9, st.speed / 13)) : 0);
    if (FIG.hover) { FIG.wrap.rotation.x = -.25; FIG.wrap.position.y = .25 + Math.sin(st.t * 6) * .08; FIG.wrap.scale.y = P.slide > 0 ? .5 : 1 } }
  aura.visible = P.pow > 0; aura.material.opacity = .15 + Math.sin(st.t * 10) * .07;
  shadow.position.set(P.x, .02, 0); shadow.scale.setScalar(Math.max(.4, 1 - P.y * .25));
  // boss visuals
  if (b) { bossMesh.position.set(b.x, 5.4 + Math.sin(st.t * 2) * .5, -26); bossMesh.material.color.setHex(b.hitT > 0 ? 0xff8080 : 0xffffff);
    if (b.hp <= 0) { bossMesh.material.opacity = Math.max(0, (bossMesh.material.opacity || 1) - dt); bossMesh.material.transparent = true; bossMesh.scale.multiplyScalar(1 + dt * .6) } }
  if (beamT > 0) { beamT -= dt; beamFx.visible = true; const a = new THREE.Vector3(P.x, P.y + 1.2, 0), c = bossMesh.position.clone(); const mid = a.clone().add(c).multiplyScalar(.5); beamFx.position.copy(mid); beamFx.scale.set(1, a.distanceTo(c), 1); beamFx.lookAt(c); beamFx.rotateX(Math.PI / 2) } else beamFx.visible = false;
  // camera
  const cx = P.x * .55; cam.position.set(cx, 3.4 + P.y * .35, 6.4); cam.lookAt(P.x * .35, 1.3 + P.y * .2, -9);
  bg.position.x = cx * .3;
  if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('mdB').hidden = true }
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) $('flash').hidden = true }
  if (moving && Math.floor(st.t * 10) % 3 === 0) hud();
  if (BOT && moving) bot();
}
// simple test bot (localhost only via ?bot=1): looks ahead and dodges
function bot() { const ahead = objs.filter(o => !o.dead && o.t !== 'gem' && o.t !== 'gate' && (o.d - st.d) > 0 && (o.d - st.d) < 9).sort((a, b) => a.d - b.d);
  const blocked = l => ahead.some(o => (o.lane === l || o.lane === 9) && (o.t === 'wall' || o.t === 'orb') && (o.d - st.d) < 9);
  if (blocked(P.lane)) { const opts = [-1, 0, 1].filter(l => !blocked(l)).sort((a, b) => Math.abs(a - P.lane) - Math.abs(b - P.lane)); if (opts.length) { const t = opts[0]; if (t !== P.lane) lane(Math.sign(t - P.lane)) } }
  const near = ahead.find(o => (o.lane === P.lane || o.lane === 9 || Math.abs(o.x - P.x) < 1) && (o.d - st.d) < 3.2 + st.speed * .06);
  if (near) { if (near.t === 'beam') { if (P.slide <= 0) slide() } else if ((near.t === 'hurdle' || near.t === 'walk') && P.on && (near.d - st.d) < 2.6 + st.speed * .05) jump() } }

function loop(now) { const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; if (!paused && st) step(dt); else if (FIG && mode === 'intro') { FIG.mixer.update(dt) } R.render(scene, cam); requestAnimationFrame(loop) }
window.__LN = { get st() { return st }, get P() { return P }, get mode() { return mode }, objs: () => objs, lane, jump, slide, ask, finish, reset, startBoss, LEN,
  sim(n, fn) { for (let i = 0; i < n; i++) { fn && fn(); if (mode === 'q') { answered(true) } if (mode === 'over' || mode === 'done') return mode; if (!paused) step(1 / 60) } return mode } };
resize(); reset(); intro(); requestAnimationFrame(loop);
// preview the fighter on the intro screen
cam.position.set(0, 2.2, 4.2); cam.lookAt(0, 1.1, 0);

})();
