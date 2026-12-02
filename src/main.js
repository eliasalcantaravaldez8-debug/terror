// ENTRE SOMBRAS — jogo de mundo aberto 3D (Three.js / WebGL).
import * as THREE from 'three';
import { GRADED_TONEMAPPING } from './grade.js';
import { Grass } from './grass.js';
import { Batcher } from './geo.js';
import { CollisionWorld } from './collision.js';
import { City, LAYOUT, N, P, ROAD, HALF, roadC, blockC, BLOCK, CURB } from './city.js';
const P_ = P;
import { Zones } from './zones.js';
import { PLACES, BW, bwRoad, bwRoadZ, bwBlock, bwBlockZ, RIVER, inBlackwood } from './places.js';
import { Blackwood, BW_LAYOUT } from './blackwood.js';
import { buildFloor, removeFloor, floorOptions, floorCount } from './elevator.js';
import { Beach } from './beach.js';
import { Westhaven, WH_LAYOUT, whSignal } from './westhaven.js';
import { WH, whRoad, whRoadZ, whBlock, whBlockZ, BAY, PINES, inWesthaven, BEACH, inBeach } from './places.js';
import { Story } from './story.js';
import { Phone, VIBE } from './phone.js';
import { ETHAN_MISSIONS } from './missions_ethan.js';
import { RYAN_MISSIONS } from './missions_ryan.js';
import { SIDE_MISSIONS, rachaOpen } from './missions_side.js';
import { ChaseDriver, RouteDriver, PoliceDriver } from './drivers.js';
import { Humanoid } from './humanoid.js';
import { sfx } from './audio.js';
import * as SAVE from './save.js';
import { CustomShop } from './custom.js';
import { PerfMeter } from './perf.js';
import { Weapons, WEAPONS, WEAPON_ORDER, weaponIcon } from './weapons.js';
import { Airplane } from './plane.js';
import { UltraPost } from './post.js';
import { itemIcon, handItem } from './products.js';
import { shopKind } from './city.js';
import { Vehicle, CAR_COLORS, updateSirens, MOTO_TYPES, CAR_LIST, CAR_TYPES, debugWheelClip } from './vehicle.js';
import { Player } from './player.js';
import { ThirdPersonCamera } from './camera.js';
import { NPC } from './npc.js';
import { CHARACTERS, randomPedestrian, shopkeeperLook, policeLook, SHOP_LINES, PED_LINES, POLICE_LINES } from './characters.js';
import { TrafficLights, spawnTraffic } from './traffic.js';
import { Sky, TIMES } from './sky.js';
import { EngineAudio, crowdAmbience } from './audio.js';
import { Stadium, ST, TROPHIES } from './stadium.js';
import { Praca } from './praca.js';
import { Voice } from './voice.js';
import { Weather } from './weather.js';
import { TouchControls, TOUCH_DEVICE } from './touch.js';
import { PEOPLE_MODELS, requestPerson, peopleReady, RealSkin } from './people.js';
import { Match, AWAYS } from './football.js';
import { Fx } from './fx.js';
import { Pet, BREEDS, DOG_NAMES, CAT_NAMES, warmBreeds, breedReady } from './animals.js';
import { mats as _mats } from './materials.js';
import { rand, pick, setSeed, rr, glowTex, blobTex } from './textures.js';

// ---------------- CONFIGURAÇÕES ----------------
const DEFAULTS = { sensitivity: 1.0, invertY: false, quality: 'media', autoFollow: true, fov: 68, showFps: true, time: 'entardecer', sound: true, adaptive: true, autoDialog: false, freeWeapons: true, voiceVol: 1 };
function loadSettings() {
  const base = { ...DEFAULTS, ...(TOUCH_DEVICE ? { quality: 'baixa', showFps: false } : {}) }; // celular: começa na qualidade Baixa (dá para mudar nas opções)
  try { return { ...base, ...JSON.parse(localStorage.getItem('entreSombras.settings') || '{}') }; } catch (e) { return base; }
}
function saveSettings() { try { localStorage.setItem('entreSombras.settings', JSON.stringify(settings)); } catch (e) { /* ignora */ } }
const settings = loadSettings();
const QUALITY = {
  baixa: { label: 'Baixa', pr: 0.75, aa: false, shadows: false, size: 512, extent: 40, peds: 40, traffic: 14, far: 320, lamps: 0, soft: false, grass: 0, shadowEvery: 1 },
  media: { label: 'Média', pr: 1.0, aa: false, shadows: true, size: 2048, extent: 42, peds: 70, traffic: 24, far: 400, lamps: 4, soft: false, grass: 48, shadowEvery: 2 },
  alta: { label: 'Alta', pr: Math.min(window.devicePixelRatio || 1, 1.5), aa: true, shadows: true, size: 2048, extent: 60, peds: 95, traffic: 32, far: 480, lamps: 8, soft: true, grass: 75, shadowEvery: 1 },
  // ULTRA: placas dedicadas (RX 580, GTX 1060 ou melhor): resolução cheia, sombras 4096 maiores, MSAA 4x + bloom,
  // mais luzes reais, grama densa e distante, mais pessoas e carros, objetos detalhados até mais longe
  ultra: { label: 'Ultra', pr: Math.min(window.devicePixelRatio || 1, 2), aa: false, shadows: true, size: 4096, extent: 75, peds: 115, traffic: 40, far: 650, lamps: 14, soft: true, grass: 115, shadowEvery: 1, ultra: true, lodMul: 1.8 },
};
const Q = QUALITY[settings.quality] || QUALITY.media;
Humanoid.detail = { baixa: 0, media: 1, alta: 2, ultra: 2 }[settings.quality] ?? 1;
const LODM = Q.lodMul || 1; // distâncias de detalhe (maiores no Ultra)

const $ = (id) => document.getElementById(id);
const loadingText = (t) => { const el = $('loading-text'); if (el) el.textContent = t; };
// qualquer erro antes de o jogo ficar pronto aparece escrito na tela (em vez de tela preta)
function showLoadError(msg) { if (G.ready) return; loadingText('Erro ao carregar: ' + msg); const h = $('loading-hint'); if (h) h.innerHTML = 'Tente atualizar a página. Se continuar, mande um print desta tela para o desenvolvedor.<br>Navegador: ' + navigator.userAgent.replace(/[<>]/g, ''); G.error = G.error || msg; }
window.addEventListener('error', (e) => { const m = e.message || ''; if (/WebAssembly|ResizeObserver/.test(m)) return; showLoadError(m || 'erro desconhecido'); });
window.addEventListener('unhandledrejection', (e) => { const m = String((e.reason && e.reason.message) || e.reason || ''); if (/WebAssembly|models\//.test(m)) return; showLoadError(m); });

// ---------------- RENDERIZADOR ----------------
const renderer = new THREE.WebGLRenderer({ antialias: Q.aa, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.pr);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = GRADED_TONEMAPPING; // ACES + correção de cor (grade.js), sem custo extra
renderer.shadowMap.enabled = Q.shadows;
renderer.shadowMap.type = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
// identifica a placa de vídeo (mostrado no menu de opções)
let gpuName = '';
try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpuName = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { gpuName = ''; }
let pixelRatio = Q.pr;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(settings.fov, window.innerWidth / window.innerHeight, 0.1, Q.far);
let post = null; try { if (Q.ultra) post = new UltraPost(renderer, scene, camera); } catch (e) { console.warn('Pós-processamento indisponível', e); post = null; }
const renderFrame = () => { if (post) post.render(G.sky ? G.sky.night || 0 : 0); else renderer.render(scene, camera); };
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight); if (post) post.setSize();
});

const G = {}; // estado global do jogo (exposto para testes em window.game)
window.game = G; G.THREE = THREE; G.mats = () => _mats(); G.debugWheelClip = debugWheelClip; G.CAR_TYPES = CAR_TYPES;
G.freeWeapons = settings.freeWeapons;

async function build() {
  const t0 = performance.now();
  // etapas com porcentagem: a tela atualiza entre uma e outra (antes ficava tudo congelado até terminar)
  const stage = async (t, pct) => { loadingText(`${t} — ${pct}%`); const bar = $('loading-bar'); if (bar) bar.style.width = pct + '%'; await new Promise((r) => setTimeout(r, 0)); };
  await stage('Preparando o mundo', 3);
  const world = new CollisionWorld();
  const sky = new Sky(scene, renderer, Q.far); if (post) post.attachSky(sky);
  sky.setShadows(Q.shadows, Q.size, Q.extent);
  const city = new City(scene, world); city.lodMul = LODM;
  await stage('Gerando Los Valles', 8);
  city.build();
  await stage('Construindo prisão, aeroporto e zona industrial', 42);
  const zones = new Zones(scene, world, city);
  zones.build();
  await stage('Gerando Blackwood', 52);
  const blackwood = new Blackwood(scene, world, city);
  blackwood.build();
  await stage('Gerando Westhaven, a ponte e o estádio', 60);
  const westhaven = new Westhaven(scene, world, city); G.westhaven = westhaven;
  if (G.onWesthavenBuild) G.onWesthavenBuild(westhaven); westhaven.build();
  const beach = new Beach(scene, world, city); G.beach = beach; // prainha na margem leste da baía
  city.landmarks.push({ name: 'Prainha da Baía', x: BEACH.dry + 14, z: (BEACH.z0 + BEACH.z1) / 2, kind: 'park' });
  await stage('Plantando árvores e grama', 78);
  city.buildTrees();
  // grama 3D (não na qualidade Baixa)
  const grass = Q.grass ? new Grass(scene, city.grassRects, (x, z) => world.groundFn(x, z), { radius: Q.grass, spacing: Q.grass > 60 ? 1.05 : 1.25 }) : null;
  Batcher.recordHard = false; Batcher.hardGrid.clear();
  await stage('Estacionando carros e motos', 85);
  setSeed(777);
  const cars = []; const drivers = [];
  const makeCar = (type, color) => {
    const c = new Vehicle(type, color ?? pick(CAR_COLORS), world);
    scene.add(c.group); world.dynamic.add(c); cars.push(c); return c;
  };
  const eh = city.ethanHouse;
  // vitrine: Fúria V12, Besouro e Coupé estacionados na rua em frente à casa
  const sz = roadC(3) - 4.75; const showcase = [['furia', 0xd8a010, eh.door[0] + 9, sz], ['besouro', 0x6aa8c8, eh.door[0] - 6, sz], ['coupe', 0xb01818, eh.door[0] - 13, sz], ['supercarro', 0xd89a10, eh.door[0] - 21, sz], ['moto_esportiva', 0x1a1a1a, eh.door[0] + 15, sz], ['moto_custom', 0x5a1010, eh.door[0] + 17, sz], ['scooter', 0x2a6ab0, eh.door[0] + 19, sz]];
  const cleared = city.parkedCars.filter((pc) => !showcase.some((sc) => Math.hypot(pc.x - sc[2], pc.z - sc[3]) < 7));
  // carro estacionado não pode nascer dentro de poste, muro, banca ou casa: confere o espaço antes
  const blocked = (pc) => { const f = [Math.sin(pc.heading), Math.cos(pc.heading)], g0 = world.groundFn(pc.x, pc.z); for (let k = -1; k <= 1; k++) { const px = pc.x + f[0] * 1.6 * k, pz = pc.z + f[1] * 1.6 * k; for (const bx of world.query(px - 0.75, pz - 0.75, px + 0.75, pz + 0.75)) { if (bx.maxY <= g0 + 0.35 || bx.minY >= g0 + 1.3) continue; const cx = Math.max(bx.minX, Math.min(px, bx.maxX)), cz = Math.max(bx.minZ, Math.min(pz, bx.maxZ)); if (Math.hypot(px - cx, pz - cz) < 0.75) return true; } } return false; };
  for (const pc of cleared) { if (blocked(pc)) continue; const c = makeCar(rand() < 0.14 ? pick(MOTO_TYPES) : pc.type); c.place(pc.x, pc.z, pc.heading); c.parked = true; }
  for (const [type, color, x, z] of showcase) { const c = makeCar(type, color); c.place(x, z, -Math.PI / 2); c.parked = true; c.fuel = 1; }
  // SUPERCARROS espalhados pelas três cidades, cada um de uma cor (substituem carros estacionados comuns)
  { const colors = [0xb01818, 0x1f8a3a, 0xe0b414, 0x1d4fb8, 0x111111, 0xf2f2f2, 0xe86a10, 0x7a2aa8];
    const zones = [[0, 0, 160], [-1150, 0, 300], [640, 0, 150], [-330, -200, 120]]; // centro de Los Valles, Westhaven, Blackwood, aeroporto
    const cand = cars.filter((c) => c.parked && !c.T.moto && c.type !== 'supercarro' && c.type !== 'police' && Math.hypot(c.x - eh.door[0], c.z - eh.door[1]) > 60);
    const chosen = []; let ci = 0;
    for (const [zx, zz, zr] of zones) { const inZone = cand.filter((c) => Math.hypot(c.x - zx, c.z - zz) < zr && !chosen.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 60));
      for (let k = 0; k < 2 && inZone.length; k++) { const c = inZone.splice(Math.floor(rand() * inZone.length), 1)[0]; chosen.push(c); } }
    for (const c of chosen) { const [x, z, h] = [c.x, c.z, c.heading]; scene.remove(c.group); world.dynamic.delete(c); cars.splice(cars.indexOf(c), 1);
      const s2 = makeCar('supercarro', colors[ci++ % colors.length]); s2.place(x, z, h); s2.parked = true; }
    G.supercarSpots = chosen.map((c) => [Math.round(c.x), Math.round(c.z)]); }
  const ethanCar = makeCar('sedan', 0x1d3f72);
  ethanCar.place(eh.driveway[0], eh.driveway[1], eh.heading + Math.PI);
  ethanCar.owner = 'Ethan'; ethanCar.fuel = 1;
  const player = new Player(scene, world, CHARACTERS.ethan.look);
  player.place(eh.door[0], eh.door[1] + 3.5, 0);
  drivers.push(...spawnTraffic(Q.traffic, (type) => makeCar(type), player));
  await stage('Chamando os moradores', 92);
  const npcs = [];
  for (const s of city.shopkeepers) npcs.push(new NPC(scene, world, shopkeeperLook(), { name: 'Atendente — ' + s.shop, role: 'shop', lines: [pick(SHOP_LINES), pick(SHOP_LINES)], x: s.x, z: s.z, heading: s.heading }));
  for (const p of city.npcs) if (p.kind === 'police') npcs.push(new NPC(scene, world, policeLook(), { name: 'Policial', role: 'police', lines: POLICE_LINES, x: p.x, z: p.z, behavior: 'patrol' }));
  const loops = city.pedLoops.filter((l) => l.cx > -830); // Westhaven tem pedestres próprios (aparecem quando o jogador está lá)
  for (let i = 0; i < Q.peds; i++) {
    const loop = loops[Math.floor(rand() * loops.length)];
    npcs.push(new NPC(scene, world, randomPedestrian(), { name: 'Pedestre', role: 'ped', lines: [pick(PED_LINES)], behavior: 'loop', loop }));
  }
  // mar em volta do mapa (vista do avião: Los Valles vira uma ilha)
  { const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x1d4a6a, shininess: 90, specular: 0x557788 }));
    sea.position.set(200, -0.6, 0); sea.receiveShadow = false; sea.matrixAutoUpdate = false; sea.updateMatrix(); scene.add(sea); }
  // avião no pátio do aeroporto
  const plane = new Airplane(world); scene.add(plane.group); plane.place(...zones.spots.planePark); world.dynamic.add(plane);
  // enfermeira na recepção do hospital e policial no balcão da delegacia
  if (city.hospitalNurse) { const [x, z, h] = city.hospitalNurse; npcs.push(new NPC(scene, world, { ...randomPedestrian('casual'), female: true, skirt: null, hairStyle: 'bun', shirt: 0xe8f4f0, pants: 0xe8f4f0, jacket: null, longSleeve: false }, { name: 'Enfermeira', role: 'story-static', lines: ['Bem-vindo ao Hospital Los Valles.', 'Atendimento médico custa R$ 150.'], x, z, heading: h, behavior: 'stand' })); }
  if (city.policeDesk) { const [x, z, h] = city.policeDesk; npcs.push(new NPC(scene, world, policeLook(), { name: 'Policial de plantão', role: 'police', lines: ['Delegacia de Los Valles. Em que posso ajudar?', 'Se for fazer boletim, pegue uma senha.'], x, z, heading: h, behavior: 'stand' })); }
  // penitenciária: presos nas celas (e alguns no pátio) e guardas fazendo ronda
  { const Z = zones.spots; const jump = { shirt: 0xe0701a, pants: 0xe0701a, jacket: null, hat: null, longSleeve: false };
    const guardLook = () => ({ ...policeLook(), shirt: 0x3a4048, pants: 0x2a2e34, hatColor: 0x2a2e34 });
    const plines = ['Ei, você aí! Me tira daqui!', 'Sete anos... e ainda contando.', 'Não olha pra mim.', 'Aqui dentro o tempo não passa.', 'Tem cigarro?', 'Eu sou inocente, juro.'];
    (Z.prisonCells || []).forEach(([x, z, h], i) => { if (i % 3 === 2) return;
      const n = new NPC(scene, world, { ...randomPedestrian('casual'), female: false, skirt: null, ...jump, hairStyle: pick(['short', 'bald']) }, { name: 'Preso', role: 'prisoner', lines: [pick(plines), pick(plines)], x, z, heading: h, behavior: 'stand' });
      npcs.push(n); });
    for (let i = 0; i < 4; i++) { const [px, pz] = Z.prisonGateIn; npcs.push(new NPC(scene, world, { ...randomPedestrian('casual'), female: false, skirt: null, ...jump, hairStyle: 'short' }, { name: 'Preso', role: 'prisoner', lines: [pick(plines)], x: px - 18 - i * 3, z: pz + (i % 2 ? 14 : -14), behavior: 'patrol' })); }
    const gl = ['Circulando.', 'Visita só no domingo.', 'Nada de gracinha aqui dentro.'];
    npcs.push(new NPC(scene, world, guardLook(), { name: 'Guarda', role: 'police', lines: gl, x: Z.prisonCorridor[0] - 3, z: Z.prisonCorridor[1], behavior: 'patrol' }));
    npcs.push(new NPC(scene, world, guardLook(), { name: 'Guarda', role: 'police', lines: gl, x: Z.prisonCorridor[0] + 5, z: Z.prisonCorridor[1], behavior: 'patrol' }));
    npcs.push(new NPC(scene, world, guardLook(), { name: 'Guarda', role: 'police', lines: gl, x: Z.prisonDesk[0], z: Z.prisonDesk[1], heading: Math.PI / 2, behavior: 'stand' }));
    for (const dz of [-16, 16]) npcs.push(new NPC(scene, world, guardLook(), { name: 'Guarda', role: 'police', lines: gl, x: Z.prisonGateIn[0] - 10, z: Z.prisonGateIn[1] + dz, behavior: 'patrol' }));
    const pc = makeCar('police'); pc.place(Z.prisonGarageCar[0], Z.prisonGarageCar[1], Math.PI); pc.parked = true; pc.fuel = 1; }
  // traficantes nos becos (vendedor + vigia) — personagens de ambiente
  for (const a of city.alleys || []) {
    const hood = () => ({ ...randomPedestrian('casual'), female: false, skirt: null, hat: rand() < 0.6 ? 'hood' : 'cap', hatColor: pick([0x141416, 0x2a2a2e, 0x3a1a1a]), shirt: pick([0x1a1a1a, 0x2a2a3a, 0x3a3a3a]), pants: pick([0x1a1a1a, 0x2a3a5a]), jacket: rand() < 0.5 ? 0x111111 : null, hairStyle: 'short', longSleeve: true });
    const d = new NPC(scene, world, hood(), { name: 'Traficante', role: 'dealer', lines: ['Psiu... tá procurando o quê?', 'Aqui é ponto, parceiro. Se não vai comprar, vaza.', 'Tá com cara de polícia, hein.', 'Fala baixo. Tem olho em todo canto.'], x: a.x + 0.6, z: a.z, heading: a.heading + Math.PI, behavior: 'stand' });
    const l = new NPC(scene, world, hood(), { name: 'Vigia', role: 'dealer', lines: ['Circulando, circulando.', 'Não vi nada, não sei de nada.', 'Olha a viatura, hein...'], x: a.mouth[0] - 0.8, z: a.mouth[1], heading: a.heading + Math.PI, behavior: 'stand' });
    d.alley = a; l.alley = a; npcs.push(d, l);
  }
  if (city.bank) { const B = city.bank; const gd = new NPC(scene, world, { ...policeLook(), hat: null, shirt: 0x1a1a1e, pants: 0x1a1a1e, badge: true }, { name: 'Segurança do banco', role: 'guard', lines: ['Bom dia. Fila à esquerda, por favor.'], x: B.guard[0], z: B.guard[1], heading: B.heading, behavior: 'stand', hp: 90 }); gd.gun = true; gd.gunDmg = 6; gd.onlyPlayer = true; npcs.push(gd); city.bank.guardNpc = gd; }
  for (const n of npcs) world.dynamic.add(n);
  await stage('Acendendo as luzes', 97);
  const lights = new TrafficLights();
  const cam = new ThirdPersonCamera(camera, world, settings);
  cam.yaw = Math.PI; cam.pitch = 0.22;
  const headlight = new THREE.SpotLight(0xfff2d0, 0, 45, 0.55, 0.5, 1.2);
  scene.add(headlight, headlight.target);
  const lampLights = [];
  for (let i = 0; i < Q.lamps; i++) { const l = new THREE.PointLight(0xffc98a, 0, 26, 2); scene.add(l); lampLights.push(l); }
  const gp = new Float32Array(city.lamps.length * 3); city.lamps.forEach((l, i) => gp.set(l, i * 3));
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  const glow = new THREE.Points(glowGeo, new THREE.PointsMaterial({ map: glowTex(), size: 3.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0, opacity: 0 }));
  glow.frustumCulled = false; scene.add(glow);
  const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blobs = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 900);
  blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs);
  // Ultra: filtragem anisotrópica máxima (texturas nítidas no chão e nas paredes vistas de lado)
  if (Q.ultra) { const maxA = renderer.capabilities.getMaxAnisotropy(); const seen = new Set(); scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'normalMap', 'emissiveMap']) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); t.anisotropy = maxA; t.needsUpdate = true; } } }); }
  fx = new Fx(scene); G.fx = fx;
  Object.assign(G, { plane, grass, blackwood, westhaven, world, sky, city, zones, cars, drivers, player, npcs, lights, cam, ethanCar, headlight, settings, Q, renderer, scene, camera, lampLights, glow, blobs });
  G.aiDrivers = []; G.police = [];
  G.audio = new EngineAudio(); G.voice = new Voice(G); G.weather = new Weather(G, scene, Q.peds > 60 ? 4500 : 2500);
  G.state = SAVE.newState();
  G.story = new Story(G);
  G.phone = new Phone(G);
  G.custom = new CustomShop(G);
  G.perf = new PerfMeter(renderer);
  G.weapons = new Weapons(G);
  const origSetLook = player.setLook.bind(player);
  player.setLook = (l) => { origSetLook(l); G.weapons.attach(); };
  G.buildMs = performance.now() - t0;
  sky.setHour(G.state.hour, true);
  buildMinimap();
}

// ---------------- ENTRADA ----------------
const keys = new Set();
const pressed = new Set();
let locked = false; let started = false; let paused = false;
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { if (e.code === 'Enter' && e.target.id === 'code-in') G.phone.action('code'); return; } // digitando no celular
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'F3', 'F4'].includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Tab' && wheel.open && performance.now() - wheel.t0 > 300) closeWheel(true); });
window.addEventListener('blur', () => keys.clear());
document.addEventListener('mousemove', (e) => { if (wheel.open) { wheelMouse(e.movementX || 0, e.movementY || 0); return; } if (locked && !paused && G.cam && !G.switchAnim) G.cam.onMouse(e.movementX || 0, e.movementY || 0); });
document.addEventListener('wheel', (e) => { if (G.cam && started && !paused && !G.phone.open) G.cam.onWheel(e.deltaY); }, { passive: true });
const overlayOpen = () => G.phone.open || G.docOpen || $('dialog-choices').children.length > 0 || $('slots').style.display === 'flex';
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  // liberação do mouse pedida pelo próprio jogo (menu de loja, celular, documento): não é pausa,
  // mesmo que o aviso chegue depois de o menu já ter fechado (escolha rápida pelo teclado)
  const recentMenu = G.inputLocked || performance.now() - (G._overlayT || 0) < 1500;
  if (!locked && (G._selfUnlock || recentMenu)) { G._selfUnlock = false; if (!overlayOpen() && !G.inputLocked && started && !paused) requestLock(); return; }
  if (!locked && started && !overlayOpen()) showPause(true);
});
renderer.domElement.addEventListener('click', () => { if (started && !paused && !overlayOpen()) requestLock(); if (G.story) G.story.advance = true; });
let mouseFire = false, mouseAim = false, aimToggle = false, mousePunchHeld = false;
renderer.domElement.addEventListener('mousedown', (e) => { if (!locked) return; if (wheel.open) { if (e.button === 0) closeWheel(true); else closeWheel(false); return; } if (e.button === 0) mouseFire = true; if (e.button === 2) mouseAim = true; });
window.addEventListener('mouseup', (e) => { if (e.button === 0) mouseFire = false; if (e.button === 2) mouseAim = false; });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
function requestLock() { try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } }
G.unlockPointer = () => { G._relock = locked; if (locked) { G._selfUnlock = true; document.exitPointerLock?.(); } };
G.relockPointer = () => { G._overlayT = performance.now(); if ((G._relock || locked) && started && !paused) requestLock(); };
G._keys = keys; G._pressed = pressed; // teclas virtuais (controles de toque)
const down = (...c) => c.some((k) => keys.has(k));
const hit = (...c) => c.some((k) => pressed.has(k));
G.consumeInteract = () => { if (pressed.has('KeyE')) { pressed.delete('KeyE'); return true; } return false; };

// ---------------- UTILITÁRIOS DE JOGO ----------------
G.campaign = () => G.state[G.state.char];
G.toast = (t, sec = 3) => { $('toast').textContent = t; $('toast').style.opacity = 1; toastT = sec; };
let toastT = 0;
const toast = G.toast;
G.sound = (name, dur) => { if (settings.sound && G.audio.ctx) sfx(G.audio.ctx, name, dur); };
let shakeT = 0; G.shake = (s) => { shakeT = s; };
G.flash = () => { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; }); };
G.setHour = (h) => { G.state.hour = ((h % 24) + 24) % 24; G.sky.setHour(G.state.hour, true); };
G.vibe = (key) => { for (const p of VIBE[key] || []) G.phone.addPost({ ...p }); };
G.addMoney = (v) => { G.campaign().money = Math.max(0, G.campaign().money + v); if (v > 0) G.sound('cash'); };
G.addPhoto = (src, label) => { const C = G.campaign(); C.photos.unshift({ src, label, day: G.state.day }); C.photos = C.photos.slice(0, 8); };
G.ownCar = () => G.ethanCar;
// o carro customizado passa a ser o carro do personagem (salvo no jogo)
G.setOwnCar = (car) => {
  if (G.ethanCar !== car) { G.ethanCar.owner = null; G.ethanCar.parked = true; G.ethanCar = car; }
  car.owner = G.state.char === 'ryan' ? 'Ryan' : 'Ethan'; car.parked = false;
  G.campaign().ownCar = { type: car.type, mods: { ...car.mods }, fuel: car.fuel, health: car.health, pos: [car.x, car.z, car.heading] };
};
G.saveNow = (msg) => { SAVE.writeSlot('auto', snapshot()); if (msg) toast(msg, 1.5); };
G.showDocument = (title, html) => new Promise((res) => {
  $('doc-title').textContent = title; $('doc-body').innerHTML = html; $('doc').style.display = 'flex'; G.docOpen = true; G.unlockPointer();
  const close = () => { $('doc').style.display = 'none'; G.docOpen = false; G._docClose = null; G.relockPointer(); res(); };
  G._docClose = close; $('doc-close').onclick = close;
});
G.takePhoto = () => {
  const c = G.story.capture(camera, 320, 200); G.addPhoto(c.toDataURL('image/jpeg', 0.7), 'Foto'); G.sound('ping'); toast('Foto salva na galeria');
};
G.callCar = () => {
  const car = G.ownCar(); const p = G.player;
  if (G.car === car) return;
  const a = p.heading + Math.PI / 2; car.place(p.x + Math.sin(a) * 4, p.z + Math.cos(a) * 4, p.heading); car.speed = 0;
  toast('Seu carro foi trazido até você');
};

// ---------------- MENUS / UI ----------------
G.showPause = (v) => showPause(v);
function showPause(v) {
  paused = v; $('pause').style.display = v ? 'flex' : 'none';
  if (v) syncSettingsUI();
}
function syncSettingsUI() {
  $('opt-sens').value = settings.sensitivity; $('opt-sens-v').textContent = settings.sensitivity.toFixed(2);
  $('opt-invert').checked = settings.invertY; $('opt-follow').checked = settings.autoFollow;
  $('opt-fov').value = settings.fov; $('opt-fov-v').textContent = settings.fov;
  $('opt-quality').value = settings.quality; $('opt-fps').checked = settings.showFps;
  $('opt-time').value = G.sky.current || 'dia'; $('opt-sound').checked = settings.sound;
  $('opt-voice').value = settings.voiceVol ?? 1; $('opt-voice-v').textContent = Math.round((settings.voiceVol ?? 1) * 100) + '%';
  $('voice-info').textContent = G.voice && G.voice.count ? `Dublagem: ${G.voice.count} falas gravadas encontradas em dist/voz/` : 'Dublagem: nenhum arquivo de voz encontrado em dist/voz/ (falas só com legenda). Veja voz/ROTEIRO_DUBLAGEM.md';
  $('opt-real').checked = settings.realPeople !== false;
  $('opt-adaptive').checked = settings.adaptive; $('opt-auto').checked = settings.autoDialog; $('opt-guns').checked = settings.freeWeapons; G.freeWeapons = settings.freeWeapons;
  $('gpu-info').textContent = (gpuName ? 'Placa de vídeo: ' + gpuName.replace(/ANGLE \(|\)$/g, '') : '') + ' · resolução ' + Math.round(pixelRatio * 100) + '%';
  $('opt-dist').value = G.cam ? G.cam.footDist : 4.2; $('opt-dist-v').textContent = (G.cam ? G.cam.footDist : 4.2).toFixed(1);
  $('btn-switch').textContent = G.state.char === 'ethan' ? 'JOGAR COMO RYAN' : 'JOGAR COMO ETHAN';
}
function bindUI() {
  $('opt-sens').oninput = (e) => { settings.sensitivity = +e.target.value; $('opt-sens-v').textContent = settings.sensitivity.toFixed(2); saveSettings(); };
  $('opt-invert').onchange = (e) => { settings.invertY = e.target.checked; saveSettings(); };
  $('opt-follow').onchange = (e) => { settings.autoFollow = e.target.checked; saveSettings(); };
  $('opt-fov').oninput = (e) => { settings.fov = +e.target.value; $('opt-fov-v').textContent = settings.fov; G.cam.fovBase = settings.fov; saveSettings(); };
  $('opt-dist').oninput = (e) => { G.cam.footDist = +e.target.value; $('opt-dist-v').textContent = G.cam.footDist.toFixed(1); };
  $('opt-fps').onchange = (e) => { settings.showFps = e.target.checked; G.perf.toggle(settings.showFps); saveSettings(); };
  $('opt-voice').oninput = (e) => { settings.voiceVol = +e.target.value; $('opt-voice-v').textContent = Math.round(settings.voiceVol * 100) + '%'; if (G.voice) G.voice.setVolume(settings.voiceVol); saveSettings(); };
  $('opt-real').onchange = (e) => { settings.realPeople = e.target.checked; saveSettings(); if (!e.target.checked) for (const n of G.npcs) if (n.realSkin) n.realSkin.setActive(false); };
  $('opt-auto').onchange = (e) => { settings.autoDialog = e.target.checked; saveSettings(); };
  $('opt-guns').onchange = (e) => { settings.freeWeapons = e.target.checked; G.freeWeapons = settings.freeWeapons; saveSettings(); };
  $('opt-adaptive').onchange = (e) => { settings.adaptive = e.target.checked; saveSettings(); if (!settings.adaptive) G.setPixelRatio(Q.pr); };
  $('opt-sound').onchange = (e) => { settings.sound = e.target.checked; G.audio.enabled = settings.sound; saveSettings(); };
  $('opt-time').onchange = (e) => { G.setHour({ dia: 12, entardecer: 18.6, noite: 23 }[e.target.value]); };
  $('opt-quality').onchange = (e) => {
    settings.quality = e.target.value; saveSettings();
    $('quality-note').textContent = 'A qualidade será aplicada ao reiniciar. Salvando e recarregando...';
    if (started) { SAVE.writeSlot('auto', snapshot()); setTimeout(() => SAVE.requestLoad('auto'), 600); } else setTimeout(() => location.reload(), 600);
  };
  $('btn-resume').onclick = () => { showPause(false); requestLock(); };
  $('btn-save').onclick = () => openSlots('save');
  $('btn-load2').onclick = () => openSlots('load');
  $('btn-switch').onclick = () => switchCharacter();
  $('slots-close').onclick = () => { $('slots').style.display = 'none'; };
  $('doc-close').onclick = () => G._docClose && G._docClose();
  // tela inicial
  const latest = SAVE.latestSlot();
  $('btn-play').textContent = latest ? 'CONTINUAR' : 'NOVO JOGO — ETHAN';
  $('btn-play').disabled = false;
  $('btn-play').onclick = () => latest ? startFromState(latest.data) : startFromState(SAVE.newState());
  $('btn-new').hidden = !latest; $('btn-new').onclick = () => startFromState(SAVE.newState());
  $('btn-ryan').hidden = !(latest && ryanUnlocked(latest.data)); $('btn-ryan').onclick = () => { const st = latest ? latest.data : SAVE.newState(); st.char = 'ryan'; startFromState(st); };
  $('btn-load').hidden = !latest; $('btn-load').onclick = () => openSlots('load');
}
function openSlots(mode) {
  $('slots').style.display = 'flex'; $('slots-title').textContent = mode === 'save' ? 'SALVAR JOGO' : 'CARREGAR JOGO';
  const keys = mode === 'save' ? ['1', '2', '3', '4', '5'] : SAVE.SLOT_KEYS;
  const names = { auto: 'Automático', missao: 'Última missão' };
  $('slots-list').innerHTML = keys.map((k) => { const d = SAVE.readSlot(k); return `<div class="slot"><span><b>${names[k] || 'Espaço ' + k}</b><br>${SAVE.describe(d)}</span><button data-slot="${k}" ${mode === 'load' && !d ? 'disabled' : ''}>${mode === 'save' ? 'Salvar' : 'Carregar'}</button></div>`; }).join('');
  $('slots-list').querySelectorAll('button').forEach((b) => b.onclick = () => {
    const k = b.dataset.slot;
    if (mode === 'save') { SAVE.writeSlot(k, snapshot()); toast('Jogo salvo no espaço ' + k); openSlots('save'); }
    else if (started) SAVE.requestLoad(k); else { $('slots').style.display = 'none'; startFromState(SAVE.readSlot(k)); }
  });
}
function snapshot() {
  const st = G.state; const C = G.campaign(); const p = G.player;
  C.pos = [p.x, p.z, p.heading]; const oc = G.ethanCar;
  C.car = { fuel: oc.fuel, health: oc.health, pos: [oc.x, oc.z, oc.heading] };
  C.ownCar = { type: oc.type, mods: { ...oc.mods }, fuel: oc.fuel, health: oc.health, pos: [oc.x, oc.z, oc.heading] };
  if (G.mission) { C.mission = G.mission.id; C.stage = G.missionStage || 0; }
  return JSON.parse(JSON.stringify(st));
}
// Ryan Cole só fica disponível depois da primeira missão (Prólogo) da campanha do Ethan
function ryanUnlocked(st = G.state) { return !!st && (st.ethan.done.includes('prologo') || st.char === 'ryan'); }
G.ryanUnlocked = () => ryanUnlocked();
// troca de personagem no meio do jogo (estilo GTA): a câmera sobe ao céu, troca e desce no outro personagem
function switchCharacter() {
  if (!started || G.switchAnim) return;
  if (paused) { showPause(false); requestLock(); }
  if (!ryanUnlocked()) { toast('Ryan Cole é desbloqueado depois da primeira missão (Prólogo)', 3); return; }
  if (G.mission) { toast('Termine ou saia da missão antes de trocar de personagem', 2.5); return; }
  if (G.wanted.stars) { toast('Despiste a polícia antes de trocar de personagem', 2.5); return; }
  if (G.story.cut || G.inputLocked || G.custom.open) return;
  const P = G.player;
  G.switchAnim = { t: 0, phase: 'up', from: camera.position.clone(), x: P.x, y: P.y, z: P.z };
  G.inputLocked = true; G.sound('page'); closeWheel(false);
}
G.switchCharacter = switchCharacter;
function doSwitch() {
  if (G.car) forceExitCar();
  const st = snapshot(); G.state = st; st.char = st.char === 'ethan' ? 'ryan' : 'ethan';
  const C = G.campaign(); if (C.pos) C.pos = [...C.pos];
  applyCampaign(); G.weapons.attach();
  SAVE.writeSlot('auto', snapshot());
  toast(C.char === 'ryan' ? 'Agora você é RYAN COLE' : 'Agora você é ETHAN', 2.5);
}
const ease = (k) => k * k * (3 - 2 * k);
function updateSwitchAnim(dt) {
  const a = G.switchAnim; if (!a) return; a.t += dt; const H = 170, P = G.player;
  if (a.phase === 'up') {
    const k = ease(Math.min(1, a.t / 1.1));
    camera.position.set(a.from.x + (a.x - a.from.x) * k, a.from.y + (a.y + H - a.from.y) * k, a.from.z + (a.z + 0.1 - a.from.z) * k);
    camera.lookAt(a.x, a.y, a.z);
    if (a.t >= 1.1) { doSwitch(); a.phase = 'hold'; a.t = 0; a.x = P.x; a.y = P.y; a.z = P.z; G.flash(); G.cam.initialized = false; }
  } else if (a.phase === 'hold') {
    camera.position.set(a.x + (a.t * 3), a.y + H, a.z + 0.1); camera.lookAt(a.x, a.y, a.z);
    if (a.t > 0.35) { a.phase = 'down'; a.t = 0; }
  } else {
    const k = ease(Math.min(1, a.t / 1.2)); const tx = camera.position.x, ty = camera.position.y, tz = camera.position.z; // posição normal da câmera (já calculada)
    camera.position.set(a.x + (tx - a.x) * k, a.y + H + (ty - a.y - H) * k, a.z + 0.1 + (tz - a.z - 0.1) * k);
    camera.lookAt(P.x, P.y + 1.4 * k, P.z);
    if (a.t >= 1.2) { G.switchAnim = null; G.inputLocked = false; }
  }
}

// ---------------- MENU DE ARMAS (Tab) ----------------
const wheel = { open: false, sel: 0, mx: 0, my: 0, t0: 0, built: false };
function buildWheel() {
  const ring = $('wheel-ring'); ring.innerHTML = '';
  WEAPON_ORDER.forEach((id, i) => {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / WEAPON_ORDER.length);
    const el = document.createElement('div'); el.className = 'wslot'; el.dataset.i = i;
    el.style.left = (50 + Math.cos(a) * 37) + '%'; el.style.top = (50 + Math.sin(a) * 37) + '%';
    el.innerHTML = `<img src="${weaponIcon(id)}" alt=""><b>${i + 1}. ${WEAPONS[id].name}</b><small></small>`;
    el.onclick = () => { wheel.sel = i; closeWheel(true); };
    ring.appendChild(el);
  });
  wheel.built = true;
}
function refreshWheel() {
  const inv = G.weapons.inv;
  $('wheel-ring').querySelectorAll('.wslot').forEach((el, i) => {
    const id = WEAPON_ORDER[i], W = WEAPONS[id], s = inv[id];
    const owned = id === 'mao' || s.owned;
    el.classList.toggle('sel', i === wheel.sel); el.classList.toggle('locked', !owned);
    el.querySelector('small').textContent = id === 'mao' ? 'socos (F)' : owned ? `${s.clip} / ${s.ammo}` : `Ferragens · R$ ${W.price.toLocaleString('pt-BR')}`;
  });
  const id = WEAPON_ORDER[wheel.sel]; const W = WEAPONS[id];
  $('wheel-name').textContent = W.name;
  $('wheel-info').textContent = id === 'mao' ? 'Sem arma' : `${W.auto ? 'Automática' : id === 'escopeta' ? 'Espalha chumbo' : 'Semiautomática'} · dano ${W.dmg * W.pellets} · pente ${W.mag}`;
}
function openWheel() {
  if (!started || paused || G.player.mode !== 'foot' || G.story.cut || G.inputLocked || G.phone.open || G.switchAnim || overlayOpen()) return;
  if (!wheel.built) buildWheel();
  wheel.open = true; wheel.sel = Math.max(0, WEAPON_ORDER.indexOf(G.weapons.current)); wheel.mx = wheel.my = 0; wheel.t0 = performance.now();
  $('wheel').style.display = 'flex'; refreshWheel();
}
function closeWheel(apply) {
  if (!wheel.open) return; wheel.open = false; $('wheel').style.display = 'none';
  if (apply) { const id = WEAPON_ORDER[wheel.sel]; if (id !== G.weapons.current) G.weapons.equip(id); }
  mouseFire = false;
}
function wheelMouse(dx, dy) {
  wheel.mx = Math.max(-140, Math.min(140, wheel.mx + dx)); wheel.my = Math.max(-140, Math.min(140, wheel.my + dy));
  if (Math.hypot(wheel.mx, wheel.my) < 30) return;
  const a = Math.atan2(wheel.my, wheel.mx) + Math.PI / 2; const n = WEAPON_ORDER.length;
  const i = ((Math.round(a / (Math.PI * 2 / n)) % n) + n) % n;
  if (i !== wheel.sel) { wheel.sel = i; refreshWheel(); }
}
G.wheel = wheel; G.openWheel = openWheel; G.closeWheel = closeWheel;

// ---------------- INÍCIO DE CAMPANHA ----------------
// GUARDA-ROUPA: o que o jogador comprou nas lojas de roupas, sapataria e barbearia (salvo na campanha)
const WARDROBE = {
  jaqueta: { title: 'Jaquetas', items: [['Jaqueta de couro preta', { jacket: 0x161618 }, 240], ['Jaqueta jeans', { jacket: 0x3a5a80 }, 180], ['Jaqueta marrom', { jacket: 0x5a3b26 }, 200], ['Jaqueta verde-oliva', { jacket: 0x4a4e30 }, 190], ['Jaqueta vermelha', { jacket: 0x7a1a1a }, 210], ['Sem jaqueta (só camisa)', { jacket: null }, 0]] },
  camisa: { title: 'Camisas', items: [['Camisa branca', { shirt: 0xeeeeea, longSleeve: true }, 70], ['Camiseta preta', { shirt: 0x18181a, longSleeve: false }, 50], ['Camisa vinho', { shirt: 0x6a1a26, longSleeve: true }, 80], ['Camiseta cinza', { shirt: 0x7a7e84, longSleeve: false }, 45], ['Camisa azul-clara', { shirt: 0x8ab0d8, longSleeve: true }, 75], ['Camiseta verde', { shirt: 0x2e5a3a, longSleeve: false }, 50]] },
  calca: { title: 'Calças', items: [['Calça jeans escura', { pants: 0x2a3a5a }, 120], ['Calça preta', { pants: 0x18181c }, 110], ['Calça bege', { pants: 0xb8a888 }, 100], ['Calça cargo verde', { pants: 0x4a4e38 }, 130], ['Calça cinza', { pants: 0x5a5e64 }, 100]] },
  bone: { title: 'Bonés e capuz', items: [['Boné preto', { hat: 'cap', hatColor: 0x161616 }, 60], ['Boné vermelho', { hat: 'cap', hatColor: 0xa82222 }, 60], ['Boné azul', { hat: 'cap', hatColor: 0x1d3f72 }, 60], ['Capuz preto', { hat: 'hood', hatColor: 0x121214 }, 90], ['Sem boné', { hat: null }, 0]] },
  sapato: { title: 'Calçados', items: [['Bota marrom', { shoes: 0x4a2a18 }, 220], ['Tênis branco', { shoes: 0xeeeeee }, 180], ['Tênis preto', { shoes: 0x161616 }, 170], ['Sapato social preto', { shoes: 0x0a0a0a }, 200], ['Tênis vermelho', { shoes: 0xa02020 }, 175]] },
  cabelo: { title: 'Cortes de cabelo', items: [['Corte curto', { hairStyle: 'short' }, 40], ['Cabeça raspada', { hairStyle: 'bald' }, 30], ['Cabelo comprido', { hairStyle: 'long' }, 60]] },
  barba: { title: 'Barba', items: [['Fazer a barba', { beard: false }, 25], ['Deixar com barba', { beard: true }, 25]] },
};
const SHOP_WARDROBE = { roupas: ['jaqueta', 'camisa', 'calca', 'bone'], boutique: ['sapato'], barbearia: ['cabelo', 'barba'] };
function outfitOf(C) { const o = {}; for (const v of Object.values(C.outfit || {})) Object.assign(o, v); return o; }
function lookFor(C) {
  if (C.char === 'ryan') return { ...CHARACTERS.ryan.look, ...outfitOf(C) };
  if (C.done.includes('liberdade')) return { ...CHARACTERS.ethan.look, ...outfitOf(C) };
  return C.done.includes('prologo') ? CHARACTERS.ethanPrison.look : CHARACTERS.ethanYoung.look;
}
function startFromState(st) {
  if (started) return;
  G.state = st; const C = G.campaign();
  started = true; $('title').style.display = 'none'; $('hud').style.display = 'block';
  G.audio.init(); G.audio.enabled = settings.sound;
  requestLock();
  G.sky.setHour(st.hour, true);
  if (st.blackwood) G.zones.unlockBlackwood();
  applyCampaign();
  lastAutosave = performance.now();
  G.perf.toggle(!!settings.showFps);
}
// aplica a campanha ativa (personagem, carro, armas, posição, missão). Usado ao iniciar e na troca de personagem.
function applyCampaign() {
  const C = G.campaign();
  G.player.setLook(lookFor(C));
  G.player.hp = C.hp;
  G.ethanCar.owner = C.char === 'ryan' ? 'Ryan' : 'Ethan';
  if (C.ownCar) {
    const oc = C.ownCar;
    if (oc.type !== G.ethanCar.type) { const old = G.ethanCar; removeCar(old); const nc = new Vehicle(oc.type, oc.mods.color, G.world, oc.mods); scene.add(nc.group); G.world.dynamic.add(nc); G.cars.push(nc); G.ethanCar = nc; }
    else { G.ethanCar.mods = { ...G.ethanCar.mods, ...oc.mods }; G.ethanCar.rebuild(); }
    G.ethanCar.fuel = oc.fuel; G.ethanCar.health = oc.health; if (oc.pos) G.ethanCar.place(...oc.pos);
  } else if (C.car) { G.ethanCar.fuel = C.car.fuel; G.ethanCar.health = C.car.health; if (C.car.pos) G.ethanCar.place(...C.car.pos); }
  G.weapons.attach();
  const H = G.city.ethanHouse;
  if (C.pos) G.player.place(C.pos[0], C.pos[1], C.pos[2]);
  else G.player.place(H.door[0], H.door[1] + 4, 0);
  G.cam.yaw = G.player.heading + Math.PI; G.cam.initialized = false;
  syncWorld();
  if (C.mission) { const m = missions().find((x) => x.id === C.mission); if (m) runMission(m, C.stage || 0, true); }
  else checkAutoMissions();
  if (C.char === 'ryan' && !C.flags.introRyan) { C.flags.introRyan = true; toast('Campanha de Ryan Cole', 3); }
}
// personagens fixos do mundo aberto (fora das missões)
function syncWorld() {
  const C = G.campaign(); const H = G.city.ethanHouse;
  const wantRyan = C.char === 'ethan' && C.done.includes('liberdade') && !C.flags.ryanDesaparecido && !G.mission;
  if (wantRyan && !G.freeRyan) {
    G.freeRyan = new NPC(scene, G.world, CHARACTERS.ryan.look, { name: 'Ryan Cole', role: 'story', lines: ['Quando estiver pronto, a gente continua.', 'Cuidado lá fora, Ethan.'], x: H.door[0] - 1.5, z: H.door[1] + 1.4, heading: 0 });
    G.npcs.push(G.freeRyan); G.world.dynamic.add(G.freeRyan);
  } else if (!wantRyan && G.freeRyan) {
    G.freeRyan.remove(); G.npcs.splice(G.npcs.indexOf(G.freeRyan), 1); G.world.dynamic.delete(G.freeRyan); G.freeRyan = null;
  }
}

// ---------------- MISSÕES ----------------
function missions() { return (G.state.char === 'ryan' ? RYAN_MISSIONS : ETHAN_MISSIONS).concat(SIDE_MISSIONS); }
function missionStatus(m) {
  const C = G.campaign(); const list = missions(); const i = list.indexOf(m);
  if (G.mission === m) return 'active';
  if (m.side) return m.requires(C, G) ? 'available' : 'locked';
  if (C.done.includes(m.id)) return 'done';
  const prevOk = m.after ? C.done.includes(m.after) : i === 0 || C.done.includes(list[i - 1].id);
  if (!prevOk) return 'locked';
  if (m.requires && !m.requires(C)) return 'locked';
  return 'available';
}
G.missionList = () => {
  const out = missions().map((m) => ({ title: (m.side ? '(Secundária) ' : '') + m.title, status: missionStatus(m), hint: m.hint + (m.side ? ' Repetível.' : '') }));
  out.push({ title: 'Próximos capítulos', status: 'locked', hint: 'Aguardando a definição do autor da história.' });
  if (G.state.char === 'ryan' && G.campaign().flags.contrato1 === 'aceito') out.splice(1, 0, { title: 'Contrato aceito', status: 'locked', hint: 'O conteúdo deste contrato ainda não foi definido pelo autor.' });
  return out;
};
function checkAutoMissions() {
  if (G.mission) return;
  for (const m of missions()) if (m.auto && missionStatus(m) === 'available') { runMission(m, 0, false); return; }
}
const startMarkers = [];
function updateStartMarkers() {
  const S = G.story; let i = 0; let promptM = null;
  if (!G.mission) for (const m of missions()) {
    if (m.auto || !m.start || missionStatus(m) !== 'available') continue;
    const [x, z] = m.start(G);
    if (!startMarkers[i]) { const mk = S.makeMarker(); mk.children[0].material = mk.children[0].material.clone(); mk.children[1].material = mk.children[1].material.clone(); scene.add(mk); startMarkers[i] = mk; }
    const mk = startMarkers[i++]; mk.visible = true; mk.side = !!m.side;
    mk.children[0].material.color.setHex(m.side ? 0x3ad87a : 0x3a9aff); mk.children[1].material.color.setHex(m.side ? 0x5af09a : 0xffd25a); mk.position.set(x, G.world.groundFn(x, z), z); mk.rotation.y += 0.02;
    const d = Math.hypot(G.player.x - x, G.player.z - z);
    if (d < (G.player.mode === 'car' ? 5 : 2.6)) promptM = m;
  }
  for (; i < startMarkers.length; i++) startMarkers[i].visible = false;
  return promptM;
}
async function runMission(m, from = 0, resumed = false) {
  const S = G.story; const C = G.campaign();
  G.mission = m; C.mission = m.id; syncWorld();
  showBanner(m.title, m.side ? 'MISSÃO SECUNDÁRIA' : 'MISSÃO', false);
  let i = from;
  while (i < m.stages.length) {
    G.missionStage = i; C.stage = i;
    S.resumed = resumed && i === from; S.retry = false;
    SAVE.writeSlot('missao', snapshot());
    if (S.resumed) { const mark = S.fadeCalls || 0; S.task(async () => { await S.wait(0.35); if (S.fade > 0 && !S.cut && (S.fadeCalls || 0) === mark) await S.fadeIn(0.6); }); }
    try { await m.stages[i].run(S, G); i++; resumed = false; }
    catch (e) {
      if (e.abort) return;
      if (!e.fail) console.error(e);
      await failScreen(e.fail ? e.message : 'Erro na missão: ' + e.message);
      S.cleanup(); G.player.hp = 100; G.campaign().hp = 100; resumed = true; from = i;
      if (m.side) { S.fadeTarget = 0; S.fade = 0; $('fade').style.opacity = 0; C.mission = null; C.stage = 0; G.mission = null; syncWorld(); return; }
      if (G.car) forceExitCar();
    }
  }
  S.cleanup();
  if (m.side) {
    C.mission = null; C.stage = 0; G.mission = null; C.sideDone = C.sideDone || {}; C.sideDone[m.id] = (C.sideDone[m.id] || 0) + 1;
    if (C.flags.moedaInfinita) { G.addMoney(50); setTimeout(() => toast('+R$ 50 (Moeda Infinita)', 2), 1800); }
    showBanner('CONCLUÍDA', m.title, false); syncWorld(); SAVE.writeSlot('auto', snapshot()); return;
  }
  C.done.push(m.id); C.mission = null; C.stage = 0; G.mission = null;
  if (m.reward) G.addMoney(m.reward);
  if (C.flags.moedaInfinita) { G.addMoney(50); setTimeout(() => toast('+R$ 50 (Moeda Infinita)', 2), 1800); }
  if (m.id === 'prologo' && C.char === 'ethan') setTimeout(() => toast('RYAN COLE DESBLOQUEADO — aperte Z para trocar de personagem a qualquer momento', 6), 3500);
  showBanner('MISSÃO CONCLUÍDA', m.title, false);
  syncWorld();
  SAVE.writeSlot('missao', snapshot()); SAVE.writeSlot('auto', snapshot());
  if (m.next) { const nm = missions().find((x) => x.id === m.next); if (nm && missionStatus(nm) === 'available') { runMission(nm, 0, false); return; } }
  checkAutoMissions();
}
async function failScreen(msg) {
  const S = G.story;
  showBanner(msg.includes('—') ? msg.split('—')[0].trim() : 'MISSÃO FRACASSADA', msg.includes('—') ? msg.split('—')[1].trim() : msg, true);
  G.inputLocked = true;
  await new Promise((r) => setTimeout(r, 2600));
  S.fadeTarget = 1; S.fade = 1; $('fade').style.opacity = 1;
  G.inputLocked = false;
  toast('Voltando ao último checkpoint...', 2);
}
let bannerT = 0;
function showBanner(t, s, fail) { const b = $('banner'); b.querySelector('.t').textContent = t; b.querySelector('.s').textContent = s; b.classList.toggle('fail', fail); b.style.opacity = 1; bannerT = 3.2; }

// ---------------- CARRO: ENTRAR / SAIR ----------------
function nearestCar() {
  const p = G.player; let best = null, bd = 3.4;
  for (const c of G.cars) {
    if (c.removed) continue;
    for (const side of [1, -1]) {
      const [dx, dz] = c.doorPos(side);
      const d = Math.hypot(p.x - dx, p.z - dz);
      if (d < bd) { bd = d; best = c; }
    }
  }
  return best;
}
function enterCar(car) {
  if (G.carsLocked) { toast('Agora não dá para pegar um carro'); return; }
  if (car.wreck >= 2) { toast(car.wreck === 3 ? 'Este carro está destruído' : 'Está pegando fogo!'); return; }
  if (car.driver === 'ai' || G.police.some((u) => u.car === car)) { toast('Este carro está ocupado'); return; }
  if (!car.owner && car.parked && G.state[G.state.char] && !G.mission) witnessCrime(0.35, 'roubo');
  // animação de entrar: anda até a porta, abre, senta e fecha (moto e cenas de missão entram direto)
  if (!car.T.moto && car.door && !G.story.cut && !G.jack && G.player.mode === 'foot') {
    const P = G.player; car.jacked = true; car.driver = 'jack'; car.speed = 0;
    G.jack = { car, t: 0, phase: 'walk', noVictim: true, x0: P.x, z0: P.z }; G.inputLocked = true; return;
  }
  enterCarDirect(car);
}
function enterCarDirect(car) {
  const p = G.player;
  p.mode = 'car'; G.car = car; car.driver = 'player'; car.parked = false; car.fallen = 0;
  if (p.model.root.parent) p.model.root.parent.remove(p.model.root);
  car.body.add(p.model.root);
  p.model.root.position.copy(car.seat); p.model.root.rotation.set(0, 0, 0);
  if (!G.jack) doorAnim(car);
  G.cam.setMode('car', car.heading);
  G.story.onEnterCar(car);
}
G.enterCarDirect = enterCarDirect;
function exitCar() {
  const car = G.car;
  if (Math.abs(car.speed) > 4) { toast('Diminua a velocidade para sair'); return; }
  forceExitCar();
}
// BATIDA DE MOTO: piloto (jogador ou NPC) é arremessado no ragdoll e a moto tomba
function ejectFromMoto(m) {
  const vx = m.velX, vz = m.velZ, sp = Math.hypot(vx, vz) + m.lastHit * 0.6; const side = Math.random() < 0.5 ? 1 : -1;
  if (m === G.car) {
    const p = G.player; forceExitCar(); p.place(m.x, m.z, m.heading); p.y = m.y + 0.9;
    p.startRagdoll({ x: vx * 0.85 + Math.sin(m.heading) * 2, y: 3 + sp * 0.18, z: vz * 0.85 + Math.cos(m.heading) * 2 }, { x: p.x, y: p.y + 0.4, z: p.z }, 2.6);
    const dmg = Math.min(45, 6 + sp * 1.6); p.hp = Math.max(1, p.hp - dmg); G.campaign().needs.dor = Math.min(100, G.campaign().needs.dor + sp * 2); G.shake(0.35); G.sound('impact');
  } else {
    const pd = driverPool.find((d) => d.car === m); const look = pd ? pd.model.look : randomPedestrian();
    if (pd) { if (pd.model.root.parent) pd.model.root.parent.remove(pd.model.root); pd.car = null; m.driverModel = null; }
    for (const L of [G.drivers, G.aiDrivers]) { const k = L.findIndex((d) => d.car === m); if (k >= 0) L.splice(k, 1); }
    const n = new NPC(scene, G.world, look, { name: 'Motociclista', role: 'ped', lines: ['Ai... minha moto!', 'Você viu isso?!'], x: m.x, z: m.z, heading: m.heading, behavior: 'stand' });
    n.y = m.y + 0.9; G.npcs.push(n); G.world.dynamic.add(n);
    n.prevBehavior = 'panic'; n.panicFrom = [m.x, m.z]; n.knockDown(5, { x: vx * 0.85, y: 3 + sp * 0.18, z: vz * 0.85 }, { x: m.x, y: m.y + 1.2, z: m.z });
  }
  m.driver = null; m.parked = true; m.speed = 0; m.fallen = side; m.awake = false; m.syncTransform(0); // dt 0 = tomba na hora
}
G.ejectFromMoto = ejectFromMoto;
function forceExitCar() {
  const car = G.car; const p = G.player; if (!car) return;
  let spot = null;
  for (const side of [1, -1]) {
    const [x, z] = car.doorPos(side);
    const r = G.world.resolveCircle(x, z, 0.33, car.y + 0.2, car.y + 1.8, 0.4, null);
    if (!r.hit) { spot = [x, z]; break; }
  }
  if (!spot) spot = car.local(0, car.T.L / 2 + 1.2);
  car.body.remove(p.model.root); scene.add(p.model.root);
  car.driver = null; car.speed *= 0.3; G.car = null; doorAnim(car);
  p.mode = 'foot';
  p.place(spot[0], spot[1], car.heading);
  G.cam.setMode('foot');
  G.story.onExitCar();
}
G.forceExitCar = forceExitCar;

// ---------------- COMBATE ----------------
let punchCd = 0, lastHurt = -99;
function damagePlayer(amount, from = null) {
  if (from) G.lastHitFrom = [from.x, from.z];
  const C = G.campaign(); G.player.hp = Math.max(0, G.player.hp - amount); C.needs.dor = Math.min(100, C.needs.dor + amount * 0.7);
  if (G.player.mode === 'foot' && G.player.model.flinch) G.player.model.flinch(from ? Math.atan2(G.player.x - from.x, G.player.z - from.z) - G.player.heading + Math.PI : 0);
  lastHurt = G.story.t; $('vignette').style.background = 'radial-gradient(ellipse at center, rgba(120,0,0,0) 45%, rgba(140,0,0,0.6) 100%)';
  setTimeout(() => { $('vignette').style.background = ''; }, 250);
  G.sound('punch');
}
G.damagePlayer = damagePlayer;
const tokens = new Set();
function combatCtx() {
  const P = G.player;
  for (const n of tokens) if (!n.alive || n.removed || Math.hypot(n.x - P.x, n.z - P.z) > 3.5) tokens.delete(n);
  return {
    player: P, tokens,
    nearestFoe: (n, r) => {
      let best = null, bd = r;
      if ((P.mode === 'foot' || n.gun) && P.hp > 0) { const d = Math.hypot(P.x - n.x, P.z - n.z); if (d < bd) { bd = d; best = P; } }
      if (n.onlyPlayer) return best;
      for (const a of G.npcs) if (a.team === 'ally' && a.alive && !a.inCar && !a.removed) { const d = Math.hypot(a.x - n.x, a.z - n.z); if (d < bd) { bd = d; best = a; } }
      return best;
    },
    gangTarget: (n) => {
      let best = null, bd = 45;
      if (n.hatesPlayer && P.hp > 0) { const d = Math.hypot(P.x - n.x, P.z - n.z); if (d < bd) { bd = d; best = P; } }
      for (const a of G.npcs) if (a.gang && a.gang !== n.gang && a.alive && !a.removed) { const d = Math.hypot(a.x - n.x, a.z - n.z); if (d < bd) { bd = d; best = a; } }
      return best;
    },
    nearestEnemy: (n, r) => {
      let best = null, bd = r;
      for (const e of G.npcs) if (e.team === 'enemy' && e.alive && !e.removed && (e.behavior === 'hostile')) { const d = Math.hypot(e.x - n.x, e.z - n.z); if (d < bd) { bd = d; best = e; } }
      return best;
    },
    hit: (att, tgt, dmg) => {
      if (tgt === P) { damagePlayer(dmg, att); return; }
      if (tgt.team === 'ally') { tgt.hp = Math.max(30, tgt.hp - dmg * 0.5); return; }
      tgt.hp -= dmg; G.sound('punch');
      if (tgt.hp <= 0) tgt.knockDown(0, punchImpulse(att, tgt));
    },
    teleportFollower: (n) => G.story.teleportFollower(n),
    npcShoot: (n, tgt) => G.weapons.npcShoot(n, tgt),
    sound: (name, n) => { if (Math.hypot(n.x - P.x, n.z - P.z) < 30) G.sound(name); },
    // cobertura: ponto perto do inimigo que fica escondido do alvo (parede/carro/caixa entre os dois)
    findCover: (n, tgt) => {
      const W = G.world; let best = null, bd = 1e9; const hy = (tgt.y || 0) + 1.5;
      for (let a = 0; a < 12; a++) for (const r of [2.5, 4.5, 7]) {
        const ang = a / 12 * Math.PI * 2, x = n.x + Math.sin(ang) * r, z = n.z + Math.cos(ang) * r;
        const dt2 = Math.hypot(x - tgt.x, z - tgt.z); if (dt2 < 6) continue;
        const gy = W.groundAt(x, z, 0.4, n.y + 0.4); if (Math.abs(gy - n.y) > 0.6) continue;
        if (W.resolveCircle(x, z, 0.42, gy + 0.05, gy + 1.7, 0.3, n).hit) continue; // dentro de obstáculo
        const dx = x - tgt.x, dy = gy + 1.0 - hy, dz = z - tgt.z, L = Math.hypot(dx, dy, dz); W.rayIgnore = G.car || null;
        if (W.raycast(tgt.x, hy, tgt.z, dx / L, dy / L, dz / L, L) > L - 0.7) continue; // dá para ver: não é cobertura
        const score = r + Math.abs(dt2 - 12) * 0.15; if (score < bd) { bd = score; best = [x, z]; }
      }
      return best;
    },
    coverValid: (n, tgt) => { const W = G.world; const hy = (tgt.y || 0) + 1.5; const dx = n.x - tgt.x, dy = n.y + 1.0 - hy, dz = n.z - tgt.z, L = Math.hypot(dx, dy, dz); W.rayIgnore = G.car || null; return W.raycast(tgt.x, hy, tgt.z, dx / L, dy / L, dz / L, L) < L - 0.7; },
  };
}
// empurrão do soco: na direção de quem bate para quem apanha
function punchImpulse(a, b, f = 3.2) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d * f, y: 0.8, z: dz / d * f }; }
function playerPunch() {
  const P = G.player; if (punchCd > 0 || P.mode !== 'foot') return;
  punchCd = 0.45; P.model.punch();
  // mira assistida: vira para o alvo mais próximo à frente (até 2,6 m, ±75°); inimigos têm prioridade
  let fx = Math.sin(P.heading), fz = Math.cos(P.heading);
  let tgt = null, bs = Infinity, bd = 0;
  for (const n of G.npcs) {
    if (!n.alive || n.inCar || n.removed || n.role === 'story' && n.team !== 'enemy') continue;
    const dx = n.x - P.x, dz = n.z - P.z; const d = Math.hypot(dx, dz); if (d > 2.6) continue;
    const front = (dx * fx + dz * fz) / (d || 1); if (front < 0.26) continue;
    const score = d - front * 0.6 - (n.team === 'enemy' ? 0.8 : 0); if (score < bs) { bs = score; tgt = n; bd = d; }
  }
  if (!tgt) return;
  P.heading = Math.atan2(tgt.x - P.x, tgt.z - P.z); fx = Math.sin(P.heading); fz = Math.cos(P.heading);
  if (bd > 1.6) { const k = (bd - 1.3) / bd; P.x += (tgt.x - P.x) * k * 0.5; P.z += (tgt.z - P.z) * k * 0.5; } // dá um passo para dentro do golpe
  G.sound('punch');
  const tfx = Math.sin(tgt.heading), tfz = Math.cos(tgt.heading);
  const behind = ((P.x - tgt.x) * tfx + (P.z - tgt.z) * tfz) / (bd || 1) < -0.2;
  if (tgt.team === 'enemy') {
    if (tgt.behavior === 'guard' && behind && (!G.story.alert || G.story.alert.value < 75)) { tgt.knockDown(0, punchImpulse(P, tgt, 1.2)); toast('Segurança nocauteado em silêncio', 1.5); return; }
    tgt.hp -= 34; if (tgt.hp <= 0) tgt.knockDown(0, punchImpulse(P, tgt));
    else if (tgt.behavior === 'guard') { G.story.addAlert(30); tgt.investigate = [P.x, P.z]; }
    return;
  }
  if (tgt.gang) { tgt.hp -= 34; if (tgt.hp <= 0) tgt.knockDown(0, punchImpulse(P, tgt)); provokeGang(tgt); return; }
  // civis e policiais
  tgt.hp -= 40;
  if (tgt.hp <= 0) { tgt.prevBehavior = tgt.behavior === 'down' ? 'loop' : tgt.behavior; tgt.knockDown(8, punchImpulse(P, tgt)); }
  witnessCrime(tgt.role === 'police' ? 2 : 1, 'agressão', tgt);
  for (const n of G.npcs) if (n.role === 'ped' && n.alive && Math.hypot(n.x - P.x, n.z - P.z) < 18) { n.behavior = 'panic'; n.panicFrom = [P.x, P.z]; n.panicT = 6; }
}

// ---------------- PROCURADO / POLÍCIA ----------------
const W = { stars: 0, unseen: 0 };
G.wanted = W;
G.crime = (level, kind, victim) => witnessCrime(level, kind, victim);
function witnessCrime(level, kind, victim) {
  if (G.mission) return; // crimes da história não geram procurado
  const P = G.player;
  const witnessed = level >= 2 || G.npcs.some((n) => n !== victim && n.alive && !n.inCar && (n.role === 'ped' || n.role === 'police' || n.role === 'shop') && Math.hypot(n.x - P.x, n.z - P.z) < 28) || G.police.length > 0;
  if (!witnessed) return;
  const before = W.stars;
  W.stars = Math.min(6, W.stars + (level < 1 ? (Math.random() < level ? 1 : 0) : level));
  if (W.stars > before) {
    W.unseen = 0; G.state.maxStars = Math.max(G.state.maxStars, W.stars);
    toast('Procurado: ' + '★'.repeat(W.stars), 2); G.sound('siren', 2);
    if (W.stars >= 2 && !G.state.blackwood) { G.state.blackwood = true; G.zones.unlockBlackwood(); setTimeout(() => toast('BLACKWOOD DESBLOQUEADA — siga a estrada leste depois da Zona Industrial', 5), 2200); SAVE.writeSlot('auto', snapshot()); }
    if (before === 0) G.vibe('procurado');
  }
}
const POLICE_GRID = { N, P: 76, roadC, half: HALF - 2 };
function updatePolice(dt) {
  const P = G.player; const target = () => G.car || P;
  const want = W.stars ? Math.min(6, W.stars + 1) : 0;
  // gera viaturas longe do jogador
  if (G.police.length < want && Math.random() < dt * 0.8) {
    // nasce num cruzamento a 90–150 m (dentro de Los Valles) ou na estrada, longe da vista
    let x, z, ok = false;
    if (Math.max(Math.abs(P.x), Math.abs(P.z)) < HALF) {
      for (let k = 0; k < 30 && !ok; k++) { const a = Math.floor(Math.random() * (N + 1)), b = Math.floor(Math.random() * (N + 1)); x = roadC(a) + 1.75; z = roadC(b) + 1.75; const dd = Math.hypot(x - P.x, z - P.z); ok = dd > 90 && dd < 150; }
    }
    if (!ok) { const a = Math.random() * Math.PI * 2; x = P.x + Math.sin(a) * 85; z = P.z + Math.cos(a) * 85; }
    const c = new Vehicle('police', 0xffffff, G.world); c.place(x, z, Math.atan2(P.x - x, P.z - z)); c.fuel = 1;
    scene.add(c.group); G.world.dynamic.add(c); G.cars.push(c);
    G.police.push({ car: c, drv: new PoliceDriver(c, target, { speed: 20 + W.stars * 2.5, grid: POLICE_GRID }), near: 0 });
  }
  let seen = false;
  const armed = G.weapons.current !== 'mao';
  for (const u of G.police) {
    const c = u.car; if (c.removed) { u.spent = true; continue; }
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d < 90 && W.stars) seen = true;
    if (!u.officers) {
      if (!u.wrecked && c.wreck < 2) u.drv.update(dt, { cars: G.cars });
      // prisão rápida: viatura parada colada no jogador a pé (1–2 estrelas)
      if (W.stars && P.mode === 'foot' && d < 7 && Math.abs(c.speed) < 2) u.near += dt; else u.near = Math.max(0, u.near - dt);
      if (u.near > 2.5 && W.stars < 2 && !armed) { busted(); return; }
      // perto e devagar (ou a viatura quebrou): os policiais DESCEM do carro com a arma na mão
      const playerSlow = !G.car || Math.abs(G.car.speed) < 6;
      if (W.stars && ((d < 24 && Math.abs(c.speed) < 4 && playerSlow) || c.wreck >= 1 || u.wrecked)) policeExit(u);
    } else {
      const alive = u.officers.filter((o) => o.alive && !o.removed);
      for (const o of alive) {
        // 1 estrela e jogador a pé e desarmado: apontam e vêm prender; senão atiram
        o.holdFire = W.stars <= 1 && P.mode === 'foot' && !armed && !o.provoked;
        const od = Math.hypot(o.x - P.x, o.z - P.z);
        if (o.holdFire && od < 2.6 && P.hp > 0) { o.arrestT = (o.arrestT || 0) + dt; if (o.arrestT > 2.2) { busted(); return; } if (!o.saidStop) { o.saidStop = true; toast('POLÍCIA! Mãos para o alto!', 2); } } else o.arrestT = 0;
      }
      if (!alive.length) { u.spent = true; continue; } // todos caíram: a viatura fica abandonada
      // jogador fugiu de carro: voltam para a viatura e continuam a perseguição
      if (G.car && d > 40 && c.wreck < 1 && alive.every((o) => Math.hypot(o.x - c.x, o.z - c.z) < 30)) {
        removeOfficers(u); u.drv = new PoliceDriver(c, target, { speed: 20 + W.stars * 2.5, grid: POLICE_GRID }); doorAnim(c); u.near = 0;
      }
    }
  }
  // unidades sem policiais vivos (ou viatura destruída) saem da lista; a viatura fica na rua até o jogador se afastar
  for (const u of G.police) if (u.spent) { if (!u.car.removed) abandonedCops.add(u.car); u.officers = null; }
  G.police = G.police.filter((u) => !u.spent);
  for (const c of abandonedCops) if (c.removed || (Math.hypot(c.x - P.x, c.z - P.z) > 140 && G.car !== c)) { if (!c.removed && !wrecks.has(c)) removeCar(c); abandonedCops.delete(c); }
  if (W.stars) {
    W.unseen = seen ? 0 : W.unseen + dt;
    if (W.unseen > 10 + W.stars * 4) { W.stars = 0; toast('Você despistou a polícia', 2.5); }
  }
  // remove viaturas sobrando
  if (!W.stars) G.police = G.police.filter((u) => { removeCar(u.car); removeOfficers(u); return false; });
}
const abandonedCops = new Set();
function policeExit(u) {
  const c = u.car; u.officers = []; c.driver = null; c.speed = 0; c.awake = true; doorAnim(c);
  const n = c.T.moto ? 1 : 2;
  for (let k = 0; k < n; k++) {
    const [ox, oz] = c.doorPos ? c.doorPos(k ? -1 : 1) : c.local((k ? -1 : 1) * (c.T.W / 2 + 0.7), 0.3);
    const o = new NPC(scene, G.world, policeLook(), { name: 'Policial', role: 'police', team: 'enemy', behavior: 'hostile', x: ox, z: oz, hp: 70, interactable: false });
    o.team = 'enemy'; o.gun = true; o.gunDmg = 6 + Math.min(4, W.stars); o.onlyPlayer = true; o.tag = 'policia'; o.heading = c.heading;
    G.npcs.push(o); G.world.dynamic.add(o); u.officers.push(o);
  }
  if (Math.hypot(c.x - G.player.x, c.z - G.player.z) < 40) G.sound('siren', 1.2);
}
function removeOfficers(u) { for (const o of u.officers || []) { o.remove(); const i = G.npcs.indexOf(o); if (i >= 0) G.npcs.splice(i, 1); G.world.dynamic.delete(o); } u.officers = null; }
function removeCar(c) { c.removed = true; scene.remove(c.group); G.world.dynamic.delete(c); const i = G.cars.indexOf(c); if (i >= 0) G.cars.splice(i, 1); }
function busted() {
  if (G.heist) { const back = Math.min(G.campaign().money, G.heist.taken || 0); G.addMoney(-back); G.heist = null; G.story.clearObjective(); setTimeout(() => toast(`A polícia recuperou R$ ${back.toLocaleString('pt-BR')} do assalto`, 3), 1500); }
  W.stars = 0; G.police.forEach((u) => { removeCar(u.car); removeOfficers(u); }); G.police = [];
  const C = G.campaign(); const fine = Math.max(50, Math.round(C.money * 0.1)); G.addMoney(-fine);
  if (G.car) forceExitCar();
  const ps = G.city.policeSpot; G.player.place(ps.x, ps.z + 3, 0);
  showBanner('PRESO', `Multa de R$ ${fine}. Você foi liberado na delegacia.`, true);
}

// ---------------- SOBREVIVÊNCIA, SERVIÇOS ----------------
// cardápios por tipo de loja (preços e efeitos iguais aos do quadro de cardápio dentro da loja)
const IT = {
  sanduiche: { text: 'Sanduíche — R$ 18', price: 18, fome: 40, icon: 'sanduiche', eat: 'lanche' },
  marmita: { text: 'Marmita — R$ 35', price: 35, fome: 70, sede: 15, icon: 'marmita', eat: 'lanche' },
  burger: { text: 'X-Burguer — R$ 18', price: 18, fome: 40, icon: 'burger', eat: 'lanche' },
  prato: { text: 'Prato feito — R$ 35', price: 35, fome: 70, sede: 15, icon: 'prato', eat: 'lanche' },
  pao: { text: 'Pão na chapa — R$ 10', price: 10, fome: 25, icon: 'pao', eat: 'pao' },
  sonho: { text: 'Sonho — R$ 9', price: 9, fome: 20, icon: 'sonho', eat: 'sonho' },
  agua: { text: 'Água — R$ 5', price: 5, sede: 45, icon: 'agua', eat: 'agua' },
  refri: { text: 'Refrigerante — R$ 7', price: 7, sede: 30, fome: 5, icon: 'refri', eat: 'refri' },
  cafe: { text: 'Café — R$ 8', price: 8, sono: 15, sede: 10, icon: 'cafe', eat: 'cafe' },
  cafeleite: { text: 'Café com leite — R$ 8', price: 8, sono: 15, sede: 10, fome: 5, icon: 'cafeleite', eat: 'cafe' },
  remedio: { text: 'Analgésico — R$ 25', price: 25, dor: -40, icon: 'remedio', eat: 'remedio' },
};
const MENUS = {
  mercado: ['sanduiche', 'marmita', 'agua', 'refri', 'cafe'],
  lanche: ['burger', 'prato', 'refri', 'cafe'],
  padaria: ['pao', 'sonho', 'cafeleite', 'agua'],
  cinema: ['refri', 'agua', 'cafe'],
  academia: ['agua', 'cafe'],
  farmacia: ['remedio', 'agua'],
};
function shopMenu(npc) {
  const kind = shopKind(npc.name);
  let items = (MENUS[kind] || []).map((k) => IT[k]);
  if (SHOP_WARDROBE[kind] && !(kind === 'boutique' && !/sapataria/i.test(npc.name))) return [...SHOP_WARDROBE[kind].map((k) => ({ text: `${WARDROBE[k].title} — ver opções`, price: 0, wardrobe: k })), ...(G.campaign().outfit && Object.keys(G.campaign().outfit).length ? [{ text: 'Voltar ao visual original — grátis', price: 0, resetOutfit: true }] : [])];
  if (kind === 'banco') return [{ text: G.weapons.current !== 'mao' ? 'Anunciar o ASSALTO (arma em punho)' : 'Assaltar o banco (precisa estar com uma arma na mão — Tab)', heist: true, price: 0 }];
  if (kind === 'ferragens') {
    const inv = G.weapons.inv;
    for (const id of WEAPON_ORDER.slice(1)) {
      const W2 = WEAPONS[id];
      if (!inv[id].owned) items.push({ text: `${W2.name} — R$ ${W2.price}`, price: W2.price, weapon: id, wicon: id });
      else items.push({ text: `Munição: ${W2.name} (${W2.ammoPack}) — R$ ${W2.ammoPrice}`, price: W2.ammoPrice, ammo: id, icon: 'municao' });
    }
  }
  return items.map((it) => ({ ...it, iconUrl: it.wicon ? weaponIcon(it.wicon) : it.icon ? itemIcon(it.icon) : null }));
}
// oficina: ronco de teste ao escolher um motor
let revT = 0; G.previewEngine = () => { revT = 1.4; };
// turbo: fogo no escapamento ao acelerar forte e estalos ao tirar o pé
const flameTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,200,80,0.95)'); gr.addColorStop(0.6, 'rgba(255,90,20,0.6)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const flames = []; let lastThrottle = 0; const _fv = new THREE.Vector3();
function turboFx(dt, car, thr) {
  for (const f of flames) if (f.visible) { f.t -= dt; f.material.opacity = Math.max(0, f.t / f.life); f.scale.multiplyScalar(1 + dt * 4); if (f.t <= 0) f.visible = false; }
  if (!car.mods.turbo || !car.exhausts) { lastThrottle = thr; return; }
  const pop = lastThrottle > 0.7 && thr < 0.2 && Math.abs(car.speed) > 12; lastThrottle = thr;
  const burst = pop ? 3 : (thr > 0.75 && Math.abs(car.speed) > 4 && Math.random() < dt * 9) ? 1 : 0;
  for (let n = 0; n < burst; n++) for (const e of car.exhausts) {
    let f = flames.find((x) => !x.visible); if (!f) { if (flames.length > 24) break; f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); scene.add(f); flames.push(f); }
    _fv.set(e[0], e[1], e[2] - 0.12 - Math.random() * 0.15); car.body.localToWorld(_fv); f.position.copy(_fv);
    f.life = f.t = pop ? 0.16 : 0.09; f.scale.setScalar(pop ? 0.38 : 0.22 + Math.random() * 0.1); f.visible = true; f.material.opacity = 1;
    if (pop && n === 0) G.sound('shot');
  }
}
// porta abre e fecha (entrar/sair)
const doorAnims = new Set();
function doorAnim(car, dur = 0.8) { if (!car.door) return; car.doorT = dur; car.doorDur = dur; doorAnims.add(car); }
function updateDoors(dt) {
  for (const c of doorAnims) { c.doorT -= dt; if (c.doorT <= 0) { c.setDoor(0); doorAnims.delete(c); continue; } c.setDoor(Math.sin(Math.PI * (1 - c.doorT / c.doorDur))); }
}
// DANO DOS CARROS: estado 0% = quebrado (fumaça, anda pouco); batida/tiro com ele quebrado = pega fogo; ~5 s depois explode
let fx = null; const wrecks = new Set(); const _ev = new THREE.Vector3();
function storyProtected(c) { return G.mission && (c === G.ethanCar || c.storyKey); }
function damageCar(c, amt) {
  if (!c || c.removed || c.wreck >= 2 || amt <= 0 || c.storyKey === 'plane') return;
  if (c.wreck === 1) { if (amt >= 0.012 && !storyProtected(c)) igniteCar(c); return; }
  c.health = Math.max(0, c.health - amt);
  if (c.health <= 0) breakCar(c);
}
function abandonCar(c) { // motorista da IA desce e foge
  if (c.driver !== 'ai' || c.jacked) return;
  const di = G.drivers.findIndex((d) => d.car === c); if (di >= 0) G.drivers.splice(di, 1);
  const ai = G.aiDrivers.findIndex((d) => d.car === c); if (ai >= 0) G.aiDrivers.splice(ai, 1);
  const pol = G.police.find((u) => u.car === c); if (pol) pol.wrecked = true;
  c.driver = null; c.speed = 0; c.awake = true;
  if (Math.hypot(c.x - G.player.x, c.z - G.player.z) < 60 && !c.T.police) {
    const [sx, sz] = c.local(c.T.W / 2 + 0.9, 0.3);
    const n = new NPC(scene, G.world, randomPedestrian(), { name: 'Motorista', role: 'ped', lines: ['Meu carro!'], x: sx, z: sz, behavior: 'panic' });
    n.panicFrom = [c.x, c.z]; n.panicT = 8; G.npcs.push(n); G.world.dynamic.add(n);
  }
}
function breakCar(c) {
  c.health = 0; c.wreck = 1; c.smokeT = 0; wrecks.add(c);
  if (c === G.car) toast('O carro quebrou! Ainda anda um pouco, mas se bater de novo pode pegar fogo.', 4);
  if (c.T.police && c !== G.car) abandonCar(c);
}
function igniteCar(c) {
  c.wreck = 2; c.fireT = 4.5 + Math.random() * 1.5; wrecks.add(c);
  if (c === G.car) { toast('O CARRO ESTÁ PEGANDO FOGO! Saia agora (E)!', 4); G.shake(0.2); }
  if (Math.hypot(c.x - G.player.x, c.z - G.player.z) < 60) G.sound('fire', 2);
  abandonCar(c);
}
function explodeCar(c) {
  c.wreck = 3; c.speed = 0; c.burnT = 18; c.deadT = 0;
  const P = G.player; const [ex, ey, ez] = [c.x, c.y + 0.6, c.z];
  fx.explosion(ex, c.y, ez); G.sound('explosion');
  const dP = Math.hypot(P.x - ex, P.z - ez);
  if (dP < 40) G.shake(Math.min(1, 1.2 - dP / 40));
  // quem está dentro sai voando
  if (G.car === c) { forceExitCar(); }
  if (c.driverModel) { c.driver = null; }
  c.char();
  // jogador
  const dP2 = Math.hypot(P.x - ex, P.z - ez);
  if (dP2 < 9 && P.mode === 'foot') {
    const k = 1 - dP2 / 9; damagePlayer(Math.round(130 * k * k + 10 * k), c);
    const nx = (P.x - ex) / (dP2 || 1), nz = (P.z - ez) / (dP2 || 1);
    if (k > 0.25) P.startRagdoll({ x: nx * 9 * k, y: 4 + 5 * k, z: nz * 9 * k }, { x: P.x, y: P.y + 0.5, z: P.z }, 2.4);
  }
  // pessoas
  for (const n of G.npcs) {
    if (!n.alive || n.inCar) continue; const d = Math.hypot(n.x - ex, n.z - ez); if (d > 9) { if (d < 30 && n.role === 'ped') { n.behavior = 'panic'; n.panicFrom = [ex, ez]; n.panicT = 7; } continue; }
    const k = 1 - d / 9, nx = (n.x - ex) / (d || 1), nz = (n.z - ez) / (d || 1);
    n.hp -= 160 * k; n.knockDown(n.hp <= 0 ? 0 : 6, { x: nx * 9 * k, y: 4 + 5 * k, z: nz * 9 * k }, { x: n.x, y: n.y + 0.5, z: n.z });
  }
  // carros em volta: empurrão e dano (pode virar reação em cadeia)
  for (const o of G.cars) {
    if (o === c || o.removed) continue; const d = Math.hypot(o.x - ex, o.z - ez); if (d > 8) continue;
    const k = 1 - d / 8; o.pushVx += (o.x - ex) / (d || 1) * 6 * k; o.pushVz += (o.z - ez) / (d || 1) * 6 * k; o.awake = true;
    if (o.wreck === 1 && k > 0.3) igniteCar(o); else damageCar(o, 0.9 * k);
  }
  witnessCrime(c.T.police ? 3 : 2, 'explosão');
  if (c === G.ethanCar) toast('Seu carro explodiu! Quando você se afastar, ele será guinchado e consertado em casa.', 5);
}
function updateWrecks(dt) {
  const P = G.player;
  for (const c of G.cars) if (c.T.moto && c.driver === 'ai' && !c.fallen && !c.removed && (c.lastHit > 6 || (G.car && G.car.hitCar === c && G.car.lastHit > 4))) ejectFromMoto(c);
  // dano por batida do carro do jogador no carro atingido
  if (G.car && G.car.lastHit > 3 && G.car.hitCar) damageCar(G.car.hitCar, G.car.lastHit * 0.014);
  for (const c of wrecks) {
    if (c.removed) { wrecks.delete(c); continue; }
    const d = Math.hypot(c.x - P.x, c.z - P.z); const near = d < 120;
    const [lx, ly, lz] = c.enginePos; _ev.set(lx, ly, lz); c.body.localToWorld(_ev);
    if (c.wreck === 1) { // fumaça cinza do motor
      if (near && (c.smokeT -= dt) <= 0) { c.smokeT = 0.12; fx.smoke(_ev.x, _ev.y, _ev.z, 0.8); }
    } else if (c.wreck === 2) { // fogo + fumaça preta, depois explode
      c.fireT -= dt;
      if (near) { for (let i = 0; i < 2; i++) fx.fire(_ev.x, _ev.y, _ev.z, 1.1); if (Math.random() < dt * 9) fx.smoke(_ev.x, _ev.y + 0.6, _ev.z, 1.2, true); if (Math.random() < dt * 4) fx.spark(_ev.x, _ev.y, _ev.z); }
      if (c === G.car && Math.random() < dt * 2) damagePlayer(2, c);
      if ((c.fireSnd = (c.fireSnd || 0) - dt) <= 0 && d < 50) { c.fireSnd = 1.8; G.sound('fire', 1.9); }
      if (c.fireT <= 0) explodeCar(c);
    } else if (c.wreck === 3) { // carcaça queimando por um tempo
      if (c.burnT > 0) { c.burnT -= dt; if (near) { if (Math.random() < dt * 14) fx.fire(_ev.x, c.y + 0.9, _ev.z, 0.9); if (Math.random() < dt * 7) fx.smoke(c.x, c.y + 1.4, c.z, 1.4, true); } }
      else if (near && Math.random() < dt * 2) fx.smoke(c.x, c.y + 1.2, c.z, 1, false);
      c.deadT += dt;
      if (c.deadT > 40 && d > 80 && G.car !== c) {
        if (c === G.ethanCar) { // seu carro volta consertado para casa
          const eh = G.city.ethanHouse; c.wreck = 0; c.health = 0.6; c.charred = false; c.rebuild(); c.place(eh.driveway[0], eh.driveway[1], eh.heading + Math.PI); wrecks.delete(c);
          toast('Seu carro foi guinchado e consertado: está na garagem de casa', 4);
        } else { removeCar(c); wrecks.delete(c); }
      }
    }
  }
  fx.update(dt);
}
G.damageCar = damageCar; G.explodeCar = explodeCar; G.wrecks = wrecks;
// ROUBO DE CARRO: vai até a porta, abre, tira o motorista, entra e fecha
function stealCar(car) {
  const P = G.player;
  if (Math.abs(car.speed) > 12) { toast('O carro está rápido demais — espere ele diminuir', 2.5); return; }
  const di = G.drivers.findIndex((d) => d.car === car); if (di >= 0) G.drivers.splice(di, 1);
  const ai = G.aiDrivers.findIndex((d) => d.car === car); if (ai >= 0) G.aiDrivers.splice(ai, 1);
  for (const L of [whTraffic, bwTraffic]) { const k = L.findIndex((t) => t.car === car); if (k >= 0) L.splice(k, 1); } // trânsito de Westhaven/Blackwood: o carro agora é do jogador
  const pd = driverPool.find((d) => d.car === car); if (pd) pd.busy = true;
  car.jacked = true; car.driver = 'jack'; car.speed = 0;
  G.jack = { car, t: 0, phase: 'walk', pool: pd, look: pd ? pd.model.look : randomPedestrian(), x0: P.x, z0: P.z };
  G.inputLocked = true; if (G.weapons.current !== 'mao') G.weapons.equip('mao');
}
function updateJack(dt) {
  const J = G.jack; if (!J) return; const P = G.player, car = J.car; J.t += dt;
  const side = car.T.moto ? 0.55 : 1; const [dx, dz] = car.local(car.T.moto ? car.T.W / 2 + 0.45 : car.T.W / 2 + 0.55, car.T.moto ? 0 : -0.35);
  car.speed = 0;
  if (J.phase === 'walk') {
    const k = Math.min(1, J.t / 0.6); P.x = J.x0 + (dx - J.x0) * k; P.z = J.z0 + (dz - J.z0) * k;
    P.heading = Math.atan2(car.x - P.x, car.z - P.z); P.y = G.world.groundAt(P.x, P.z, 0.3, P.y + 0.3); P.sync();
    P.model.update(dt, { speed: k < 1 ? 3 : 0, grounded: true, mode: 'foot' });
    if (J.t >= 0.6) { J.phase = 'open'; J.t = 0; P.heading = car.heading - Math.PI / 2; P.sync(); }
  } else if (J.phase === 'open') {
    car.setDoor(Math.min(1, J.t / 0.35)); P.model.update(dt, { speed: 0, grounded: true, mode: 'foot' });
    if (J.t >= 0.35) { if (J.noVictim) { J.phase = 'enter'; J.t = 0; enterCarDirect(car); } else { J.phase = 'pull'; J.t = 0; P.model.punch(); } }
  } else if (J.phase === 'pull') {
    P.model.update(dt, { speed: 0, grounded: true, mode: 'foot' });
    if (!J.npc) {
      if (J.pool) { const d = J.pool; if (d.model.root.parent) d.model.root.parent.remove(d.model.root); d.car = null; d.busy = false; car.driverModel = null; }
      const [ox, oz] = car.local(car.T.W / 2 + 1.2, 0.2);
      const n = new NPC(scene, G.world, J.look, { name: 'Motorista', role: 'ped', lines: ['Socorro! Roubaram meu carro!', 'Ladrão!'], x: ox, z: oz, heading: car.heading - Math.PI / 2, behavior: 'stand' });
      G.npcs.push(n); G.world.dynamic.add(n); J.npc = n;
      const [fx, fz] = [Math.sin(car.heading + Math.PI / 2), Math.cos(car.heading + Math.PI / 2)]; // para fora pela porta (+x local)
      n.prevBehavior = 'panic'; n.panicFrom = [P.x, P.z]; n.knockDown(3.5, { x: fx * 3.2, y: 1.2, z: fz * 3.2 }, { x: n.x, y: n.y + 1.2, z: n.z });
      G.sound('punch');
    }
    if (J.t >= 0.6) { J.phase = 'enter'; J.t = 0; enterCarDirect(car); }
  } else if (J.phase === 'enter') {
    if (J.t >= 0.35) { J.phase = 'close'; J.t = 0; }
  } else if (J.phase === 'close') {
    car.setDoor(Math.max(0, 1 - J.t / 0.3));
    if (J.t >= 0.3) { car.setDoor(0); car.jacked = false; G.jack = null; G.inputLocked = false; if (!J.noVictim) witnessCrime(1, 'roubo de carro', J.npc); }
  }
}
G.stealCar = stealCar;
G.makeHumanoid = (look) => new Humanoid(look ?? randomPedestrian()); G.randomPedestrian = randomPedestrian; G.CHARACTERS = CHARACTERS;
// ---------------- ASSALTO AO BANCO (atividade livre, não faz parte da história) ----------------
function startHeist(teller) {
  const C = G.campaign(), S = G.story, B = G.city.bank;
  if (G.mission) { toast('Agora não — termine a missão primeiro', 2.5); return; }
  if (G.weapons.current === 'mao') { toast('Você precisa estar com uma arma na mão (Tab abre o menu de armas)', 3); return; }
  if (C.flags.heistDay != null && G.state.day - C.flags.heistDay < 2) { toast('O banco ainda está com a segurança reforçada. Volte daqui a alguns dias.', 3); return; }
  C.flags.heistDay = G.state.day;
  const caixa = 1500 + Math.round(Math.random() * 15) * 100; // o caixa entrega o dinheiro da gaveta na hora
  G.heist = { phase: 'vault', prog: 0, cash: 0, taken: caixa };
  G.addMoney(caixa); G.sound('cash');
  G.sound('siren', 4); showBanner('ASSALTO!', `O caixa entregou R$ ${caixa.toLocaleString('pt-BR')}. Agora vá até o cofre e fique perto dele para abrir`, false);
  G.wanted.stars = Math.max(G.wanted.stars, 2); G.crime(1, 'assalto ao banco', teller);
  const P = G.player;
  if (B.guardNpc && B.guardNpc.alive) { B.guardNpc.team = 'enemy'; B.guardNpc.behavior = 'hostile'; B.guardNpc.interactable = false; } // o segurança reage
  for (const n of G.npcs) if (n.alive && !n.inCar && n !== B.guardNpc && Math.hypot(n.x - P.x, n.z - P.z) < 20) {
    if (n.role === 'ped' || n.role === 'shop') { n.behavior = 'stand'; n.pose = 'handsup'; n.talking = false; }
  }
  S.objective('Abra o cofre (fique perto da porta redonda)', B.vault);
}
// traficantes fogem da polícia e de quem aponta arma para eles
let dealerT = 0;
function updateDealers(dt) {
  if ((dealerT -= dt) > 0) return; dealerT = 0.5;
  const P = G.player;
  for (const n of G.npcs) {
    if (n.role !== 'dealer' || !n.alive || n.behavior === 'panic') continue;
    const police = G.police.some((u) => Math.hypot(u.car.x - n.x, u.car.z - n.z) < 40) || G.npcs.some((o) => o.role === 'police' && o.alive && Math.abs(o.x - n.x) < 25 && Math.abs(o.z - n.z) < 25);
    const threat = P.aiming && Math.hypot(P.x - n.x, P.z - n.z) < 14;
    if (police || threat) { n.behavior = 'panic'; n.panicFrom = police ? [n.x - Math.sin(n.heading) * 5, n.z - Math.cos(n.heading) * 5] : [P.x, P.z]; n.panicT = 10; if (threat && Math.random() < 0.5) G.toast('"Sujou! Corre!"', 1.5); }
  }
}
function updateHeist(dt) {
  const H = G.heist; if (!H) return; const S = G.story, P = G.player, B = G.city.bank;
  if (H.phase === 'vault') {
    if (P.mode === 'foot' && Math.hypot(P.x - B.vault[0], P.z - B.vault[1]) < 2.2) {
      H.prog += dt / 12; S.objText = `Abrindo o cofre: ${Math.min(100, Math.round(H.prog * 100))}%`; $('objective').textContent = 'OBJETIVO: ' + S.objText;
      if (Math.random() < dt * 2) G.sound('page');
      if (H.prog >= 1) {
        H.phase = 'escape'; H.cash = 8000 + Math.round(Math.random() * 7000 / 100) * 100; H.taken += H.cash;
        G.addMoney(H.cash); // o dinheiro já vai para o bolso (se for preso, a polícia toma de volta)
        G.wanted.stars = Math.max(G.wanted.stars, 4); G.sound('cash'); toast(`Cofre aberto! +R$ ${H.cash.toLocaleString('pt-BR')} (total roubado: R$ ${H.taken.toLocaleString('pt-BR')})`, 3.5);
        S.objective('Fuja da polícia com o dinheiro (despiste todas as estrelas)', null);
      }
    }
    if (Math.hypot(P.x - B.vault[0], P.z - B.vault[1]) > 70) { G.heist = null; S.clearObjective(); toast(`Você fugiu só com o dinheiro do caixa (R$ ${H.taken.toLocaleString('pt-BR')})`, 3); }
  } else if (H.phase === 'escape' && G.wanted.stars === 0) {
    S.clearObjective(); showBanner('ASSALTO CONCLUÍDO', `Você despistou a polícia e ficou com R$ ${H.taken.toLocaleString('pt-BR')}`, false);
    G.heist = null; SAVE.writeSlot('auto', snapshot());
  }
}
G.startHeist = startHeist;
// ---------------- EVENTOS ALEATÓRIOS (tiroteio de gangues, perseguição policial, assalto) ----------------
const EV = { t: 70 + Math.random() * 50, active: null };
function provokeGang(n) { for (const m of G.npcs) if (m.gang === n.gang && m.alive) m.hatesPlayer = true; }
G.provokeGang = provokeGang;
function eventSpot(minD = 45, maxD = 120) {
  const P = G.player; const loops = G.city.pedLoops.filter((l) => { const d = Math.hypot(l.cx - P.x, l.cz - P.z); return d > minD && d < maxD && l.cx < 300; });
  if (!loops.length) return null; const l = pick(loops); const side = Math.floor(Math.random() * 4); const h = l.half;
  const pts = [[l.cx, l.cz - h], [l.cx + h, l.cz], [l.cx, l.cz + h], [l.cx - h, l.cz]]; return { p: pts[side], along: side % 2 === 0 ? [1, 0] : [0, 1] };
}
function spawnNpc(look, opts) { const n = new NPC(scene, G.world, look, opts); G.npcs.push(n); G.world.dynamic.add(n); return n; }
G.spawnNpc = spawnNpc; G.randomPedestrian = randomPedestrian;
function panicAround(x, z, r = 40) { for (const n of G.npcs) if (n.role === 'ped' && n.alive && !n.gang && !n.eventRole && Math.hypot(n.x - x, n.z - z) < r) { n.behavior = 'panic'; n.panicFrom = [x, z]; n.panicT = 10; } }
const EVENTS = {
  gangues() {
    const sp = eventSpot(); if (!sp) return null; const [x, z] = sp.p; const [ax, az] = sp.along;
    const gangs = [{ id: 'vermelhos', shirt: 0x8a1a1a, hat: 0x6a0a0a }, { id: 'azuis', shirt: 0x1a3a8a, hat: 0x0a1a5a }];
    const members = [];
    gangs.forEach((g, gi) => { for (let i = 0; i < 4; i++) {
      const look = { ...randomPedestrian('casual'), female: false, skirt: null, shirt: g.shirt, jacket: Math.random() < 0.5 ? 0x141414 : null, hat: Math.random() < 0.6 ? 'cap' : null, hatColor: g.hat, hairStyle: 'short' };
      const off = (gi ? 9 : -9) + (Math.random() - 0.5) * 4, lat = (i - 1.5) * 1.6;
      const n = spawnNpc(look, { name: gi ? 'Gangue Azul' : 'Gangue Vermelha', role: 'gang', x: x + ax * off - az * lat, z: z + az * off + ax * lat, behavior: 'gang', hp: 70, interactable: false });
      n.gang = g.id; n.gun = i < 2; n.gunDmg = 5; n.damage = 9; n.eventRole = true; members.push(n);
    } });
    panicAround(x, z); toast('Tiroteio entre gangues aqui perto!', 3); G.sound('shot');
    return { name: 'gangues', x, z, t: 0, members, update(dt) {
      this.t += dt; const alive = (id) => members.filter((m) => m.gang === id && m.alive).length;
      const P = G.player; const far = Math.hypot(P.x - x, P.z - z) > 220;
      if (!this.over && (alive('vermelhos') === 0 || alive('azuis') === 0)) { this.over = true; this.t = Math.max(this.t, 0); this.endT = this.t + 20; for (const m of members) if (m.alive) { m.behavior = 'panic'; m.panicFrom = [P.x, P.z]; m.panicT = 15; } }
      if (far || this.t > 150 || (this.over && this.t > this.endT)) { for (const m of members) if (!m.removed && Math.hypot(m.x - P.x, m.z - P.z) > 40) { m.remove(); G.world.dynamic.delete(m); } this.done = members.every((m) => m.removed || Math.hypot(m.x - P.x, m.z - P.z) > 40) || far; if (this.done) G.npcs = G.npcs.filter((m) => !m.removed); }
    } };
  },
  perseguicao() {
    const P = G.player; const sp = eventSpot(70, 160); if (!sp) return null;
    // rota de fuga: caminha pelos cruzamentos da cidade
    let a = Math.round((sp.p[0] - roadC(0)) / P_), b = Math.round((sp.p[1] - roadC(0)) / P_); a = Math.max(0, Math.min(N, a)); b = Math.max(0, Math.min(N, b));
    const route = []; let d = Math.floor(Math.random() * 4);
    for (let i = 0; i < 12; i++) { const D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let tries = 0; do { d = (d + (Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? 1 : 3)) % 4; tries++; } while ((a + D[d][0] < 0 || a + D[d][0] > N || b + D[d][1] < 0 || b + D[d][1] > N) && tries < 10); a += D[d][0]; b += D[d][1]; route.push([roadC(a), roadC(b)]); }
    const runner = makeCarAt(pick(['coupe', 'sedan', 'hatch', 'luxo']), route[0][0], route[0][1]);
    const rd = new RouteDriver(runner, route.slice(1), { speed: 22, rubber: false }); G.aiDrivers.push(rd);
    const cops = []; for (let i = 0; i < 2; i++) { const c = makeCarAt('police', route[0][0] - 12 - i * 10, route[0][1]); const cd = new ChaseDriver(c, () => runner, { speed: 24 }); G.aiDrivers.push(cd); cops.push({ c, cd }); }
    toast('Perseguição policial passando pela região!', 3); G.sound('siren', 3);
    return { name: 'perseguicao', t: 0, update(dt) {
      this.t += dt; const far = Math.hypot(runner.x - G.player.x, runner.z - G.player.z) > 260;
      if (rd.done || this.t > 75 || far) {
        for (const o of [rd, ...cops.map((k) => k.cd)]) { const i = G.aiDrivers.indexOf(o); if (i >= 0) G.aiDrivers.splice(i, 1); }
        for (const c of [runner, ...cops.map((k) => k.c)]) if (c !== G.car) { c.driver = null; if (Math.hypot(c.x - G.player.x, c.z - G.player.z) > 60) removeCar(c); }
        this.done = true;
      }
    } };
  },
  assalto() {
    const P = G.player; const peds = G.npcs.filter((n) => n.role === 'ped' && n.alive && !n.inCar && !n.eventRole && Math.hypot(n.x - P.x, n.z - P.z) > 25 && Math.hypot(n.x - P.x, n.z - P.z) < 70);
    if (!peds.length) return null; const v = pick(peds);
    const look = { ...randomPedestrian('casual'), female: false, skirt: null, hat: 'hood', hatColor: 0x141416, shirt: 0x1a1a1a, hairStyle: 'short' };
    const m = spawnNpc(look, { name: 'Assaltante', role: 'gang', x: v.x + Math.sin(v.heading) * 1.6, z: v.z + Math.cos(v.heading) * 1.6, behavior: 'mug', hp: 60, interactable: false });
    m.victim = v; m.gang = 'assalto'; m.gun = true; m.gunDmg = 6; m.eventRole = true;
    v.behavior = 'stand'; v.pose = 'handsup'; v.eventRole = true;
    toast('Um pedestre está sendo assaltado — ajude se quiser', 3);
    return { name: 'assalto', t: 0, update(dt) {
      this.t += dt;
      if (!m.alive && !this.rewarded) { this.rewarded = true; v.pose = null; v.behavior = 'stand'; G.addMoney(100); toast('"Obrigado por me ajudar!" — a vítima te deu R$ 100', 3); this.endT = this.t + 8; }
      if (m.alive && this.t > 9 && m.behavior === 'mug') { m.behavior = 'panic'; m.panicFrom = [v.x, v.z]; m.panicT = 20; v.pose = null; v.behavior = 'panic'; v.panicFrom = [m.x, m.z]; v.panicT = 5; }
      if ((this.endT && this.t > this.endT) || this.t > 40) { v.eventRole = false; if (v.loop) v.behavior = 'loop'; if (Math.hypot(m.x - G.player.x, m.z - G.player.z) > 30 || !m.alive) { m.remove(); G.world.dynamic.delete(m); G.npcs = G.npcs.filter((x) => x !== m); } this.done = true; }
    } };
  },
};
// atendentes das lojas de rua: aparecem só quando o jogador está perto (são dezenas de lojas)
let keeperT = 0;
function updateStoreKeepers(dt) {
  if ((keeperT -= dt) > 0) return; keeperT = 1;
  const P = G.player;
  for (const r of G.city.storeRooms) {
    const d = Math.hypot(r.x - P.x, r.z - P.z);
    if (!r.npc && d < 38) {
      const n = new NPC(scene, G.world, shopkeeperLook(), { name: 'Atendente — ' + r.name, role: 'shop', lines: [pick(SHOP_LINES), pick(SHOP_LINES)], x: r.x, z: r.z, y: r.y, heading: r.heading, behavior: 'stand' });
      G.npcs.push(n); G.world.dynamic.add(n); r.npc = n;
    } else if (r.npc && d > 70) { r.npc.remove(); G.world.dynamic.delete(r.npc); G.npcs = G.npcs.filter((x) => x !== r.npc); r.npc = null; }
  }
}
// gente da igreja e da escola (padre, fiéis, professores, alunos): aparecem de perto e no horário certo
function crowdLook(kind) {
  if (kind === 'priest') return { ...randomPedestrian('casual'), female: false, skirt: null, shirt: 0x141414, jacket: 0x141414, pants: 0x141414, shoes: 0x0a0a0a, hat: null, tie: null, badge: false, hairStyle: pick(['short', 'bald']), longSleeve: true, height: rr(0.98, 1.04) };
  if (kind === 'cop') return policeLook();
  if (kind === 'kid') return { ...randomPedestrian('casual'), height: rr(0.58, 0.7), build: rr(0.82, 0.92), shirt: pick([0xe84a3a, 0x3a8ae8, 0xf2c23a, 0x4ac86a, 0xe86ac8]), jacket: null, hat: null, tie: null, skirt: null };
  if (kind === 'student') return { ...randomPedestrian('casual'), height: rr(0.76, 0.86), build: rr(0.85, 0.95), shirt: 0xf2f2f2, pants: 0x1a2a5a, jacket: null, hat: null, tie: null };
  return randomPedestrian();
}
function updateCrowds() {
  const P = G.player, h = G.state.hour ?? 12;
  for (const c of G.city.crowds) {
    const d = Math.hypot(c.x - P.x, c.z - P.z); const open = h >= c.hours[0] && h < c.hours[1];
    if (!c.npcs && d < c.r) {
      c.npcs = [];
      for (const q of c.people) {
        if (!open && q.kind !== 'priest') continue;
        const n = new NPC(scene, G.world, crowdLook(q.kind), { name: q.name, role: 'ped', lines: q.lines.slice(), x: q.x, z: q.z, y: q.y, heading: q.heading, behavior: q.behavior || (q.chair ? 'chair' : 'stand'), loop: q.loop });
        if (q.chair) { n.fixedY = true; n.y = q.y; }
        G.npcs.push(n); G.world.dynamic.add(n); c.npcs.push(n);
      }
    } else if (c.npcs && d > c.r + 35) {
      for (const n of c.npcs) { n.remove(); G.world.dynamic.delete(n); } G.npcs = G.npcs.filter((x) => !c.npcs.includes(x)); c.npcs = null;
    }
  }
}
// CACHORROS E GATOS: aparecem nas calçadas, quintais e praças perto do jogador (somem de longe)
G.pets = []; let petT = 0, lastShotPos = null, lastShotT = -99;
G.makePet = (breed, x, z, name = "Teste") => { const a = new Pet(scene, G.world, breed, x, z, name); G.pets.push(a); return a; };
G.noteShot = (x, z) => { lastShotPos = [x, z]; lastShotT = G.story.t; };
function spawnPet(dog) {
  const P = G.player; const loops = G.city.pedLoops.filter((l) => ['res', 'park', 'mixed', 'apart', 'shops', 'shops2', 'down', 'bwres', 'square', 'bwshops', 'bwmixed', 'church', 'school', 'mall'].includes(l.type) && Math.hypot(l.cx - P.x, l.cz - P.z) < 120);
  if (!loops.length) return;
  for (let tries = 0; tries < 12; tries++) {
    const l = pick(loops); const side = Math.floor(Math.random() * 4), t = (Math.random() - 0.5) * 1.6 * l.half; const inset = l.half - (dog ? rr(0, 3) : rr(1.5, 5));
    const [x, z] = side === 0 ? [l.cx + t, l.cz - inset] : side === 1 ? [l.cx + inset, l.cz + t] : side === 2 ? [l.cx + t, l.cz + inset] : [l.cx - inset, l.cz + t];
    const d = Math.hypot(x - P.x, z - P.z); if (d < 35 || d > 95) continue;
    const r = G.world.resolveCircle(x, z, 0.4, G.world.groundFn(x, z) + 0.05, G.world.groundFn(x, z) + 0.6, 0.25, null); if (r.hit) continue;
    const breeds = Object.keys(BREEDS).filter((k) => (BREEDS[k].sp === 'dog') === dog && breedReady(k)); if (!breeds.length) return;
    const pet = new Pet(scene, G.world, pick(breeds), x, z, pick(dog ? DOG_NAMES : CAT_NAMES)); G.pets.push(pet); return;
  }
}
let petsWarm = false;
function updatePets(dt) {
  if (!started) return; const P = G.player;
  if (!petsWarm) petsWarm = warmBreeds(dt > 1 / 40 ? 3 : 6); // malhas das raças: geradas aos poucos
  if ((petT -= dt) <= 0) {
    petT = 1.2;
    const maxDog = Math.round(Q.peds / 22) + 1, maxCat = Math.max(1, Math.round(Q.peds / 30));
    for (let i = G.pets.length - 1; i >= 0; i--) { const a = G.pets[i]; if (Math.hypot(a.x - P.x, a.z - P.z) > 125) { a.remove(); G.pets.splice(i, 1); } }
    if (!G.flight && !G.mission) {
      if (G.pets.filter((a) => a.dog).length < maxDog) spawnPet(true);
      if (G.pets.filter((a) => !a.dog).length < maxCat) spawnPet(false);
    }
  }
  const threat = G.story.t - lastShotT < 4 ? lastShotPos : null;
  const ctx = { player: P, cars: G.cars.filter((c) => Math.abs(c.speed) > 3 && Math.abs(c.x - P.x) < 110 && Math.abs(c.z - P.z) < 110), threat, sound: (n) => G.sound(n, 2) };
  for (const a of G.pets) { const d = Math.hypot(a.x - P.x, a.z - P.z); a.a.root.visible = d < 90 * LODM; if (d < 90 * LODM) a.update(dt, ctx); }
}
function nearestPet() { const P = G.player; let best = null, bd = 1.7; for (const a of G.pets) { const d = Math.hypot(a.x - P.x, a.z - P.z); if (d < bd) { bd = d; best = a; } } return best; }
function petAnimal(a) { a.pet(); G.sound(a.dog ? 'bark' : 'purr', 3); G.player.crouchToggle = true; setTimeout(() => { G.player.crouchToggle = false; }, 2500); toast(a.dog ? `${a.name} abanou o rabo todo feliz!` : `${a.name} ronronou e deitou de barriga para cima.`, 2.5); const C = G.campaign(); C.needs.dor = Math.max(0, C.needs.dor - 5); }
// WESTHAVEN: libera depois do Prólogo (missão de fuga); pedestres e trânsito próprios aparecem só com o jogador lá
const whPeds = [], whTraffic = []; let whT = 0;
// semáforo de Westhaven para o trânsito: olha o cruzamento do próximo ponto da rota e o sentido do carro
function whLightStop(car, ax, az, tx, tz, dist, ctx) {
  const a = Math.round((tx - WH.x) / WH.P + WH.n / 2), b = Math.round((tz - WH.z) / WH.P + WH.n / 2);
  if (!whSignal(a, b) || Math.abs(tx - whRoad(a)) > 5 || Math.abs(tz - whRoadZ(b)) > 5) return false;
  const st = ctx.lights.state(Math.abs(tx - ax) > Math.abs(tz - az) ? 'EW' : 'NS');
  if (st === 'G') return false;
  return st === 'R' ? dist > 6.5 && dist < 22 : dist > 11 && dist < 22; // no amarelo, quem já está em cima passa
}
function whLoopRoute(j, k) { // volta no quarteirão, na faixa junto à calçada
  const x0 = whRoad(j) + 2.6, x1 = whRoad(j + 1) - 2.6, z0 = whRoadZ(k) + 2.6, z1 = whRoadZ(k + 1) - 2.6;
  const one = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; const r = []; for (let i = 0; i < 6; i++) r.push(...one); return r;
}
// trânsito de Blackwood: carros dando voltas nos quarteirões, na faixa junto à calçada (só perto do jogador)
const bwTraffic = []; let bwT = 0;
function updateBlackwoodTraffic(dt) {
  if (!started || (bwT -= dt) > 0) return; bwT = 1; const P = G.player; const inside = inBlackwood(P.x, P.z, 50);
  for (let i = bwTraffic.length - 1; i >= 0; i--) { const t = bwTraffic[i]; const c = t.car; if (c.removed || t.drv.done || !inside || Math.hypot(c.x - P.x, c.z - P.z) > 200) { const a = G.aiDrivers.indexOf(t.drv); if (a >= 0) G.aiDrivers.splice(a, 1); if (!c.removed && G.car !== c) removeCar(c); bwTraffic.splice(i, 1); } }
  if (!inside || bwTraffic.length >= Math.max(3, Math.round(Q.traffic * 0.35))) return;
  const j = Math.floor(Math.random() * BW.n), k = Math.floor(Math.random() * BW.n);
  const x0 = bwRoad(j) + 2.6, x1 = bwRoad(j + 1) - 2.6, z0 = bwRoadZ(k) + 2.6, z1 = bwRoadZ(k + 1) - 2.6; const one = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; const route = []; for (let i = 0; i < 6; i++) route.push(...one);
  const i0 = Math.floor(Math.random() * 4), st = route[i0]; const d = Math.hypot(st[0] - P.x, st[1] - P.z); if (d < 40 || d > 180) return;
  if (G.cars.some((c) => Math.hypot(c.x - st[0], c.z - st[1]) < 6)) return;
  const c = makeCarAt(pick(['classico', 'sedan', 'pickup', 'besouro', 'popular', 'hatch', 'suv']), st[0], st[1]); const r2 = route.slice(i0 + 1); c.place(st[0], st[1], Math.atan2(r2[0][0] - st[0], r2[0][1] - st[1]));
  const drv = new RouteDriver(c, r2, { speed: 9, rubber: false }); G.aiDrivers.push(drv); bwTraffic.push({ car: c, drv });
}
function updateWesthaven(dt) {
  if (!started || !G.westhaven) return; const W = G.westhaven, P = G.player;
  const C = G.state && G.state.ethan; const ok = C && C.done && C.done.includes('prologo');
  if (ok && !W.unlocked) { W.unlock(); if (G.campaign().flags && !G.campaign().flags.whMsg && !G.mission) { G.campaign().flags.whMsg = true; setTimeout(() => toast('WESTHAVEN DESBLOQUEADA — pegue a rodovia oeste e atravesse a ponte gigante', 5), 1500); } }
  if (!W.unlocked && Math.hypot(P.x - W.gateSign.x, P.z - W.gateSign.z) < 14 && (whT -= dt) < 0) { whT = 4; toast('Ponte de Westhaven interditada (abre depois da missão de fuga)', 3); }
  if ((W.tick = (W.tick || 0) - dt) > 0) return; W.tick = 1;
  const inside = inWesthaven(P.x, P.z, 60);
  // pedestres
  for (let i = whPeds.length - 1; i >= 0; i--) { const n = whPeds[i]; if (!inside || Math.hypot(n.x - P.x, n.z - P.z) > 170) { n.remove(); G.world.dynamic.delete(n); G.npcs = G.npcs.filter((x) => x !== n); whPeds.splice(i, 1); } }
  if (inside && W.unlocked) {
    const want = Math.round(Q.peds * 0.35); const loops = G.city.pedLoops.filter((l) => l.cx < -830 && Math.hypot(l.cx - P.x, l.cz - P.z) < 140);
    for (let k = 0; k < 4 && whPeds.length < want && loops.length; k++) { const n = new NPC(scene, G.world, randomPedestrian(), { name: 'Pedestre', role: 'ped', lines: [pick(PED_LINES)], behavior: 'loop', loop: pick(loops) }); if (Math.hypot(n.x - P.x, n.z - P.z) < 30) { n.remove(); continue; } G.npcs.push(n); G.world.dynamic.add(n); whPeds.push(n); }
  }
  // trânsito
  for (let i = whTraffic.length - 1; i >= 0; i--) { const t = whTraffic[i]; const c = t.car; if (c.removed || t.drv.done || !inside || Math.hypot(c.x - P.x, c.z - P.z) > 230) { const a = G.aiDrivers.indexOf(t.drv); if (a >= 0) G.aiDrivers.splice(a, 1); if (!c.removed && G.car !== c) removeCar(c); whTraffic.splice(i, 1); } }
  for (let n = 0; n < 2; n++) if (inside && W.unlocked && whTraffic.length < Math.round(Q.traffic * 0.9)) {
    const j = Math.floor(Math.random() * WH.n), k = Math.floor(Math.random() * WH.n);
    if (!((j === 6 || j === 7) && (k === 1 || k === 2))) { // não dentro do estádio
      const route = whLoopRoute(j, k); const st = route[Math.floor(Math.random() * 4)];
      if (Math.hypot(st[0] - P.x, st[1] - P.z) > 45 && Math.hypot(st[0] - P.x, st[1] - P.z) < 200) {
        const c = makeCarAt(pick(['sedan', 'hatch', 'popular', 'suv', 'pickup', 'taxi', 'luxo', 'coupe', 'classico', 'sedan', 'hatch', 'moto_urbana', 'scooter', 'besouro']), st[0], st[1]);
        const i0 = route.indexOf(st); const r2 = route.slice(i0 + 1); c.place(st[0], st[1], Math.atan2(r2[0][0] - st[0], r2[0][1] - st[1]));
        const drv = new RouteDriver(c, r2, { speed: 11, rubber: false, signal: whLightStop }); G.aiDrivers.push(drv); whTraffic.push({ car: c, drv });
      }
    }
  }
}
// ESTÁDIO DE WESTHAVEN: jogos todo dia às 13h e às 20h (horário do jogo). Ingresso R$ 200 na bilheteria.
G.onWesthavenBuild = (wh) => { wh.onPraca = (F) => { const pr = new Praca(scene, wh.world, wh.city); pr.build(F); G.praca = pr; }; wh.onStadium = (B) => { const s = new Stadium(scene, G.world || wh.world, wh.city); s.build(B); s.buildCrowd(Math.round(1400 + (Q.peds || 70) * 22)); G.stadium = s;
  wh.city.crowds.push({ x: s.spots.ticketClerk[0], z: s.spots.ticketClerk[1], r: 45, hours: [0, 24], people: [{ kind: 'staff', x: s.spots.ticketClerk[0], z: s.spots.ticketClerk[1], heading: 0, y: CURB, name: 'Bilheteria do Estádio', lines: ['Ingresso para o jogo de hoje: R$ 200.', 'Os portões abrem uma hora antes da partida.'] }] }); }; };
const MATCH_SLOTS = [13, 20];
const SD = { match: null, key: null, played: new Set(), amb: null, scoreT: 0, seat: null, trophyT: 0 };
G.stadiumState = SD;
function matchInfo() { // partida em andamento ou a próxima (hoje)
  const h = G.state.hour, day = G.state.day;
  if (SD.match) return { live: true, key: SD.key, slot: SD.slot, away: SD.match.away };
  for (const sl of MATCH_SLOTS) { const key = day + '-' + sl; if (SD.played.has(key)) continue; if (h < sl + 0.25) return { live: false, key, slot: sl, soon: h >= sl - 1, away: AWAYS[(day * 2 + MATCH_SLOTS.indexOf(sl)) % AWAYS.length] }; }
  return { live: false, key: null, slot: MATCH_SLOTS[0], tomorrow: true };
}
G.startMatchNow = () => { const day = G.state.day; const sl = MATCH_SLOTS.find((x) => !SD.played.has(day + '-' + x)) ?? 13; startMatch(day + '-' + sl, sl); };
function startMatch(key, slot) {
  const S2 = G.stadium; if (!S2 || SD.match) return; const away = AWAYS[(G.state.day * 2 + MATCH_SLOTS.indexOf(slot)) % AWAYS.length];
  const tun = S2.spots.playerTunnel; SD.match = new Match(scene, { away, ox: ST.x, oz: ST.z, tunnel: [tun[0] - ST.x, tun[1] - ST.z], sound: (n) => { const P = G.player; if (Math.hypot(P.x - ST.x, P.z - ST.z) < 160) G.sound(n); } });
  SD.key = key; SD.slot = slot; SD.played.add(key);
  if (Math.hypot(G.player.x - ST.x, G.player.z - ST.z) < 400) toast(`Começou: Westhaven FC x ${away.name} no Estádio de Westhaven`, 3);
}
function updateStadium(dt) {
  const S2 = G.stadium; if (!started || !S2) return; const P = G.player, C = G.campaign();
  const d = Math.hypot(P.x - ST.x, P.z - ST.z);
  // agenda
  const info = matchInfo();
  if (!SD.match && info.key && G.state.hour >= info.slot && G.state.hour < info.slot + 0.25 && !G.flight) startMatch(info.key, info.slot);
  const M2 = SD.match;
  if (M2) {
    M2.setVisible(d < 240); M2.update(dt);
    const ex = M2.excite, goal = M2.goalT > 0 ? 1 : 0;
    S2.crowdU.uTime.value += dt; S2.crowdU.uExcite.value = ex; S2.crowdU.uCheer.value = goal ? (M2.cheerSide === 0 ? 1 : -1) : 0; S2.crowdU.uGoal.value = goal;
    if ((SD.scoreT -= dt) <= 0) { SD.scoreT = 0.5; S2.drawScore('WESTHAVEN', M2.away.short, M2.score[0], M2.score[1], 'WESTHAVEN FC x ' + M2.away.name.toUpperCase(), M2.clock()); }
    if (M2.over) { C.flags.lastMatch = `Westhaven FC ${M2.score[0]} x ${M2.score[1]} ${M2.away.name}`; if (d < 300) toast('Fim de jogo: ' + C.flags.lastMatch, 4); G.phone && G.phone.addPost && G.phone.addPost({ user: 'westhaven_fc', tag: 'FUTEBOL', text: 'Fim de jogo no Estádio de Westhaven: ' + C.flags.lastMatch + '.', notify: false }); M2.dispose(); SD.match = null; S2.setCrowd(false); S2.drawScore('WESTHAVEN', '—', M2.score[0], M2.score[1], 'ÚLTIMO JOGO', 'FIM DE JOGO'); }
  }
  S2.setCrowd(!!SD.match && d < 260);
  // som da torcida
  if (G.audio && G.audio.ctx && settings.sound) { if (!SD.amb) SD.amb = crowdAmbience(G.audio.ctx); SD.amb.set(SD.match ? Math.max(0, 1 - d / 220) : 0, SD.match ? SD.match.excite : 0, dt); }
  // catracas: abertas sem jogo; com jogo (ou 1h antes) só com ingresso
  const needTicket = info.live || info.soon; const hasTicket = C.ticket && C.ticket === info.key;
  for (const t of S2.turnstiles) t.set(!needTicket || hasTicket);
  // troféus 3D: só desenhados perto da sala
  if ((SD.trophyT -= dt) <= 0) { SD.trophyT = 0.5; const near = Math.hypot(P.x - S2.trophyRoomAt[0], P.z - S2.trophyRoomAt[1]) < 40; for (const m of S2.trophyMeshes) m.visible = near; }
  // sentado na arquibancada
  if (SD.seat) { const st = SD.seat; P.place(st.x, st.z, st.heading); P.y = st.y; P.pose = 'chair'; P.vx = P.vz = 0; }
}
// interações do estádio (chamadas na lista de interações a pé). Retorna o texto do aviso ou null
function stadiumPrompt(free) {
  const S2 = G.stadium; if (!S2) return null; const P = G.player, C = G.campaign();
  if (Math.hypot(P.x - ST.x, P.z - ST.z) > 90) return null;
  if (SD.seat) { if (free && G.consumeInteract()) { const st = SD.seat; SD.seat = null; P.pose = null; P.place(st.x - Math.sin(st.heading) * -0.0 + Math.sin(st.heading) * 0.5, st.z + Math.cos(st.heading) * 0.5, st.heading); } return '[E] Levantar'; }
  const [tx, tz] = S2.spots.ticket;
  if (Math.hypot(P.x - tx, P.z - tz) < 2.2) {
    const info = matchInfo();
    if (!info.key) return 'Bilheteria: não há mais jogos hoje. Próximo: amanhã às 13h';
    if (C.ticket === info.key) return `Ingresso comprado: Westhaven FC x ${info.away.name} (${info.slot}h)`;
    if (free && G.consumeInteract()) {
      if (C.money < 200) toast(`Dinheiro insuficiente: o ingresso custa R$ 200 (você tem R$ ${C.money})`, 3);
      else { G.addMoney(-200); C.ticket = info.key; G.sound('cash'); toast(`Ingresso comprado! Westhaven FC x ${info.away.name} às ${info.slot}h — passe pela catraca`, 4); }
    }
    return `[E] Comprar ingresso — R$ 200 (Westhaven FC x ${info.away.name}, ${info.live ? 'jogo em andamento' : 'às ' + info.slot + 'h'})`;
  }
  for (const T of S2.trophySpots) if (Math.hypot(P.x - T.x, P.z - T.z) < 1.7) { const tr = TROPHIES[T.i]; if (free && G.consumeInteract()) G.showDocument(`${tr.name} — ${tr.year}`, `<p style="font-size:18px"><b>${tr.name}</b></p><p>Ano da conquista: <b>${tr.year}</b></p><p>Clube: <b>${tr.club}</b></p><p>Troféu original exposto na Sala de Troféus do Estádio de Westhaven.</p>`); return `[E] Ver troféu: ${tr.name} ${tr.year}`; }
  const seat = S2.nearestSeat(P.x, P.z, 1.1);
  if (seat && Math.abs(P.y - seat.y) < 0.9 && P.mode === 'foot') { if (free && G.consumeInteract()) { SD.seat = seat; } return SD.match ? '[E] Sentar e assistir ao jogo' : '[E] Sentar'; }
  return null;
}
G.stadiumPrompt = stadiumPrompt;
// RACHA DE LOS VALLES: avisa no celular quando abre e junta curiosos na largada
let rachaWasOpen = false; const rachaFans = [];
function updateRacha() {
  if (!started) return; const C = G.campaign(); const open = rachaOpen(C, G) && !G.mission;
  const m = SIDE_MISSIONS.find((x) => x.id === 'racha_lv'); const st = m.start(G); const P = G.player;
  if (open && !rachaWasOpen) { G.phone.addPost({ user: 'lv_rachas', tag: 'RUMOR', text: 'Hoje tem racha nas avenidas! Largada na avenida oeste. Prêmio: 2 mil pro primeiro, mil pro segundo e 500 pro terceiro. Marcador verde no mapa.', notify: true }); toast('Racha hoje à noite! Veja o marcador verde no mapa', 3.5); }
  rachaWasOpen = open;
  const d = Math.hypot(st[0] - P.x, st[1] - P.z);
  if (open && d < 70 && !rachaFans.length) {
    for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1; const n = new NPC(scene, G.world, randomPedestrian(), { name: 'Curioso do racha', role: 'ped', lines: [pick(['Esse racha vai ser pesado!', 'Aposto no carro preto.', 'Se a polícia aparecer, todo mundo corre!', 'Já viu o turbo daquele ali?'])], x: st[0] + side * (6.5 + Math.random()), z: st[1] - 8 + i * 3.2, heading: side > 0 ? -Math.PI / 2 : Math.PI / 2, behavior: 'stand' }); G.npcs.push(n); G.world.dynamic.add(n); rachaFans.push(n); }
  } else if (rachaFans.length && (!open || d > 110)) {
    for (const n of rachaFans) { n.remove(); G.world.dynamic.delete(n); } G.npcs = G.npcs.filter((x) => !rachaFans.includes(x)); rachaFans.length = 0;
  }
}
// clientes do shopping: andam em volta do chafariz; só existem com o jogador por perto
const mallPeds = [];
function updateMallShoppers() {
  if (keeperT === 1) { updateCrowds(); updateRacha(); }
  const c = G.city.mallCenter; if (!c || keeperT !== 1) return; // roda junto com os atendentes (1x por segundo)
  const d = Math.hypot(c[0] - G.player.x, c[1] - G.player.z);
  if (!mallPeds.length && d < 45) {
    for (let i = 0; i < 12; i++) { const n = new NPC(scene, G.world, randomPedestrian(), { name: 'Cliente', role: 'ped', lines: [pick(PED_LINES)], behavior: 'loop', loop: G.city.mallLoops[i % 2] }); G.npcs.push(n); G.world.dynamic.add(n); mallPeds.push(n); }
  } else if (mallPeds.length && d > 85) {
    for (const n of mallPeds) { n.remove(); G.world.dynamic.delete(n); } G.npcs = G.npcs.filter((x) => !mallPeds.includes(x)); mallPeds.length = 0;
  }
}
// VEÍCULOS DE EMERGÊNCIA: viatura, ambulância ou bombeiros passam com sirene de vez em quando
const emergency = []; let emergT = 25 + Math.random() * 30;
function updateEmergency(dt) {
  if (!started) return; const P = G.player;
  for (const e of emergency) {
    const c = e.car; const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d < 75 && (e.sirenCd -= dt) <= 0) { e.sirenCd = 3.2; G.sound('siren', 2.6); }
    if (e.drv.done || d > 320 || (e.t += dt) > 120) { const i = G.aiDrivers.indexOf(e.drv); if (i >= 0) G.aiDrivers.splice(i, 1); if (c !== G.car && c.driver !== 'player') removeCar(c); e.dead = true; }
  }
  for (let i = emergency.length - 1; i >= 0; i--) if (emergency[i].dead) emergency.splice(i, 1);
  if (G.mission || G.flight || emergency.length >= 2 || (emergT -= dt) > 0) return;
  emergT = 40 + Math.random() * 60;
  // nasce num cruzamento a 120-200 m, passa perto do jogador e segue adiante
  const gi = (v) => Math.max(0, Math.min(N, Math.round((v - roadC(0)) / P_)));
  const pa = gi(P.x), pb = gi(P.z); let a, b, tries = 0;
  do { a = Math.floor(Math.random() * (N + 1)); b = Math.floor(Math.random() * (N + 1)); tries++; } while (tries < 30 && (Math.hypot(roadC(a) - P.x, roadC(b) - P.z) < 120 || Math.hypot(roadC(a) - P.x, roadC(b) - P.z) > 220));
  if (Math.abs(P.x) > 260 || Math.abs(P.z) > 260) return; // fora de Los Valles
  const route = []; let ca = a, cb = b;
  while ((ca !== pa || cb !== pb) && route.length < 14) { if (ca !== pa && (cb === pb || Math.random() < 0.5)) ca += Math.sign(pa - ca); else cb += Math.sign(pb - cb); route.push([roadC(ca), roadC(cb)]); }
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (let k = 0; k < 5; k++) { const d = pick(D.filter(([dx, dz]) => ca + dx >= 0 && ca + dx <= N && cb + dz >= 0 && cb + dz <= N)); ca += d[0]; cb += d[1]; route.push([roadC(ca), roadC(cb)]); }
  const type = pick(['police', 'ambulancia', 'bombeiros', 'ambulancia', 'police']);
  const car = makeCarAt(type, roadC(a), roadC(b)); car.emergency = true; car.heading = Math.atan2(route[0][0] - car.x, route[0][1] - car.z); car.syncTransform(0);
  const drv = new RouteDriver(car, route, { speed: type === 'bombeiros' ? 19 : 23, rubber: false }); G.aiDrivers.push(drv);
  emergency.push({ car, drv, t: 0, sirenCd: 0 });
}
G.spawnEmergency = () => { emergT = 0; updateEmergency(0.01); return emergency.map((e) => e.car.type); };
G.emergency = emergency;
G.makeCarAt = (t, x, z) => makeCarAt(t, x, z);
function makeCarAt(type, x, z) { const c = new Vehicle(type, pick(CAR_COLORS), G.world); scene.add(c.group); G.world.dynamic.add(c); G.cars.push(c); c.place(x, z, 0); c.fuel = 1; return c; }
function updateEvents(dt) {
  if (!started || G.mission || G.heist || G.flight) return;
  if (EV.active) { EV.active.update(dt); if (EV.active.done) EV.active = null; return; }
  if ((EV.t -= dt) > 0) return;
  EV.t = 110 + Math.random() * 110;
  const kind = pick(['gangues', 'gangues', 'perseguicao', 'assalto']);
  EV.active = EVENTS[kind]() || null;
}
G.startEvent = (k) => { if (EV.active) return EV.active.name; EV.active = EVENTS[k](); return EV.active && EV.active.name; };
G.EV = EV;
// ---------------- AVIÃO: embarque pela escada, voo e pouso ----------------
function planeBoardSpot() {
  const P = G.player, pl = G.plane, Z = G.zones.spots; if (P.mode !== 'foot') return null;
  const parked = Math.hypot(pl.x - Z.planePark[0], pl.z - Z.planePark[1]) < 3 && Math.abs(pl.speed) < 0.5;
  if (parked && Math.hypot(P.x - Z.stairBase[0], P.z - Z.stairBase[1]) < 2.4) return { stairs: true };
  const [dx, dz] = pl.local(pl.dims.R + 1.4, 8);
  if (Math.hypot(P.x - dx, P.z - dz) < 2.6) return { stairs: false, door: [dx, dz] };
  return null;
}
function boardPlane(st) {
  const P = G.player, Z = G.zones.spots;
  if (G.weapons.current !== 'mao') G.weapons.equip('mao');
  G.board = { t: 0, phase: 'walk', st, x0: P.x, z0: P.z, y0: P.y };
  G.inputLocked = true; P.mode = 'board'; // a física de andar fica desligada durante a animação
}
function updateBoarding(dt) {
  const B = G.board; if (!B) return; const P = G.player, Z = G.zones.spots, pl = G.plane; B.t += dt;
  const base = B.st.stairs ? Z.stairBase : B.st.door, top = B.st.stairs ? Z.stairTop : B.st.door;
  const gy = G.world.groundFn(base[0], base[1]); const topY = gy + (B.st.stairs ? Z.stairH : 2.2);
  if (B.phase === 'walk') {
    const k = Math.min(1, B.t / 0.5); P.x = B.x0 + (base[0] - B.x0) * k; P.z = B.z0 + (base[1] - B.z0) * k; P.heading = Math.atan2(top[0] - base[0], (top[1] - base[1]) || -1); P.sync();
    P.model.update(dt, { speed: 1.6, grounded: true, mode: 'foot' });
    if (B.t >= 0.5) { B.phase = 'climb'; B.t = 0; }
  } else if (B.phase === 'climb') { // sobe degrau por degrau
    const D = B.st.stairs ? 1.9 : 0.7; const k = Math.min(1, B.t / D);
    P.x = base[0] + (top[0] - base[0]) * k; P.z = base[1] + (top[1] - base[1]) * k; P.y = gy + (topY - gy) * k; P.sync();
    P.model.update(dt, { speed: 1.4, grounded: true, mode: 'foot' });
    if (B.t >= D) { B.phase = 'enter'; B.t = 0; P.heading = pl.heading - Math.PI / 2; P.sync(); }
  } else if (B.phase === 'enter') { // entra pela porta
    const k = Math.min(1, B.t / 0.5); const [ix, iz] = pl.local(0, 8); P.x = top[0] + (ix - top[0]) * k; P.z = top[1] + (iz - top[1]) * k; P.y = topY; P.sync();
    P.model.update(dt, { speed: 1.4, grounded: true, mode: 'foot' });
    if (B.t >= 0.5) { G.board = null; startFlight(); }
  }
}
function startFlight() {
  const P = G.player; P.mode = 'plane'; P.model.root.visible = false; G.flight = { camT: 0 }; G.inputLocked = false; G.camOverride = true;
  showBanner('AVIÃO', 'W/S motor · A/D virar · Espaço sobe o nariz · Shift desce · E sai (parado no chão)', false);
  toast('Acelere (W) até 150 km/h e puxe o nariz (Espaço) para decolar', 5); G.sound('ping');
}
function endFlight(crash = false) {
  const P = G.player, pl = G.plane; G.flight = null; G.camOverride = false; P.mode = 'foot'; P.model.root.visible = true; camera.fov = settings.fov; camera.far = Q.far; camera.updateProjectionMatrix();
  const [ox, oz] = crash ? [pl.x, pl.z] : pl.local(pl.dims.R + 2, 8); P.place(ox, oz, pl.heading); G.cam.yaw = pl.heading + Math.PI; G.cam.initialized = false;
  G.audio.update(false, 0, 0, 'jet');
}
const _cp = new THREE.Vector3(), _cl = new THREE.Vector3();
function updateFlight(dt) {
  if (!G.flight) return; const pl = G.plane, P = G.player, S = G.story;
  const locked = G.inputLocked || G.phone.open || paused;
  const inp = locked ? { throttle: 0, steer: 0, pitch: 0 } : { throttle: (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0), steer: (down('KeyA', 'ArrowLeft') ? 1 : 0) - (down('KeyD', 'ArrowRight') ? 1 : 0), pitch: (down('Space') ? 1 : 0) - (down('ShiftLeft', 'ShiftRight') ? 1 : 0) };
  if (G.testPlaneInput) Object.assign(inp, G.testPlaneInput);
  const ev = pl.update(dt, inp);
  P.x = pl.x; P.z = pl.z; P.y = pl.y;
  if (ev === 'land') toast('Pouso! Use S para frear e E para sair quando parar', 3);
  if (pl.atEdge && !G.flight.edgeMsg) { G.flight.edgeMsg = true; toast('Limite do mapa — voltando para a cidade', 2.5); } else if (!pl.atEdge) G.flight.edgeMsg = false;
  if (ev === 'crash') {
    G.flash(); G.sound('crash'); G.shake && G.shake(0.6); pl.group.visible = false;
    endFlight(true); damagePlayer(65); P.startRagdoll({ x: Math.sin(pl.heading) * 6, y: 4, z: Math.cos(pl.heading) * 6 }, null, 3);
    showBanner('O AVIÃO CAIU', 'Um novo avião estará no aeroporto em instantes', true);
    setTimeout(() => { pl.group.visible = true; pl.place(...G.zones.spots.planePark); }, 8000);
    return;
  }
  if (!locked && hit('KeyE') && pl.onGround && pl.speed < 3) { endFlight(false); return; }
  if (!locked && hit('KeyE') && !(pl.onGround && pl.speed < 3)) toast('Pare o avião no chão para sair', 1.5);
  // câmera de perseguição atrás do avião
  const fx = Math.sin(pl.heading), fz = Math.cos(pl.heading);
  _cp.set(pl.x - fx * 32, pl.y + 9 + Math.max(0, -pl.pitch) * 8, pl.z - fz * 32);
  const k = G.flight.camT === 0 ? 1 : Math.min(1, dt * 4); G.flight.camT += dt;
  camera.position.lerp(_cp, k); _cl.set(pl.x + fx * 12, pl.y + 2.5 + Math.sin(pl.pitch) * 10, pl.z + fz * 12); camera.lookAt(_cl);
  if (camera.fov !== settings.fov + 6 || camera.far < 1500) { camera.fov = settings.fov + 6; camera.far = 1800; camera.updateProjectionMatrix(); }
  G.audio.update(true, 10 + pl.throttle * 40, pl.throttle, 'jet');
}
G.boardPlane = boardPlane; G.planeBoardSpot = planeBoardSpot;
// ---------------- CÓDIGOS (app do celular) ----------------
const spawned = [];
// VAGA PARA UM VEÍCULO NOVO: ponto livre mais próximo NA RUA (alinhado com ela), fora de prédios, sem bater
// em nada e longe de outros carros. Sem rua por perto (campo, interior), usa chão livre a céu aberto.
function footprintOk(x, z, h, len, wid, needRoad) {
  const W = G.world, f = [Math.sin(h), Math.cos(h)], sd = [f[1], -f[0]]; const g0 = W.groundFn(x, z);
  if (BAY && x > BAY.x0 - 4 && x < BAY.x1 + 4 && !(Math.abs(z) < 8)) return false; // água da baía
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]]) {
    const px = x + f[0] * len * a + sd[0] * wid * b, pz = z + f[1] * len * a + sd[1] * wid * b; const g = W.groundFn(px, pz);
    if (Math.abs(g - g0) > 0.06) return false; // meio-fio, degrau ou rampa embaixo
    if (needRoad && g > 0.05 && !(Math.abs(pz) < 9 && px < -470 && px > -860)) return false; // só rua/rodovia/ponte
    for (const bx of W.query(px - 0.05, pz - 0.05, px + 0.05, pz + 0.05)) if (bx.minY > g0 + 1.2 && bx.minY < g0 + 8) return false; // coberto: dentro de algum lugar
  }
  if (needRoad) for (const a of [-1, 1]) { const px = x + f[0] * (len + 5) * a, pz = z + f[1] * (len + 5) * a, g = W.groundFn(px, pz); if (Math.abs(g - g0) > 0.4 || (g > 0.05 && !(Math.abs(pz) < 9 && px < -470 && px > -860))) return false; } // alinhado com a rua
  for (let k = -1; k <= 1; k++) { const px = x + f[0] * len * k * 0.85, pz = z + f[1] * len * k * 0.85;
    for (const bx of W.query(px - wid, pz - wid, px + wid, pz + wid)) { if (bx.maxY <= g0 + 0.3 || bx.minY >= g0 + 1.6) continue; const cx = Math.max(bx.minX, Math.min(px, bx.maxX)), cz = Math.max(bx.minZ, Math.min(pz, bx.maxZ)); if (Math.hypot(px - cx, pz - cz) < wid + 0.15) return false; } }
  for (const c of G.cars) if (!c.removed && Math.hypot(c.x - x, c.z - z) < len + 2.2) return false;
  if (Math.hypot(G.player.x - x, G.player.z - z) < 2.5) return false;
  return true;
}
function findVehicleSpot(px, pz, face, moto) {
  const len = moto ? 1.1 : 2.4, wid = moto ? 0.45 : 1.05;
  for (const needRoad of [true, false]) {
    for (let r = 4; r <= (needRoad ? 45 : 30); r += 1.5) {
      const n = Math.max(12, Math.round(r * 2.2));
      // começa pela frente do jogador e vai abrindo para os lados
      for (let i = 0; i < n; i++) { const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2); const a = face + k * (Math.PI * 2 / n);
        const x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r;
        // alinhado com a rua: tenta as 2 direções dos eixos, preferindo a mais parecida com a do jogador
        const hs = [0, Math.PI / 2, Math.PI, -Math.PI / 2].sort((h1, h2) => Math.abs(Math.atan2(Math.sin(h1 - face), Math.cos(h1 - face))) - Math.abs(Math.atan2(Math.sin(h2 - face), Math.cos(h2 - face))));
        for (const h of hs) if (footprintOk(x, z, h, len, wid, needRoad)) {
          // na rua: encosta na faixa da direita (sem ficar em cima da faixa amarela) quando couber
          if (needRoad) for (const sh of [3.2, -3.2]) { const x2 = x + Math.cos(h) * sh, z2 = z - Math.sin(h) * sh; if (footprintOk(x2, z2, h, len, wid, true)) return { x: x2, z: z2, h, road: true }; }
          return { x, z, h, road: needRoad };
        }
      }
    }
  }
  return null;
}
G.findVehicleSpot = findVehicleSpot;
G.spawnVehicle = (type) => {
  if (!CAR_TYPES[type]) return;
  const P = G.player; if (G.car) forceExitCar();
  const spot = findVehicleSpot(P.x, P.z, P.heading, MOTO_TYPES.includes(type));
  if (!spot) { toast('Não há espaço livre por perto para o veículo — vá para a rua', 3); return; }
  const c = new Vehicle(type, pick(CAR_COLORS), G.world); scene.add(c.group); G.world.dynamic.add(c); G.cars.push(c);
  c.place(spot.x, spot.z, spot.h);
  c.fuel = 1; c.parked = false; c.owner = G.state.char === 'ryan' ? 'Ryan' : 'Ethan';
  spawned.push(c); while (spawned.length > 6) { const o = spawned.shift(); if (o !== G.car) removeCar(o); }
  toast(`${c.T.name} está ${spot.road ? 'na rua' : 'estacionado'} a ${Math.round(Math.hypot(spot.x - P.x, spot.z - P.z))} m (marcado no mapa)`, 3); G.spawnMark = { x: spot.x, z: spot.z, t: 25 }; G.sound('ping');
};
G.cheat = (code) => {
  const k = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); const C = G.campaign();
  if (k === 'TODOSCARROS') return { msg: 'Escolha um carro:', list: CAR_LIST.map((t) => [t, CAR_TYPES[t].name]) };
  if (k === 'TODASMOTOS') return { msg: 'Escolha uma moto:', list: MOTO_TYPES.map((t) => [t, CAR_TYPES[t].name]) };
  if (k === 'SEMFOME') { C.needs.fome = 100; return { msg: 'Fome cheia (continua descendo normalmente).' }; }
  if (k === 'VIDACHEIA') { G.player.hp = 100; C.needs.dor = 0; return { msg: 'Vida cheia.' }; }
  if (k === 'SEMPOLICIA') { G.wanted.stars = 0; return { msg: 'Procurado zerado.' }; }
  if (k === 'CHUVA') { G.weather.start(1, 300); return { msg: 'Vai chover forte nos próximos minutos.' }; }
  if (k === 'SOL') { G.weather.stop(); return { msg: 'O tempo vai abrir.' }; }
  if (k === 'MOEDAINFINITA') { G.addMoney(20000); C.flags.moedaInfinita = true; SAVE.writeSlot('auto', snapshot()); return { msg: 'R$ 20.000 adicionados! A partir de agora cada missão concluída dá +R$ 50.' }; }
  return { msg: 'Código inválido.' };
};
// motoristas visíveis no trânsito: bonecos reaproveitados, só nos carros mais próximos da câmera
const driverPool = []; let driverT = 0;
function updateDriverModels(dt) {
  if ((driverT -= dt) <= 0) {
    driverT = 0.3;
    const cx = camera.position.x, cz = camera.position.z; const d2 = (c) => (c.x - cx) ** 2 + (c.z - cz) ** 2;
    const want = G.cars.filter((c) => c.driver === 'ai' && !c.removed && !c.storyKey && !c.jacked && !c.fallen && d2(c) < 55 * 55).sort((a, b) => d2(a) - d2(b)).slice(0, 10);
    for (const d of driverPool) if (d.car && !d.busy && (!want.includes(d.car) || d.car.driver !== 'ai')) { if (d.model.root.parent) d.model.root.parent.remove(d.model.root); d.car.driverModel = null; d.car = null; }
    for (const c of want) {
      if (c.driverModel) continue;
      const kind = c.T.police ? 'police' : 'civil';
      let d = driverPool.find((x) => !x.car && !x.busy && x.kind === kind);
      if (!d) { if (driverPool.length >= 12) continue; d = { kind, model: new Humanoid(kind === 'police' ? policeLook() : randomPedestrian()), car: null }; driverPool.push(d); }
      c.body.add(d.model.root); d.model.root.position.copy(c.seat); d.model.root.rotation.set(0, 0, 0); d.car = c; c.driverModel = d.model;
      d.model.update(0.5, c.T.moto ? { mode: 'moto', lean: 0.2 } : { mode: 'sit', cfg: c.seatCfg });
    }
  }
  for (const d of driverPool) if (d.car) { d.model.root.visible = !d.car.lod; if (!d.car.lod) d.model.update(dt, d.car.T.moto ? { mode: 'moto', steer: d.car.steer * 1.5, lean: d.car.T.style === 'esportiva' ? 0.55 : d.car.T.style === 'custom' ? -0.05 : 0.2 } : { mode: 'sit', steer: d.car.steer * 1.5, cfg: d.car.seatCfg }); }
}
G.driverPool = driverPool;
// comer/beber: o item aparece na mão do personagem por alguns segundos
let eatModel = null;
function eatAnim(kind) {
  const P = G.player; const hand = P.model.bones.handR;
  if (eatModel) hand.remove(eatModel);
  eatModel = handItem(kind); eatModel.position.set(0, -0.09, 0.05); eatModel.rotation.set(Math.PI / 2, 0, 0);
  hand.add(eatModel);
  for (const m of Object.values(G.weapons.models)) m.visible = false;
  P.eatT = kind === 'remedio' ? 1.6 : 3.2;
  G.sound('page');
}
function updateEat(dt) {
  const P = G.player; if (!(P.eatT > 0)) return;
  P.eatT -= dt;
  if (P.eatT <= 0 || P.mode !== 'foot') { P.eatT = 0; if (eatModel && eatModel.parent) eatModel.parent.remove(eatModel); eatModel = null; G.weapons.attach(); }
}
G.eatAnim = eatAnim;
// ELEVADOR: térreo, andares (montados na hora, na altura real do prédio) e terraço
G.elev = null; // { E, k, F }
const elevRoof = (E) => { const nx = Math.sin(E.ry), nz = Math.cos(E.ry); const half = nx ? E.w / 2 : E.d / 2; const r = Math.max(1.5, half - 4) + 2.4; return [E.cx + nx * r, E.cz + nz * r]; };
function nearElevator(p) {
  if (p.mode !== 'foot') return null;
  if (G.elev) { const E = G.elev.E; return Math.hypot(p.x - E.inside[0], p.z - E.inside[1]) < 2.2 && Math.abs(p.y - G.elev.F.y) < 1.6 ? E : null; }
  for (const E of G.city.elevators) {
    if (Math.abs(E.cx - p.x) > E.w / 2 + 4 || Math.abs(E.cz - p.z) > E.d / 2 + 4) continue;
    if (Math.hypot(E.x - p.x, E.z - p.z) < 1.9 && Math.abs(p.y - E.y0) < 1.5) return E;
    const [rx, rz] = elevRoof(E); if (Math.hypot(rx - p.x, rz - p.z) < 2.2 && Math.abs(p.y - (E.y0 + E.H)) < 1.6) return E;
  }
  return null;
}
function elevSolid(E, cutY) { for (const b of E.solid) { if (b._maxY === undefined) b._maxY = b.maxY; b.maxY = cutY == null ? b._maxY : Math.min(b._maxY, cutY); } }
function leaveFloor() { if (!G.elev) return; removeFloor(G.elev.F, G.world, scene); elevSolid(G.elev.E, null); G.elev = null; }
async function elevatorMenu(E) {
  const S = G.story; const cur = G.elev ? G.elev.k : G.player.y > E.y0 + 2 ? 'roof' : 0;
  const opts = floorOptions(E, cur); G.inputLocked = true;
  const i = await S.choose([...opts.map((o) => ({ text: o.text })), { text: 'Cancelar' }], E.name ? `Elevador — ${E.name}` : 'Elevador');
  if (i >= opts.length || opts[i].k === cur) { G.inputLocked = false; return; }
  const k = opts[i].k; await S.fadeOut(0.35); G.sound && G.sound('click');
  leaveFloor(); const P = G.player; const nx = Math.sin(E.ry), nz = Math.cos(E.ry);
  if (k === 0) P.place(E.x, E.z, E.ry);
  else if (k === 'roof') { const [rx, rz] = elevRoof(E); P.place(rx, rz, E.ry + Math.PI, E.y0 + E.H + 1.2); }
  else {
    const F = buildFloor(E, k, G.world, scene); G.elev = { E, k, F };
    elevSolid(E, F.y - 0.3); // o bloco do prédio passa a ir só até o piso deste andar (embaixo continua sólido para carros e pessoas)
    P.place(E.inside[0] - nx * 1.3, E.inside[1] - nz * 1.3, E.ry + Math.PI, F.y + 0.3);
  }
  await S.fadeIn(0.35); G.inputLocked = false;
  toast(k === 0 ? 'Térreo' : k === 'roof' ? 'Terraço — cuidado com a borda' : `${k}º andar`, 2);
}
// PRAINHA: banhistas nas cangas, gente passeando na areia e no quiosque (só quando o jogador está por perto)
const beachPeds = []; let beachT = 0;
const BEACH_LINES = ['Que calor, hein!', 'A água tá uma delícia.', 'Passa protetor, que esse sol não perdoa.', 'Já provou o pastel do quiosque?', 'Aqui é o melhor lugar da cidade para ver o pôr do sol.'];
function updateBeach(dt) {
  if (!G.beach) return; G.beach.update(dt); if ((beachT -= dt) > 0) return; beachT = 1.5;
  const P = G.player; const near = inBeach(P.x, P.z, 120); const BZ = BEACH;
  if (!near) { for (const n of beachPeds) { n.remove(); G.world.dynamic.delete(n); } if (beachPeds.length) G.npcs = G.npcs.filter((x) => !beachPeds.includes(x)); beachPeds.length = 0; return; }
  if (beachPeds.length) return;
  const B = G.beach; const night = G.state.hour < 6 || G.state.hour >= 19; const mk = (look, o) => { const n = new NPC(scene, G.world, look, { name: 'Banhista', role: 'ped', lines: [pick(BEACH_LINES)], ...o }); G.npcs.push(n); G.world.dynamic.add(n); beachPeds.push(n); return n; };
  const nC = night ? 2 : Math.min(B.cangas.length, TOUCH_DEVICE ? 5 : 9);
  for (const [x, z, ry] of B.cangas.slice().sort(() => Math.random() - 0.5).slice(0, nC)) { const n = mk(randomPedestrian('praia'), { behavior: 'sleep', x, z, heading: ry }); n.setLying(-Math.PI / 2, 0.12); }
  const loop = { cx: BZ.dry + 9, cz: (BZ.z0 + BZ.z1) / 2, half: 6, hx: 6, hz: (BZ.z1 - BZ.z0) / 2 - 12 };
  for (let i = 0; i < (night ? 2 : TOUCH_DEVICE ? 4 : 7); i++) mk(randomPedestrian(pick(['praia', 'praia', 'esporte'])), { behavior: 'loop', loop });
  for (const K of B.kiosks) if (Math.random() < 0.7) mk(randomPedestrian('praia'), { behavior: 'stand', x: K.x - 0.8, z: K.z + (Math.random() - 0.5) * 2, heading: Math.PI / 2 });
}
function beachKiosk(p) { if (!G.beach) return null; for (const K of G.beach.kiosks) if (Math.hypot(p.x - K.x, p.z - K.z) < 2.2) return K; return null; }
async function kioskMenu(K) {
  const C = G.campaign(); const items = [{ text: 'Água de coco — R$ 8', price: 8, sede: 35 }, { text: 'Pastel — R$ 12', price: 12, fome: 30 }, { text: 'Açaí — R$ 18', price: 18, fome: 25, sede: 15 }, { text: 'Picolé — R$ 6', price: 6, sede: 15 }];
  G.inputLocked = true; const i = await G.story.choose([...items.map((x) => ({ text: x.text })), { text: 'Sair' }], K.name); G.inputLocked = false;
  if (i >= items.length) return; const it = items[i];
  if (C.money < it.price) { toast('Dinheiro insuficiente'); return; }
  G.addMoney(-it.price); for (const k of ['fome', 'sede']) if (it[k]) C.needs[k] = Math.min(100, C.needs[k] + it[k]); toast(it.text.split(' — ')[0] + ' — delícia!', 2);
}
function updateElevator() { // saiu do andar de outro jeito (missão, morte, teleporte): desmonta
  if (!G.elev) return; const E = G.elev.E, P = G.player;
  if (G.mission || P.mode !== 'foot' || Math.abs(P.y - G.elev.F.y) > 4 || Math.abs(P.x - E.cx) > E.w / 2 + 3 || Math.abs(P.z - E.cz) > E.d / 2 + 3) leaveFloor();
}
G.elevators = () => G.city.elevators; G.elevatorMenu = elevatorMenu; G.nearElevator = () => nearElevator(G.player);
async function interactNPC(npc) {
  const S = G.story; const C = G.campaign();
  const items = npc.role === 'shop' ? shopMenu(npc) : [];
  npc.talking = true;
  if (items.length) {
    const opts = [...items, { text: 'Conversar' }, { text: 'Sair' }];
    G.inputLocked = true;
    const i = await S.choose(opts, npc.name);
    G.inputLocked = false;
    if (i < items.length && items[i].heist) { npc.talking = false; G.inputLocked = false; startHeist(npc); return; }
    if (i < items.length && items[i].resetOutfit) { C.outfit = {}; await S.fadeOut(0.4); G.player.setLook(lookFor(C)); await S.fadeIn(0.4); toast('Visual original de volta', 2.5); npc.talking = false; return; }
    if (i < items.length && items[i].wardrobe) { // escolhe a peça; o visual muda na hora e fica salvo
      const W = WARDROBE[items[i].wardrobe], cur = (C.outfit || {})[items[i].wardrobe];
      const opts2 = [...W.items.map(([nm, v, pr]) => ({ text: `${nm} — ${pr ? 'R$ ' + pr : 'grátis'}${cur && JSON.stringify(cur) === JSON.stringify(v) ? ' (usando)' : ''}` })), { text: 'Voltar' }];
      G.inputLocked = true; const k = await S.choose(opts2, W.title); G.inputLocked = false;
      if (k < W.items.length) { const [nm, v, pr] = W.items[k];
        if (C.money < pr) toast(`Dinheiro insuficiente: ${nm} custa R$ ${pr} (você tem R$ ${C.money})`, 3);
        else { G.addMoney(-pr); C.outfit = { ...(C.outfit || {}), [items[i].wardrobe]: v }; await S.fadeOut(0.4); G.player.setLook(lookFor(C)); await S.fadeIn(0.4); G.sound('cash'); toast(`${nm}${pr ? (/cabelo|barba/.test(items[i].wardrobe) ? ' — feito por R$ ' : ' — comprado por R$ ') + pr : ''}. Visual atualizado`, 3); G.saveNow(); } }
      npc.talking = false; return;
    }
    if (i < items.length) {
      const it = items[i];
      if (C.money < it.price) toast('Dinheiro insuficiente');
      else {
        G.addMoney(-it.price);
        for (const k of ['fome', 'sede', 'sono']) if (it[k]) C.needs[k] = Math.min(100, C.needs[k] + it[k]);
        if (it.weapon) { const s2 = G.weapons.inv[it.weapon]; s2.owned = true; s2.clip = WEAPONS[it.weapon].mag; s2.ammo += WEAPONS[it.weapon].mag; G.weapons.equip(it.weapon); SAVE.writeSlot('auto', snapshot()); }
        if (it.ammo) G.weapons.inv[it.ammo].ammo += WEAPONS[it.ammo].ammoPack;
        if (it.dor) C.needs.dor = Math.max(0, C.needs.dor + it.dor);
        if (it.eat) eatAnim(it.eat);
        toast('Comprado: ' + it.text.split(' — ')[0]);
      }
    } else if (i === items.length) { G.inputLocked = true; await S.say(npc, npc.nextLine() || '...'); G.inputLocked = false; S.hideDialog(); }
  } else {
    G.inputLocked = true; await S.say(npc, npc.nextLine() || '...'); G.inputLocked = false; S.hideDialog();
  }
  npc.talking = false;
}
async function sleep() {
  const S = G.story; const C = G.campaign();
  G.inputLocked = true; await S.fadeOut(0.8);
  G.setHour(G.state.hour + 8); if (G.state.hour < 8) G.state.day++;
  C.needs.sono = 100; C.needs.fome = Math.max(0, C.needs.fome - 12); C.needs.sede = Math.max(0, C.needs.sede - 18); C.needs.dor = 0; G.player.hp = 100;
  SAVE.writeSlot('auto', snapshot());
  await S.fadeIn(0.8); G.inputLocked = false; toast('Você dormiu 8 horas. Jogo salvo.');
}
async function service(kind) {
  const C = G.campaign();
  if (kind === 'hospital') {
    if (C.money < 150) { toast('Atendimento custa R$ 150'); return; }
    G.addMoney(-150); G.player.hp = 100; C.needs.dor = 0; toast('Você foi atendido no hospital.'); SAVE.writeSlot('auto', snapshot());
  } else if (kind === 'oficina') {
    const car = G.car; if (!car) return; const cost = Math.round((1 - car.health) * 400) + 20;
    if (C.money < cost) { toast('Conserto custa R$ ' + cost); return; }
    G.addMoney(-cost); car.health = 1; if (car.wreck === 1) { car.wreck = 0; wrecks.delete(car); } if (car.dented || car.glassCracked || car.headBroken || car.tailBroken) car.repairBody(); toast('Carro consertado (R$ ' + cost + ')'); SAVE.writeSlot('auto', snapshot());
  } else if (kind === 'posto') {
    const car = G.car; if (!car) return; const liters = (1 - car.fuel) * car.tank; const cost = Math.round(liters * 5.89);
    if (liters < 0.5) { toast('O tanque já está cheio'); return; }
    if (C.money < cost) { toast(`Abastecer custa R$ ${cost}`); return; }
    G.addMoney(-cost); car.fuel = 1; toast(`Abastecido: ${liters.toFixed(1)} L (R$ ${cost})`);
  }
}
const warned = {};
function updateNeeds(dt) {
  const C = G.campaign(); const n = C.needs; const gm = dt; // 1 s = 1 minuto do jogo
  n.fome = Math.max(0, n.fome - 0.035 * gm); n.sede = Math.max(0, n.sede - 0.055 * gm); n.sono = Math.max(0, n.sono - 0.026 * gm);
  n.dor = Math.max(0, n.dor - 0.5 * gm);
  const P = G.player;
  const starving = n.fome < 5 || n.sede < 5 || n.sono < 3;
  if (starving) P.hp = Math.max(0, P.hp - 0.25 * dt);
  else if (G.story.t - lastHurt > 6 && P.hp < 100 && n.fome > 25 && n.sede > 25) P.hp = Math.min(100, P.hp + (n.dor > 50 ? 0.2 : 0.6) * dt);
  for (const k of ['fome', 'sede', 'sono']) {
    if (n[k] < 25 && !warned[k]) { warned[k] = true; toast({ fome: 'Ethan está com fome — compre comida numa loja', sede: 'Com sede — compre água numa loja', sono: 'Com sono — durma na casa (porta)' }[k].replace('Ethan', C.char === 'ryan' ? 'Ryan' : 'Ethan'), 4); }
    if (n[k] > 40) warned[k] = false;
  }
  C.hp = P.hp;
}
function renderStats() {
  const C = G.campaign(); const n = C.needs;
  const bar = (label, v, col) => `<div class="stat"><span>${label}</span><i><b style="width:${Math.max(0, Math.min(100, v))}%;background:${col}"></b></i></div>`;
  $('stats').innerHTML = bar('VIDA', G.player.hp, '#d84a4a') + bar('FOME', n.fome, '#d8a04a') + bar('SEDE', n.sede, '#4a9ad8') + bar('SONO', n.sono, '#9a7ad8') + bar('DOR', n.dor, '#e06a8a');
  $('money').textContent = 'R$ ' + C.money.toLocaleString('pt-BR');
  $('stars').textContent = W.stars ? '★'.repeat(W.stars) + '☆'.repeat(6 - W.stars) : '';
  $('stars').classList.toggle('flash', W.stars > 0 && W.unseen > 2);
}

// ---------------- MINIMAPA ----------------
let mmBase; const MM = 1400, MW = 1500, MMW = 1300 + 1500; // cobre x de -1950 até 850 e z de -700 até 700
function buildMinimap() {
  mmBase = document.createElement('canvas'); mmBase.width = MMW; mmBase.height = MM;
  const g = mmBase.getContext('2d'); const o = MM / 2; g.translate(MW, 0); g.fillStyle = '#2d4224'; g.fillRect(-MW, 0, MMW, MM);
  g.fillStyle = '#2d4224'; g.fillRect(0, 0, MMW, MM);
  const colors = { res: '#5d7a4a', park: '#3f7a3a', down: '#8a8580', mixed: '#9a9286', shops: '#a8927a', shops2: '#a8927a', police: '#5a6a9a', gas: '#a87a6a', parking: '#6a6a6a', apart: '#8a8070', hospital: '#c8c8c8', mall: '#c9b48c', church: '#b8a890', school: '#8aa0c0',
    bwres: '#4f6a42', bwshops: '#98806a', square: '#a8a090', cemetery: '#4a5a44', bwpolice: '#5a6a9a', motel: '#8a6a5a', bwmixed: '#8a8278', bwgas: '#7a8a6a', factory: '#6a4a3a', bwforest: '#2f5a2a' };
  g.fillStyle = '#3a3a3c'; g.fillRect(o - HALF, o - HALF, HALF * 2, HALF * 2);
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) {
    g.fillStyle = '#b9b3a6'; g.fillRect(o + blockC(j) - BLOCK / 2, o + blockC(k) - BLOCK / 2, BLOCK, BLOCK);
    g.fillStyle = colors[LAYOUT[k][j]] || '#888'; g.fillRect(o + blockC(j) - BLOCK / 2 + 4, o + blockC(k) - BLOCK / 2 + 4, BLOCK - 8, BLOCK - 8);
  }
  // Blackwood
  g.fillStyle = '#3a3a3c'; g.fillRect(o + BW.x - BW.half, o + BW.z - BW.half, BW.half * 2, BW.half * 2);
  for (let k = 0; k < BW.n; k++) for (let j = 0; j < BW.n; j++) {
    g.fillStyle = '#a8a296'; g.fillRect(o + bwBlock(j) - BLOCK / 2, o + bwBlockZ(k) - BLOCK / 2, BLOCK, BLOCK);
    g.fillStyle = colors[BW_LAYOUT[k][j]] || '#888'; g.fillRect(o + bwBlock(j) - BLOCK / 2 + 4, o + bwBlockZ(k) - BLOCK / 2 + 4, BLOCK - 8, BLOCK - 8);
  }
  g.fillStyle = '#2a5a7a'; g.fillRect(o + RIVER.x0, 0, RIVER.x1 - RIVER.x0, MM);
  g.strokeStyle = '#3a3a3c'; g.lineWidth = 8;
  for (const [x0, z0, x1, z1] of [[0, 234, 0, 302], [-234, 76, -306, 76], [234, 0, 484, 0], [330, -75, 330, 75], [300, -20, 410, -20], [300, 22, 410, 22], [-76, -234, -76, -314], [152, -234, 152, -320], [-152, -234, -152, -296]]) { g.beginPath(); g.moveTo(o + x0, o + z0); g.lineTo(o + x1, o + z1); g.stroke(); }
  g.strokeStyle = '#7a6448'; g.lineWidth = 5; g.beginPath(); g.moveTo(o + 16, o + 352); g.lineTo(o + 168, o + 352); g.stroke();
  for (const k of ['favela', 'prison', 'industrial', 'abandoned', 'mansion', 'fernando']) {
    const p = PLACES[k]; g.fillStyle = { favela: '#9a7a5a', prison: '#6a6a6a', industrial: '#7a7a88', abandoned: '#5a5040', mansion: '#c8b88a', fernando: '#6a8a6a' }[k];
    g.fillRect(o + p.x - p.w / 2, o + p.z - p.d / 2, p.w, p.d);
  }
  g.fillStyle = '#4a7a3a'; g.beginPath(); g.arc(o + PLACES.hill.x, o + PLACES.hill.z, PLACES.hill.r * 0.8, 0, 7); g.fill();
  g.strokeStyle = '#b8a040'; g.setLineDash([6, 6]); g.lineWidth = 0.8;
  for (let i = 0; i <= N; i++) {
    g.beginPath(); g.moveTo(o + roadC(i), o - HALF); g.lineTo(o + roadC(i), o + HALF); g.stroke();
    g.beginPath(); g.moveTo(o - HALF, o + roadC(i)); g.lineTo(o + HALF, o + roadC(i)); g.stroke();
  }
  for (let i = 0; i <= BW.n; i++) {
    g.beginPath(); g.moveTo(o + bwRoad(i), o + BW.z - BW.half); g.lineTo(o + bwRoad(i), o + BW.z + BW.half); g.stroke();
    g.beginPath(); g.moveTo(o + BW.x - BW.half, o + bwRoadZ(i)); g.lineTo(o + BW.x + BW.half, o + bwRoadZ(i)); g.stroke();
  }
  g.setLineDash([]); g.fillStyle = '#ffffff'; g.font = 'bold 22px Arial'; g.textAlign = 'center';
  g.fillText('LOS VALLES', o, o - HALF - 12); g.fillText('BLACKWOOD', o + BW.x, o + BW.z - BW.half - 12);
  // Westhaven, baía, rodovia e ponte
  g.fillStyle = '#2a5a7a'; g.fillRect(o + BAY.x0, 0, BAY.x1 - BAY.x0, MM);
  g.fillStyle = '#3a3a3c'; g.fillRect(o + WH.x - WH.half, o + WH.z - WH.half, WH.half * 2, WH.half * 2);
  const whCol = { ...colors, wsky: '#7a7f88', wshops: '#a8927a', wind: '#6a5a4a', wpraca: '#3f7a3a', ST: '#d8d0b0' };
  for (let k = 0; k < WH.n; k++) for (let j = 0; j < WH.n; j++) { g.fillStyle = '#a8a296'; g.fillRect(o + whBlock(j) - BLOCK / 2, o + whBlockZ(k) - BLOCK / 2, BLOCK, BLOCK); g.fillStyle = whCol[WH_LAYOUT[k][j]] || '#888'; g.fillRect(o + whBlock(j) - BLOCK / 2 + 4, o + whBlockZ(k) - BLOCK / 2 + 4, BLOCK - 8, BLOCK - 8); }
  g.fillStyle = '#d8d0b0'; g.fillRect(o + whRoad(6) + 6, o + whRoadZ(1) + 6, whRoad(8) - whRoad(6) - 12, whRoadZ(3) - whRoadZ(1) - 12);
  g.fillStyle = '#2f5a2a'; g.fillRect(o - 1900, o - 680, 1900 - 1460, 1360);
  g.fillStyle = '#7a6448'; g.beginPath(); g.arc(o + PINES.x, o + PINES.z, PINES.r, 0, Math.PI * 2); g.fill(); g.fillRect(o + PINES.x, o + PINES.z - 3, -1460 - PINES.x, 6);
  g.strokeStyle = '#3a3a3c'; g.lineWidth = 18; g.beginPath(); g.moveTo(o - 234, o); g.lineTo(o - 840, o); g.stroke();
  g.strokeStyle = '#b8432a'; g.lineWidth = 4; for (const tx of [-600, -740]) { g.beginPath(); g.moveTo(o + tx, o - 14); g.lineTo(o + tx, o + 14); g.stroke(); }
  g.fillStyle = '#ffffff'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('WESTHAVEN', o + WH.x, o + WH.z - WH.half - 12); g.font = 'bold 14px Arial'; g.fillText('ponte', o - 670, o - 18);
  G.mmOrigin = o;
}
function mapMarks(g, p, zoom, rel = true) {
  const mark = (x, z, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(rel ? x - p.x : x, rel ? z - p.z : z, r / zoom, 0, Math.PI * 2); g.fill(); };
  for (const d of G.drivers) mark(d.car.x, d.car.z, '#d0d0d0', 2);
  for (const u of G.police) mark(u.car.x, u.car.z, Math.floor(G.story.t * 4) % 2 ? '#ff3030' : '#3060ff', 4);
  if (!G.car) mark(G.ethanCar.x, G.ethanCar.z, '#3a8aff', 4);
  for (const mk of startMarkers) if (mk.visible) mark(mk.position.x, mk.position.z, mk.side ? '#3ad87a' : '#3a9aff', 6);
  const obj = G.story.objTarget && G.story.resolve(G.story.objTarget);
  if (obj) mark(obj[0], obj[1], '#ffd23a', 6);
  if (G.spawnMark && G.spawnMark.t > 0) mark(G.spawnMark.x, G.spawnMark.z, Math.floor(G.story.t * 3) % 2 ? '#ffffff' : '#ffb020', 5);
}
// orientação do minimapa: mundo X → direita, Z → baixo; a câmera olha para (-sin yaw, -cos yaw)
function mapRotation() { return G.cam.yaw; }
// a seta é desenhada apontando para cima; gira para a direção real (personagem ou carro) em relação ao mapa
function arrowRotation(h) { return Math.PI - (h - G.cam.yaw); }
function northPos(r) { const y = G.cam.yaw; return [Math.sin(y) * r, -Math.cos(y) * r]; } // norte = -Z
G.mapMath = { mapRotation, arrowRotation, northPos };
function drawMinimap() {
  const c = $('minimap'); const g = c.getContext('2d'); const W2 = c.width, H = c.height;
  const p = G.car || G.player; const o = G.mmOrigin;
  const zoom = G.car ? 0.75 : 1.2;
  g.save(); g.clearRect(0, 0, W2, H);
  g.beginPath(); g.arc(W2 / 2, H / 2, W2 / 2 - 2, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#1a2414'; g.fillRect(0, 0, W2, H);
  g.translate(W2 / 2, H / 2); g.scale(zoom, zoom);
  // gira o mapa para que a direção da câmera fique para cima
  g.rotate(mapRotation());
  g.drawImage(mmBase, -(o + MW + p.x), -(o + p.z));
  mapMarks(g, p, zoom);
  g.restore();
  g.save(); g.translate(W2 / 2, H / 2);
  const h = (G.car ? G.car.heading : G.player.heading);
  g.rotate(arrowRotation(h));
  g.fillStyle = '#ff5a3a'; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(W2 / 2, H / 2, W2 / 2 - 2, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 12px Arial'; g.textAlign = 'center';
  const [nx, ny] = northPos(W2 / 2 - 12);
  g.fillText('N', W2 / 2 + nx, H / 2 + ny + 4);
}
G.drawPhoneMap = (cv) => {
  const g = cv.getContext('2d'); const s = cv.width / MMW; cv.height = Math.round(MM * s); g.save(); g.scale(s, s); g.drawImage(mmBase, 0, 0);
  g.translate(G.mmOrigin + MW, G.mmOrigin); mapMarks(g, { x: 0, z: 0 }, s, false);
  const p = G.car || G.player; const h = G.car ? G.car.heading : G.player.heading;
  g.translate(p.x, p.z); g.rotate(-h + Math.PI); g.fillStyle = '#ff5a3a'; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 12); g.lineTo(0, 5); g.lineTo(-10, 12); g.closePath(); g.fill(); g.restore();
};

// ---------------- FOTOS DA HISTÓRIA (renderizadas no estúdio) ----------------
function studioShot(looks, w = 420, h = 300) {
  const S0 = PLACES.studio; const temp = looks.map((L, i) => {
    const hm = new Humanoid(L); hm.root.position.set(S0.x - (looks.length - 1) * 0.45 + i * 0.9, S0.y, S0.z); hm.root.rotation.y = (i - (looks.length - 1) / 2) * -0.25;
    hm.update(0.5, { speed: 0, grounded: true, mode: 'foot' }); scene.add(hm.root); return hm;
  });
  const cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 60); cam.position.set(S0.x, S0.y + 1.55, S0.z + 4.6); cam.lookAt(S0.x, S0.y + 1.3, S0.z);
  const hemi = G.sky.hemi, hi = hemi.intensity, hc = hemi.color.getHex(), fogD = scene.fog.density;
  hemi.intensity = 2.6; hemi.color.setHex(0xffffff); scene.fog.density = 0;
  const c = G.story.capture(cam, w, h);
  hemi.intensity = hi; hemi.color.setHex(hc); scene.fog.density = fogD;
  temp.forEach((hm) => scene.remove(hm.root));
  return c;
}
G.storyPhoto = (key) => {
  if (key === 'irmaoPolicial') {
    const ph = studioShot([CHARACTERS.brother.look, policeLook()]);
    const c = document.createElement('canvas'); c.width = 460; c.height = 380; const g = c.getContext('2d');
    g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, 460, 380);
    g.filter = 'sepia(0.35) contrast(1.05)'; g.drawImage(ph, 20, 20); g.filter = 'none';
    g.fillStyle = '#ff8a2a'; g.font = 'bold 22px "Courier New", monospace'; g.textAlign = 'right'; g.fillText('12/08/2027', 424, 306);
    g.fillStyle = '#3a3428'; g.font = 'italic 16px Georgia, serif'; g.textAlign = 'left'; g.fillText('Foto encontrada dentro do livro', 24, 352);
    return c.toDataURL('image/jpeg', 0.85);
  }
  return '';
};
G.storyPhotoTexture = (key) => {
  const ph = studioShot([G.state.char === 'ethan' ? CHARACTERS.ethan.look : CHARACTERS.ethan.look], 300, 220);
  const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d');
  g.fillStyle = '#f0ece2'; g.fillRect(0, 0, 320, 240); g.drawImage(ph, 10, 10);
  g.save(); g.translate(160, 140); g.rotate(-0.18); g.fillStyle = '#d01818'; g.font = 'bold 44px "Comic Sans MS", "Segoe Print", cursive'; g.textAlign = 'center'; g.fillText('CULPADO??', 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ---------------- LAÇO PRINCIPAL ----------------
const clock = new THREE.Clock();
let shadowFrame = 0;
let fpsAcc = 0, fpsN = 0, fpsShown = 0, lastAutosave = performance.now(), hourAcc = 0, pulsoCd = 0, vibeT = 120;
const tmpV = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 1 / 20);
  G.perf.tick();
  if (!G.manual) { step(wheel.open ? dt * 0.25 : dt); adaptResolution(dt); }
  // sombras recalculadas em quadros alternados na qualidade Média (o sol quase não se move)
  if (Q.shadows && Q.shadowEvery > 1) { renderer.shadowMap.autoUpdate = false; if (++shadowFrame % Q.shadowEvery === 0) renderer.shadowMap.needsUpdate = true; }
  if (!G.noRender) renderFrame();
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fpsShown = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
  pressed.clear();
}
let interiorT = 0, treeT = 0;
function step(dt) {
  const p = G.player; const S = G.story;
  G.lights.update(dt); updateSirens(dt); updateElevator(); updateBeach(dt);
  const active = started && !paused;
  const locked2 = G.inputLocked || G.phone.open || G.docOpen;
  // diálogos / escolhas / documentos
  if (active && hit('KeyE', 'Space', 'Enter')) S.advance = true;
  const choosing = $('dialog-choices').children.length > 0;
  for (let i = 1; i <= 9; i++) if (hit('Digit' + i, 'Numpad' + i)) { if (choosing) S.choice = i - 1; else if (wheel.open && i <= WEAPON_ORDER.length) { wheel.sel = i - 1; closeWheel(true); } else if (active && !locked2 && !S.cut && i <= WEAPON_ORDER.length) G.weapons.equip(WEAPON_ORDER[i - 1]); }
  if (hit('Tab')) { if (wheel.open) closeWheel(true); else if (active && !locked2) openWheel(); }
  if (wheel.open && (hit('Escape') || p.mode !== 'foot' || S.cut)) closeWheel(false);
  if (active && !locked2 && hit('KeyZ')) switchCharacter();
  if (active && S.cut && hit('KeyX', 'Backspace') && !choosing) { S.skipCut = true; }
  if (hit('F3')) { G.perf.toggle(); settings.showFps = G.perf.visible; saveSettings(); }
  if (hit('F4')) { if (G.perf.session) { const r = G.perf.stopSession(); toast(`Medição: mín ${r.min.toFixed(0)} · méd ${r.avg.toFixed(0)} · máx ${r.max.toFixed(0)} FPS`, 4); } else { G.perf.startSession(); G.perf.toggle(true); toast('Medição de FPS iniciada (F4 para parar)', 2); } }
  if (active && !locked2 && hit('KeyR')) G.weapons.reload();
  if (active && !locked2 && hit('KeyV')) aimToggle = !aimToggle;
  if (G.docOpen && hit('KeyE', 'Enter', 'Escape')) { G._docClose && G._docClose(); pressed.delete('KeyE'); }
  // relógio do jogo (1 s = 1 min)
  if (active && !S.cut) { G.state.hour += dt / 60; if (G.state.hour >= 24) { G.state.hour -= 24; G.state.day++; } hourAcc += dt; if (hourAcc > 0.5) { hourAcc = 0; G.sky.setHour(G.state.hour); } }
  if (active && !locked2 && hit('KeyN') && !G.mission) { G.setHour(G.state.hour + 3); toast('Horário: ' + String(Math.floor(G.state.hour)).padStart(2, '0') + 'h'); }
  if (active && hit('KeyH')) $('help').style.display = $('help').style.display === 'none' ? 'block' : 'none';
  if (active && hit('KeyT') && !S.cut && !G.inputLocked) { G.phone.toggle(); if (G.phone.open) G.unlockPointer(); else G.relockPointer(); }
  if (active && G.phone.open && hit('Escape')) { G.phone.toggle(false); }
  if (active && !locked2 && hit('KeyC')) p.crouchToggle = !p.crouchToggle;
  // F: perto de um carro entra/rouba (como o E); longe de carros dá soco. Botão esquerdo do mouse desarmado também dá soco
  { const nearCarF = p.mode === 'foot' && !G.carsLocked && nearestCar();
    G._fCar = false; if (active && !locked2 && hit('KeyF')) { if (nearCarF && !S.cut) G._fCar = true; else playerPunch(); }
    if (active && !locked2 && !S.cut && p.mode === 'foot' && mouseFire && !mousePunchHeld && G.weapons && G.weapons.current === 'mao') { mousePunchHeld = true; playerPunch(); }
    if (!mouseFire) mousePunchHeld = false; }
  punchCd -= dt; pulsoCd -= dt;
  updateEat(dt);
  updateDriverModels(dt); updateDoors(dt); updateJack(dt); updateHeist(dt); updateDealers(dt); updateEvents(dt); updateBoarding(dt); updateFlight(dt); updateEmergency(dt); updateStoreKeepers(dt); updateMallShoppers(); updateWrecks(dt); updatePets(dt); updateWesthaven(dt); updateBlackwoodTraffic(dt); updateStadium(dt); updateRealPeople(dt); if (G.praca) G.praca.update(dt, G); if (G.voice) G.voice.update(dt); if (G.weather && started) G.weather.update(dt); if (G.spawnMark) { G.spawnMark.t -= dt; if (G.spawnMark.t <= 0 || (G.car && Math.hypot(G.car.x - G.spawnMark.x, G.car.z - G.spawnMark.z) < 4)) G.spawnMark = null; }
  // interiores das casas: só desenha os que estão perto (o jogador ou a câmera)
  if ((interiorT -= dt) <= 0) { interiorT = 0.25; const cx = G.camera.position.x, cz = G.camera.position.z; for (const it of G.city.interiors) { const dx = it.x - p.x, dz = it.z - p.z, ex = it.x - cx, ez = it.z - cz; const R = (it.r || 40) * LODM; it.group.visible = dx * dx + dz * dz < R * R || ex * ex + ez * ez < R * R * 0.56; } }
  if (active && !locked2 && hit('KeyQ') && G.campaign().tools.pulso) {
    if (pulsoCd > 0) toast('Pulso recarregando: ' + Math.ceil(pulsoCd) + 's', 1);
    else { pulsoCd = 16; let n = 0; for (const c of S.cameras) if (Math.hypot(c.x - p.x, c.z - p.z) < 26) { c.disabled = 8; n++; } toast(n ? `Pulso Eletrônico: ${n} câmera(s) desligada(s) por 8s` : 'Nenhuma câmera por perto', 2); G.sound('ping'); }
  }
  // interação
  let prompt = '';
  const startM = started ? updateStartMarkers() : null;
  if (p.mode === 'foot') {
    let npc = null, nd = 2.2;
    for (const n of G.npcs) { if (!n.interactable || !n.alive || n.inCar || n.team === 'enemy') continue; let d = Math.hypot(n.x - p.x, n.z - p.z);
      // atendente atrás do balcão: alcance maior (o balcão deixa o jogador a ~2 m), só pela frente dele
      if (n.role === 'shop' && d < 3.4 && ((p.x - n.x) * Math.sin(n.heading) + (p.z - n.z) * Math.cos(n.heading)) > 0.8 && Math.abs(p.y - n.y) < 1) d = Math.min(d, 2.0);
      if (d < nd) { nd = d; npc = n; } }
    const car = G.carsLocked ? null : nearestCar();
    const H = G.city.ethanHouse; const lm = G.city.landmarks;
    const nearHosp = lm.find((l) => l.kind === 'hospital' && Math.hypot(l.x - p.x, l.z - p.z) < 5);
    const nearDoor = !G.mission && (Math.hypot(H.door[0] - p.x, H.door[1] - p.z) < 1.8 || (H.bed && Math.hypot(H.bed[0] - p.x, H.bed[1] - p.z) < 2.0));
    const free = active && !locked2 && !S.cut; let stadiumMsg = null, pracaMsg = null, elevE = null, kioskK = null;
    // F com carro perto: entra/rouba mesmo que haja outra coisa para interagir (missão, pessoa, loja)
    if (G._fCar && car && free && !G.jack && !G.storyPrompt) { G._fCar = false; const jk = car.driver === 'ai' && !car.T.police && !car.storyKey && !G.mission && (G.drivers.some((d) => d.car === car) || G.aiDrivers.some((d) => d.car === car)) && Math.abs(car.speed) < 12; if (jk) stealCar(car); else if (car.driver !== 'ai') enterCar(car); }
    if (G.jack) prompt = '';
    else if (G.storyPrompt) prompt = G.storyPrompt;
    else if (startM) { prompt = `[E] Iniciar missão: ${startM.title}`; if (free && G.consumeInteract()) runMission(startM, 0, false); }
    else if (nearDoor) { prompt = '[E] Dormir (8 horas e salvar)'; if (free && G.consumeInteract()) sleep(); }
    else if (nearHosp && !G.mission) { prompt = '[E] Atendimento médico (R$ 150)'; if (free && G.consumeInteract()) service('hospital'); }
    else if (!car && G.praca && (pracaMsg = G.praca.prompt(free, G))) { prompt = pracaMsg; }
    else if (!car && (kioskK = beachKiosk(p)) && p.mode === 'foot') { prompt = `[E] ${kioskK.name} — água de coco, pastel, açaí`; if (free && G.consumeInteract()) kioskMenu(kioskK); }
    else if (npc && (!car || nd < 1.8) && !G.mission) { prompt = `[E] Falar com ${npc.name}`; if (free && G.consumeInteract()) interactNPC(npc); }
    else if (!car && G.stadium && (stadiumMsg = stadiumPrompt(free))) { prompt = stadiumMsg; }
    else if (nearestPet() && !car) { const a = nearestPet(); prompt = `[E] Fazer carinho no ${a.label} (${a.name})`; if (free && G.consumeInteract()) petAnimal(a); }
    else if (!G.mission && G.plane && !G.plane.crashed && G.plane.onGround && planeBoardSpot()) { const st = planeBoardSpot(); prompt = st.stairs ? '[E] Subir a escada e embarcar no avião' : '[E] Entrar no avião'; if (free && G.consumeInteract()) boardPlane(st); }
    else if (!car && !G.mission && (elevE = nearElevator(p))) { prompt = G.elev ? `[E] Elevador — você está no ${G.elev.k}º andar` : p.y > elevE.y0 + 2 ? '[E] Elevador — descer do terraço' : `[E] Chamar o elevador (${floorCount(elevE)} andares)`; if (free && G.consumeInteract()) elevatorMenu(elevE); }
    else if (car) {
      const jackable = car.driver === 'ai' && !car.T.police && !car.storyKey && !G.mission && (G.drivers.some((d) => d.car === car) || G.aiDrivers.some((d) => d.car === car)) && Math.abs(car.speed) < 12;
      const word = car.T.moto ? 'na moto' : 'no carro';
      prompt = jackable ? `[F] Roubar ${car.T.moto ? 'a moto' : 'o carro'}` : car.driver === 'ai' ? 'Ocupado' : `[F] Entrar ${word}${car === G.ethanCar ? ' (seu carro)' : ''}`;
      if (free && (G._fCar || G.consumeInteract())) { G._fCar = false; if (jackable) stealCar(car); else enterCar(car); }
    }
    const input = active && !locked2 ? {
      x: (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0),
      z: (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0),
      run: down('ShiftLeft', 'ShiftRight'), jump: hit('Space') && !S.cut, crouch: p.crouchToggle,
    } : { x: 0, z: 0, run: false, jump: false, crouch: p.crouchToggle };
    if (G.testInput) Object.assign(input, G.testInput);
    if (G.touch) G.touch.applyFoot(input);
    // caminhada roteirizada (cutscenes): o personagem anda de verdade até o ponto
    let moveYaw = G.cam.yaw;
    if (G.scriptWalk) { const w = G.scriptWalk; const dx = w.to[0] - p.x, dz = w.to[1] - p.z, d = Math.hypot(dx, dz); w.t = (w.t || 0) + dt;
      if (d < 0.35 || w.t > 15) { G.scriptWalk = null; input.x = 0; input.z = 0; } else { input.x = 0; input.z = 1; input.run = !!w.run; moveYaw = Math.atan2(dx, dz) - Math.PI; } }
    if (G.scope) { input.x = 0; input.z = 0; }
    G.weapons.update(dt, active && !locked2 && !S.cut ? { aim: mouseAim || aimToggle || !!G.testAim || !!(G.touch && G.touch.on && G.touch.aim), fire: mouseFire || !!G.testFire || !!(G.touch && G.touch.on && G.touch.fire) } : { aim: false, fire: false });
    if (p.mode === 'foot') p.update(dt, input, moveYaw);
  }
  if (p.mode === 'car') {
    const car = G.car;
    const lm = G.city.landmarks;
    const nearGas = lm.find((l) => l.kind === 'gas' && Math.hypot(l.x - car.x, l.z - car.z) < 14);
    const nearShop = lm.find((l) => l.kind === 'oficina' && Math.hypot(l.x - car.x, l.z - car.z) < 12);
    prompt = Math.abs(car.speed) > 4 ? '' : (car.T.moto ? '[E] Descer da moto' : '[E] Sair do carro');
    if (Math.abs(car.speed) < 1 && !G.mission && nearGas) prompt += '   [G] Abastecer';
    if (Math.abs(car.speed) < 1 && !G.mission && nearShop) prompt += '   [G] Entrar na Los Valles Custom';
    if (G.custom.open) prompt = '';
    let input = active && !locked2 ? {
      throttle: down('KeyW', 'ArrowUp') ? 1 : 0, brake: down('KeyS', 'ArrowDown') ? 1 : 0,
      steer: (down('KeyA', 'ArrowLeft') ? 1 : 0) - (down('KeyD', 'ArrowRight') ? 1 : 0), handbrake: down('Space') ? 1 : 0,
    } : { throttle: 0, brake: 0, steer: 0, handbrake: S.cut ? 0 : 1 };
    if (G.testCarInput) input = { ...input, ...G.testCarInput };
    if (G.touch && active && !locked2) G.touch.applyCar(input);
    if (G.custom.open) input = { throttle: 0, brake: 0, steer: 0, handbrake: 1 };
    if (G.forceCarInput) input = { brake: 0, handbrake: 0, ...G.forceCarInput };
    const sp0 = Math.abs(car.speed);
    car.update(dt, input, G.cars);
    // impacto: dano ao carro, dor e crimes
    const ejected = car.T.moto && car.lastHit > 6 && !G.mission; if (ejected) ejectFromMoto(car); // moto: batida forte arremessa o piloto
    if (!ejected && car.lastHit > 3) {
      damageCar(car, car.lastHit * 0.012);
      if (car.lastHit > 8) { const C = G.campaign(); C.needs.dor = Math.min(100, C.needs.dor + car.lastHit * 1.5); p.hp = Math.max(1, p.hp - (car.lastHit - 8) * 1.5); G.shake(0.25); }
      if (sp0 > 6 && G.police.some((u) => Math.hypot(u.car.x - car.x, u.car.z - car.z) < 6)) witnessCrime(1, 'viatura');
    }
    if (!ejected) { p.x = car.x; p.z = car.z; p.y = car.y; }
    p.model.update(dt, car.T.moto ? { mode: 'moto', steer: car.steer * 1.5, lean: car.T.style === 'esportiva' ? 0.55 : car.T.style === 'custom' ? -0.05 : 0.2 } : { mode: 'sit', steer: car.steer * 1.5, cfg: car.seatCfg });
    const rev = revT > 0 ? Math.sin(Math.min(1, revT) * Math.PI) : 0; revT -= dt;
    G.audio.update(true, rev ? Math.max(Math.abs(car.speed), rev * 22) : car.speed, Math.max(input.throttle, rev), car.soundProfile);
    turboFx(dt, car, input.throttle);
    if (active && !locked2 && !S.cut && G.consumeInteract()) exitCar();
    else if (active && !locked2 && hit('KeyG')) { if (nearGas) service('posto'); else if (nearShop && !G.mission) G.custom.enter(car); }
  } else G.audio.update(false, 0, 0);
  // trânsito, missões e polícia
  // carros que importam para a IA: em movimento, com motorista ou fora da vaga (os estacionados no meio-fio ficam de fora)
  const trafficCars = G.cars.filter((c) => !c.parked || c.awake || c.driver || Math.abs(c.speed) > 0.1);
  const ctx = { lights: G.lights, cars: G.cars, trafficCars, player: p, npcs: G.npcs };
  for (const d of G.drivers) d.update(dt, ctx);
  for (const d of G.aiDrivers) d.update(dt, ctx);
  if (active) updatePolice(dt);
  for (const c of G.cars) if (c.driver === null && c.awake) c.awake = c.updatePassive(dt);
  // NPCs
  const cctx = combatCtx(); cctx.raining = !!(G.weather && G.weather.level > 0.3); cctx.npcs = cctx.npcs || G.npcs;
  const nearCars = G.cars.filter((c) => Math.abs(c.speed) > 0.5 && Math.abs(c.x - p.x) < 120 && Math.abs(c.z - p.z) < 120);
  for (const n of G.npcs) {
    const d = Math.hypot(n.x - p.x, n.z - p.z);
    const story = n.role === 'story' || n.team !== 'neutral';
    if (!n.inCar) n.model.root.visible = d < 95 || story;
    if (d < 110 || story) {
      n.update(dt, cctx);
      for (const c of nearCars) if (n.reactToCar(c, dt) && c === G.car) { witnessCrime(1, 'atropelamento', n); }
    }
  }
  for (const c of G.cars) {
    const d = Math.abs(c.x - p.x) + Math.abs(c.z - p.z);
    c.group.visible = d < (c.driver ? Q.far * 0.7 : Q.far * 0.42);
    // carros parados usam o modelo simplificado a partir de 18 m; em movimento, a partir de 45 m
    const still = !c.driver && Math.abs(c.speed) < 0.1 && !c.awake && !(c.doorT > 0);
    c.cheap = c.driver === 'ai' && !c.storyKey && !c.sirenL && d > 110 && !G.police.some((u) => u.car === c);
    c.setLOD(c.driver !== 'player' && !c.sirenL && !c.storyKey && !c.jacked && (still ? d > 18 * LODM : d > 45 * LODM));
  }
  // morte
  // atropelado: o jogador vira ragdoll e levanta depois de alguns segundos
  if (started && p.mode === 'foot' && !p.ragdoll && !S.cut) for (const c of G.cars) {
    if (c === G.car || Math.abs(c.speed) < 7 || Math.abs(c.x - p.x) > 6 || Math.abs(c.z - p.z) > 6) continue;
    const r = c.pushCircleOut(p.x, p.z, 0.4, p.y, p.y + 1.7); if (!r) continue;
    const sp = Math.abs(c.speed); damagePlayer(Math.min(60, sp * 1.6), c);
    p.startRagdoll({ x: c.velX * 0.8 + r.nx * 2, y: 2.5 + sp * 0.1, z: c.velZ * 0.8 + r.nz * 2 }, { x: p.x, y: p.y + 0.6, z: p.z }, 2.6); G.sound('crash'); break;
  }
  if (started && p.hp <= 0 && p.mode === 'foot' && !p.ragdoll) { // corpo cai de verdade
    const f = G.lastHitFrom || [p.x - Math.sin(p.heading), p.z - Math.cos(p.heading)]; const dx = p.x - f[0], dz = p.z - f[1], d = Math.hypot(dx, dz) || 1;
    p.startRagdoll({ x: dx / d * 2.4, y: 0.6, z: dz / d * 2.4 }, null, 1.0);
  }
  if (started && p.hp <= 0 && !G.dead) {
    if (G.mission) { if (!S.failChecks) S.fail('Você morreu'); }
    else { G.dead = true; onDeath(); }
  }
  if (started && !paused) { updateNeeds(dt); S.update(dt); }
  G.custom.update(dt);
  // câmera
  if (G.scope) {
    const fwd = tmpV.set(-Math.sin(G.cam.yaw) * Math.cos(G.cam.pitch), -Math.sin(G.cam.pitch), -Math.cos(G.cam.yaw) * Math.cos(G.cam.pitch));
    camera.position.set(p.x, p.y + 1.65, p.z); camera.lookAt(p.x + fwd.x, p.y + 1.65 + fwd.y, p.z + fwd.z);
    if (camera.fov !== G.scope.fov) { camera.fov = G.scope.fov; camera.updateProjectionMatrix(); }
    p.heading = Math.atan2(fwd.x, fwd.z); p.sync();
  } else if (!G.camOverride) {
    if (camera.fov < 20) { camera.fov = settings.fov; camera.updateProjectionMatrix(); }
    if (p.mode === 'car') G.cam.update(dt, tmpV.set(G.car.x, G.car.y + 1.25, G.car.z), G.car);
    else G.cam.update(dt, tmpV.set(p.x, p.y + (p.crouch ? 1.1 : 1.55), p.z), null);
  }
  updateSwitchAnim(dt);
  if (shakeT > 0) { shakeT -= dt; camera.position.x += (Math.random() - 0.5) * shakeT * 0.6; camera.position.y += (Math.random() - 0.5) * shakeT * 0.6; }
  G.sky.follow(camera.position.x, camera.position.z, G.flight ? camera.position.y - 30 : Math.max(0, camera.position.y - 10)); // céu centrado na câmera: nunca passa do plano de corte (antes ficava preto em telhados altos) G.sky.tick(dt);
  if ((treeT -= dt) <= 0) { treeT = 0.5; G.city.updateTrees(camera.position.x, camera.position.z); }
  if (G.grass) G.grass.update(dt, camera.position);
  // Blackwood é mais enevoada
  const fogT = p.x > 440 ? Math.min(1, (p.x - 440) / 50) : 0;
  const fogTarget = G.flight ? Math.max(0.22, 1 - G.plane.altitude / 260) : 1 + fogT * 1.6; // voando alto: menos neblina para ver a cidade
  G.sky.fogMul = (G.sky.fogMul || 1) + (fogTarget - (G.sky.fogMul || 1)) * Math.min(1, dt * 2);
  if (G.scene.fog) G.scene.fog.density = G.sky.baseFogD ? G.sky.baseFogD * G.sky.fogMul : G.scene.fog.density;
  updateLighting(dt, p);
  updateBlobs();
  if (G.car && G.sky.night > 0.4) {
    const [fx, fz] = G.car.forward;
    // farol: mais fraco quando há uma parede logo à frente (antes estourava em branco no muro)
    { const W = G.world; let near = 45; for (let d = 1.5; d < 14; d += 1.5) { const x = G.car.x + fx * (2.2 + d), z = G.car.z + fz * (2.2 + d);
        if (W.query(x - 0.2, z - 0.2, x + 0.2, z + 0.2).some((b) => b.maxY > G.car.y + 0.6 && b.minY < G.car.y + 1.4 && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)) { near = d; break; } }
      const want = near >= 14 ? 34 : 34 * Math.max(0.12, (near / 14) ** 2); G.headlight.intensity += (want - G.headlight.intensity) * Math.min(1, dt * 6); }
    G.headlight.position.set(G.car.x + fx * 2.2, G.car.y + 0.8, G.car.z + fz * 2.2);
    G.headlight.target.position.set(G.car.x + fx * 20, G.car.y - 1.5, G.car.z + fz * 20);
  } else G.headlight.intensity = 0;
  // Blackwood
  if (p.x > 480 && !G.bwMsg) { G.bwMsg = true; showBanner('BLACKWOOD', 'Uma cidade pequena e antiga, do outro lado do rio', false); }
  if (p.x < 440) G.bwMsg = false;
  // salvamento automático a cada 5 minutos
  if (started && !G.mission && !paused && performance.now() - lastAutosave > 5 * 60 * 1000) { lastAutosave = performance.now(); SAVE.writeSlot('auto', snapshot()); toast('Salvamento automático', 1.5); }
  // VIBE: publicações aleatórias de vez em quando
  vibeT -= dt; if (started && vibeT < 0) { vibeT = 150 + Math.random() * 120; const p2 = pick(VIBE.aleatorio); G.phone.addPost({ ...p2, notify: false }); }
  // HUD
  $('prompt').textContent = prompt; $('prompt').style.display = prompt && started && !S.cut ? 'block' : 'none';
  if (G.flight) {
    const pl = G.plane; $('speedo').style.display = 'block'; $('speed').textContent = Math.round(pl.kmh); $('gear').textContent = pl.onGround ? 'SOLO' : 'VOO';
    $('fuel').textContent = `Altitude ${Math.round(pl.altitude)} m · Motor ${Math.round(pl.throttle * 100)}%${!pl.onGround && pl.speed < 34 ? ' · ESTOL! acelere' : ''}`;
  } else if (G.car) {
    $('speedo').style.display = 'block'; $('speed').textContent = Math.round(G.car.kmh); $('gear').textContent = G.car.speed < -0.5 ? 'R' : G.car.speed > 0.5 ? 'D' : 'N';
    $('fuel').textContent = `Combustível ${Math.round(G.car.fuel * 100)}% · Estado ${Math.round(G.car.health * 100)}%${G.car.fuel <= 0 ? ' · SEM COMBUSTÍVEL' : ''}`;
  } else $('speedo').style.display = 'none';
  $('fps').style.display = 'none';
  $('weapon').textContent = started ? G.weapons.hud() : '';
  document.body.classList.toggle('aiming', !!G.cam.aim);
  $('skiphint').style.display = S.cut && !choosing ? 'block' : 'none';
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').style.opacity = 0; }
  if (started) { drawMinimap(); renderStats(); }
}
async function onDeath() {
  const S = G.story;
  if (G.heist) { G.heist = null; S.clearObjective(); }
  showBanner('VOCÊ MORREU', 'Voltando ao último salvamento...', true);
  await new Promise((r) => setTimeout(r, 2500));
  const last = SAVE.latestSlot();
  if (last) SAVE.requestLoad(last.key);
  else { const lm = G.city.landmarks.find((l) => l.kind === 'hospital'); G.player.place(lm.x, lm.z, 0); G.player.hp = 100; G.dead = false; S.fadeIn(0.5); }
}

// ---------------- ILUMINAÇÃO NOTURNA E SOMBRAS DE CONTATO ----------------
let lampTimer = 0;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3();
function updateLighting(dt, p) {
  const n = G.sky.night;
  G.glow.material.opacity = n > 0.4 ? Math.min(1, n) * 0.9 : 0;
  lampTimer -= dt;
  if (lampTimer <= 0 && G.lampLights.length) {
    lampTimer = 0.35;
    const on = n > 0.4;
    const cx = G.camera.position.x, cz = G.camera.position.z;
    const fx = p.x - cx, fz = p.z - cz, fl = Math.hypot(fx, fz) || 1;
    const scored = [];
    for (const l of G.city.lamps) { const dx = l[0] - p.x, dz = l[2] - p.z; if (Math.abs(dx) > 90 || Math.abs(dz) > 90) continue; const d = Math.hypot(dx, dz); scored.push([d - Math.max(0, (dx * fx + dz * fz) / fl) * 0.4, l]); }
    scored.sort((a, b) => a[0] - b[0]);
    G.lampLights.forEach((L, i) => {
      const l = scored[i] && scored[i][1];
      L.visible = on && !!l;
      if (l) { L.position.set(l[0], l[1] - 0.3, l[2]); L.intensity = 38 * n; } // antes 90: perto do poste a imagem estourava (paredes e chão brancos)
    });
  }
}
function updateBlobs() {
  const B = G.blobs; let i = 0; const max = B.instanceMatrix.count;
  const put = (x, y, z, sx, sz, rot) => {
    if (i >= max) return;
    _q.setFromAxisAngle(_p3.set(0, 1, 0), rot); _s3.set(sx, 1, sz);
    _m4.compose(_p3.set(x, y + 0.03, z), _q, _s3); B.setMatrixAt(i++, _m4);
  };
  const p = G.player;
  if (p.mode === 'foot') put(p.x, G.world.groundFn(p.x, p.z), p.z, 1.1, 1.1, 0);
  for (const n of G.npcs) if (n.model.root.visible && !n.inCar && Math.abs(n.x - p.x) + Math.abs(n.z - p.z) < 60) put(n.x, n.y, n.z, 1.0, 1.0, 0);
  for (const c of G.cars) if (c.group.visible && Math.abs(c.x - p.x) + Math.abs(c.z - p.z) < 90) put(c.x, c.y, c.z, c.T.W + 0.9, c.T.L + 1.0, c.heading);
  B.count = i; B.instanceMatrix.needsUpdate = true;
}
let adaptAcc = 0, adaptFrames = 0;
function adaptResolution(dt) {
  if (!settings.adaptive || !started || paused) return;
  adaptAcc += dt; adaptFrames++;
  if (adaptAcc < 2) return;
  const fps = adaptFrames / adaptAcc; adaptAcc = 0; adaptFrames = 0;
  let pr = pixelRatio;
  if (fps < 42 && pr > 0.6) pr = Math.max(0.6, pr - 0.1);
  else if (fps > 57 && pr < Q.pr) pr = Math.min(Q.pr, pr + 0.05);
  if (pr !== pixelRatio) G.setPixelRatio(pr);
}

// PESSOAS REALISTAS: as pessoas mais perto da câmera usam os avatares Rocketbox; o resto usa o boneco leve
const REAL = { max: TOUCH_DEVICE ? 6 : (Q.peds >= 70 ? 14 : 9), dist: 38, t: 0, skins: new Set(), started: false };
G.RealSkin = RealSkin; G.requestPerson = requestPerson; G.PEOPLE_MODELS = PEOPLE_MODELS;
function realCandidate(n) { return n.model && !n.removed && !n.inCar && (n.role === 'ped' || n.role === 'shop' || n.role === 'dealer' || n.role === 'enemy' || n.role === 'gang') && !n.storyKey; }
function updateRealPeople(dt) {
  if (!started || settings.realPeople === false) return;
  if (!REAL.started) { REAL.started = true; let i = 0; for (const m of PEOPLE_MODELS) setTimeout(() => requestPerson(m.name), 1500 + 900 * i++); } // carrega aos poucos, depois que o jogo abre
  if ((REAL.t -= dt) <= 0) {
    REAL.t = 0.3; const cam = G.camera.position;
    const list = G.npcs.filter(realCandidate).map((n) => [Math.hypot(n.x - cam.x, n.z - cam.z), n]).filter(([d]) => d < REAL.dist).sort((a, b) => a[0] - b[0]).slice(0, REAL.max).map(([, n]) => n);
    const want = new Set(list);
    for (const n of want) {
      if (!n.realName) { const fem = !!(n.model.look && n.model.look.female); const opts = PEOPLE_MODELS.filter((m) => m.female === fem); n.realName = opts[(n.id ?? Math.floor(Math.random() * 99)) % opts.length].name; }
      if (!n.realSkin) { if (peopleReady(n.realName)) { try { n.realSkin = new RealSkin(n.model, n.realName); REAL.skins.add(n.realSkin); } catch (e) { console.warn(e); n.realName = null; } } continue; }
      n.realSkin.setActive(true);
    }
    for (const sk of REAL.skins) { const n = G.npcs.find((x) => x.realSkin === sk); if (!n || n.removed) { sk.dispose(); REAL.skins.delete(sk); continue; } if (!want.has(n)) sk.setActive(false); }
  }
  // perto: todo quadro; mais longe: metade dos quadros (o movimento continua suave)
  REAL.frame = (REAL.frame || 0) + 1; const cam = G.camera.position;
  for (const sk of REAL.skins) { if (!sk.active) continue; const r = sk.h.root.position; const far = Math.abs(r.x - cam.x) + Math.abs(r.z - cam.z) > 16; if (!far || ((REAL.frame + (sk._ph ??= Math.random() < 0.5 ? 0 : 1)) & 1)) sk.update(); }
}
G.updateRealPeople = updateRealPeople;
// ---------------- INÍCIO ----------------
G.touch = new TouchControls(G);
loadingText('Preparando...');
setTimeout(async () => {
  try {
    await build(); bindUI(); loadingText('Pronto!');
    $('loading').style.display = 'none';
    G.ready = true;
    frame();
    const pending = SAVE.takePendingLoad();
    if (pending) { const d = SAVE.readSlot(pending); if (d) startFromState(d); }
  } catch (e) {
    console.error(e); showLoadError(e && e.message ? e.message : String(e));
    G.error = e;
  }
}, 30);
// API para testes automatizados
G.start = (st) => startFromState(st || SAVE.newState());
G.SAVE = SAVE; G.snapshot = snapshot; G.runMission = runMission; G.missions = missions;
G.enterCar = (c) => enterCar(c || G.ethanCar);
G.exitCar = () => exitCar();
G.nearestCar = nearestCar;
G.step = step;
G.punch = playerPunch;
G.setPixelRatio = (pr) => { pixelRatio = pr; renderer.setPixelRatio(pr); renderer.setSize(window.innerWidth, window.innerHeight); if (post) post.setSize(); };
G.sim = (seconds, fps = 60) => { const n = Math.round(seconds * fps); for (let i = 0; i < n; i++) { step(1 / fps); pressed.clear(); } };
G.press = (code) => pressed.add(code);
G.interactNPC = interactNPC;
G.makeTestCar = (type, mods) => { const c = new Vehicle(type, 0x8a1a1a, G.world, mods); scene.add(c.group); G.world.dynamic.add(c); G.cars.push(c); c.fuel = 1; return c; };
G.removeTestCar = (c) => removeCar(c);
G.__unpause = () => { paused = false; };
G.render = () => { if (G.camOverride && G.sky) { G.sky.dome.position.copy(camera.position); G.sky.stars.position.copy(camera.position); } renderFrame(); };
