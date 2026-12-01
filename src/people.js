// PESSOAS REALISTAS (avatares Microsoft Rocketbox, licença MIT). Os modelos não têm animações próprias:
// o esqueleto procedural do jogo (Humanoid: andar, correr, sentar, conversar, ragdoll) continua sendo o "motor"
// invisível, e a cada quadro o movimento dele é copiado (retarget) para o esqueleto Bip01 do modelo.
// Só as pessoas perto da câmera usam o modelo realista; de longe volta o boneco leve do jogo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';

export const PEOPLE_MODELS = [
  { name: 'Business_Male_01', female: false }, { name: 'Business_Male_05', female: false }, { name: 'Business_Male_07', female: false },
  { name: 'Business_Female_03', female: true }, { name: 'Construction_Female_01', female: true, hat: true },
];
export const PEOPLE_CREDIT = 'Pessoas realistas: avatares Microsoft Rocketbox (Copyright (c) 2020 Microsoft, licença MIT) — modificados para o jogo.';

// osso do jogo -> osso Bip01
const MAP = { hips: 'Bip01 Pelvis', spine: 'Bip01 Spine', chest: 'Bip01 Spine2', neck: 'Bip01 Neck', head: 'Bip01 Head',
  shoulderL: 'Bip01 L UpperArm', elbowL: 'Bip01 L Forearm', handL: 'Bip01 L Hand', shoulderR: 'Bip01 R UpperArm', elbowR: 'Bip01 R Forearm', handR: 'Bip01 R Hand',
  thighL: 'Bip01 L Thigh', kneeL: 'Bip01 L Calf', footL: 'Bip01 L Foot', thighR: 'Bip01 R Thigh', kneeR: 'Bip01 R Calf', footR: 'Bip01 R Foot' };
// segmento usado para alinhar as poses de repouso (T-pose do modelo x braços caídos do jogo): osso -> filho
const SEG_T = { 'Bip01 L UpperArm': 'Bip01 L Forearm', 'Bip01 L Forearm': 'Bip01 L Hand', 'Bip01 R UpperArm': 'Bip01 R Forearm', 'Bip01 R Forearm': 'Bip01 R Hand',
  'Bip01 L Thigh': 'Bip01 L Calf', 'Bip01 L Calf': 'Bip01 L Foot', 'Bip01 R Thigh': 'Bip01 R Calf', 'Bip01 R Calf': 'Bip01 R Foot', 'Bip01 L Hand': 'Bip01 L Finger2', 'Bip01 R Hand': 'Bip01 R Finger2' };
const SEG_D = { shoulderL: 'elbowL', elbowL: 'handL', shoulderR: 'elbowR', elbowR: 'handR', thighL: 'kneeL', kneeL: 'footL', thighR: 'kneeR', kneeR: 'footR' };

const templates = new Map(); const loading = new Map(); const waiting = new Map();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3();

function prepare(gltf, info) {
  const scene = gltf.scene; scene.updateMatrixWorld(true);
  let skinned = null; const bones = {}; scene.traverse((o) => { if (o.isSkinnedMesh && !skinned) skinned = o; if (o.isBone || /^Bip01/.test(o.name)) bones[o.name.replace(/_/g, ' ')] = o; });
  if (!skinned || !bones['Bip01 Pelvis'] || !bones['Bip01 Head']) throw new Error('esqueleto Bip01 não encontrado');
  // escala para ~1,75 m e frente virada para +z (o boneco do jogo olha para +z)
  const P = new THREE.Vector3().setFromMatrixPosition(bones['Bip01 Pelvis'].matrixWorld), H = new THREE.Vector3().setFromMatrixPosition(bones['Bip01 Head'].matrixWorld);
  const lf = new THREE.Vector3().setFromMatrixPosition(bones['Bip01 L Foot'].matrixWorld), rf = new THREE.Vector3().setFromMatrixPosition(bones['Bip01 R Foot'].matrixWorld);
  const up = H.clone().sub(P).normalize();
  const nose = bones['Bip01 MNose'] ? new THREE.Vector3().setFromMatrixPosition(bones['Bip01 MNose'].matrixWorld) : null;
  let fwd = nose ? nose.clone().sub(H) : new THREE.Vector3(0, 0, 1); fwd.addScaledVector(up, -fwd.dot(up)).normalize();
  // gira para: up -> +y, frente -> +z
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, fwd).normalize(), up, fwd); const rot = new THREE.Quaternion().setFromRotationMatrix(basis).invert();
  const footY = Math.min(lf.clone().applyQuaternion(rot).y, rf.clone().applyQuaternion(rot).y), headY = H.clone().applyQuaternion(rot).y;
  const height = (headY - footY) * 1.08; // topo da cabeça um pouco acima do osso da cabeça
  const k = (info.female ? 1.68 : 1.78) / height;
  const holder = new THREE.Group(); holder.add(scene); scene.quaternion.premultiply(rot); scene.scale.multiplyScalar(k);
  holder.updateMatrixWorld(true); const box = new THREE.Box3(); box.setFromObject(scene, true); scene.position.y -= box.min.y; // pés no chão
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (m.name && /opacity|hair/i.test(m.name)) { m.alphaTest = 0.5; m.transparent = false; m.side = THREE.DoubleSide; } m.needsUpdate = true; } } });
  return { holder, info };
}

export function peopleReady(name) { return templates.has(name); }
export function requestPerson(name, cb) {
  if (templates.has(name)) { cb && cb(); return; }
  if (cb) { if (!waiting.has(name)) waiting.set(name, []); waiting.get(name).push(cb); }
  if (loading.has(name)) return;
  const info = PEOPLE_MODELS.find((p) => p.name === name) || { name, female: false };
  const p = new Promise((res, rej) => {
    const parse = () => { const b64 = window.__GLB && window.__GLB[name]; if (!b64) { rej(new Error('modelo ausente: ' + name)); return; }
      const bin = atob(b64); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
      MeshoptDecoder.ready.then(() => loader.parse(buf.buffer, '', (g) => { try { res(prepare(g, info)); } catch (e) { rej(e); } }, rej)); };
    if (window.__GLB && window.__GLB[name]) { parse(); return; }
    const s = document.createElement('script'); s.src = `models/${name}.js`; s.onload = parse; s.onerror = () => rej(new Error('não carregou models/' + name + '.js')); document.head.appendChild(s);
  });
  loading.set(name, p);
  p.then((t) => { templates.set(name, t); for (const f of waiting.get(name) || []) f(); waiting.delete(name); })
    .catch((e) => console.warn('Pessoa realista não carregada (fica o boneco do jogo):', e.message));
}

// "pele" realista presa num Humanoid do jogo
export class RealSkin {
  constructor(humanoid, name) {
    const t = templates.get(name); this.h = humanoid; this.name = name;
    this.obj = skClone(t.holder); this.obj.name = 'realSkin';
    this.bones = {}; this.obj.traverse((o) => { if (o.isBone || /^Bip01/.test(o.name)) this.bones[o.name.replace(/_/g, ' ')] = o; if (o.isSkinnedMesh) { this.mesh = this.mesh || o; } });
    this.meshes = []; this.obj.traverse((o) => { if (o.isSkinnedMesh) this.meshes.push(o); });
    humanoid.root.add(this.obj); this.obj.updateMatrixWorld(true);
    // poses de repouso no espaço do root do personagem
    const root = humanoid.root; root.updateMatrixWorld(true); const rInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const rest = (b) => { _m.multiplyMatrices(rInv, b.matrixWorld); const q = new THREE.Quaternion(), p = new THREE.Vector3(); _m.decompose(p, q, _s); return { q, p }; };
    // o boneco do jogo também em repouso
    const D = humanoid.bones; const saved = {}; for (const [k, b] of Object.entries(D)) { saved[k] = b.quaternion.clone(); b.quaternion.identity(); b.updateMatrix(); }
    D.hips.updateMatrixWorld(true);
    this.dRest = {}; for (const k of Object.keys(MAP)) this.dRest[k] = rest(D[k]);
    this.tRest = {}; for (const [k, tn] of Object.entries(MAP)) { const b = this.bones[tn]; if (b) this.tRest[k] = rest(b); }
    for (const tn of ['Bip01 Spine1', 'Bip01 L Clavicle', 'Bip01 R Clavicle']) if (this.bones[tn]) this.tRest[tn] = rest(this.bones[tn]);
    // correção de repouso: gira o segmento do modelo para coincidir com o segmento do boneco
    this.corr = {};
    for (const [k, tn] of Object.entries(MAP)) {
      const tb = this.bones[tn]; if (!tb) continue; let c = new THREE.Quaternion();
      const tc = SEG_T[tn] && this.bones[SEG_T[tn]];
      if (tc) {
        const tDir = rest(tc).p.sub(this.tRest[k].p).normalize();
        let dDir; if (SEG_D[k]) dDir = this.dRest[SEG_D[k]].p.clone().sub(this.dRest[k].p).normalize();
        else if (/hand/.test(k)) { const parent = k === 'handL' ? 'elbowL' : 'elbowR'; dDir = this.dRest[k].p.clone().sub(this.dRest[parent].p).normalize(); }
        if (dDir) c.setFromUnitVectors(tDir, dDir);
      } else if (/foot/.test(k)) { const toe = this.bones[k === 'footL' ? 'Bip01 L Toe0' : 'Bip01 R Toe0']; if (toe) { const tDir = rest(toe).p.sub(this.tRest[k].p).normalize(); const dDir = new THREE.Vector3(0, tDir.y, Math.sqrt(Math.max(0, 1 - tDir.y * tDir.y))); c.setFromUnitVectors(tDir, dDir); } }
      // a correção de um osso também vale para os filhos sem mapeamento
      this.corr[k] = c;
    }
    for (const [k, b] of Object.entries(D)) { b.quaternion.copy(saved[k]); b.updateMatrix(); }
    this.pelvisScale = this.tRest.hips.p.y / Math.max(0.3, this.dRest.hips.p.y);
    // ordem de pai para filho (os mapeados)
    this.order = Object.keys(MAP).filter((k) => this.bones[MAP[k]]);
    humanoid.mesh.visible = false; this.active = true;
  }
  setActive(v) { if (v === this.active) return; this.active = v; this.obj.visible = v; this.h.mesh.visible = !v; }
  // copia a pose atual do boneco do jogo (sem criar objetos por quadro)
  update() {
    if (!this.active) return;
    const h = this.h, root = h.root; root.updateMatrixWorld(true);
    if (!this._w) { this._w = {}; this._dq = {}; this._rInv = new THREE.Matrix4(); this._tmpM = new THREE.Matrix4(); this._rootQ = new THREE.Quaternion(); this._tmpQ = new THREE.Quaternion(); this._tmpP = new THREE.Vector3();
      for (const k of this.order) { this._w[MAP[k]] = new THREE.Quaternion(); this._dq[k] = new THREE.Quaternion(); } this._w['Bip01 Spine1'] = new THREE.Quaternion(); this._hipP = new THREE.Vector3(); }
    const rInv = this._rInv.copy(root.matrixWorld).invert();
    for (const k of this.order) { this._tmpM.multiplyMatrices(rInv, h.bones[k].matrixWorld).decompose(k === 'hips' ? this._hipP : this._tmpP, this._dq[k], _s); }
    // alvo no espaço do root: Q = Dnow * inv(Drest) * C * Trest
    for (const k of this.order) { const dr = this.dRest[k]; this._w[MAP[k]].copy(this._dq[k]).multiply(_q.copy(dr.q).invert()).multiply(this.corr[k]).multiply(this.tRest[k].q); }
    const hasS1 = !!this.tRest['Bip01 Spine1'];
    if (hasS1) this._w['Bip01 Spine1'].copy(this._dq.spine).multiply(_q.copy(this.dRest.spine.q).invert()).multiply(this.tRest['Bip01 Spine1'].q);
    const pelvis = this.bones['Bip01 Pelvis'];
    pelvis.parent.updateMatrixWorld(true);
    _v.copy(this._hipP).sub(this.dRest.hips.p).multiplyScalar(this.pelvisScale).add(this.tRest.hips.p).applyMatrix4(root.matrixWorld);
    pelvis.position.copy(_v.applyMatrix4(this._tmpM.copy(pelvis.parent.matrixWorld).invert()));
    root.getWorldQuaternion(this._rootQ);
    const W = this._w, rootQ = this._rootQ, tq = this._tmpQ;
    const apply = (b) => {
      const w = W[b._key ?? (b._key = b.name.replace(/_/g, ' '))];
      if (w && (b._key !== 'Bip01 Spine1' || hasS1)) { b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(tq.copy(rootQ).multiply(w))); }
      b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
      for (const c of b.children) if (c.isBone) apply(c);
    };
    apply(pelvis);
    this.face(rootQ);
    for (const m of this.meshes) m.skeleton.update();
  }
  // ROSTO: piscar, boca falando, sobrancelhas e olhos. Rotações feitas no espaço do mundo em volta do eixo lateral
  // do personagem (independe dos eixos internos dos ossos): ângulo positivo leva para baixo o que está à frente.
  face(rootQ) {
    const h = this.h, B = this.bones; const dt = Math.min(0.1, h.faceDt || 0.016); h.faceDt = 0;
    const f = this.f || (this.f = { t: Math.random() * 10, blinkT: 1 + Math.random() * 3, blink: 0, jaw: 0, brow: 0, eye: [0, 0], eyeT: 0, eyeTo: [0, 0],
      right: new THREE.Vector3(), up: new THREE.Vector3(), q: new THREE.Quaternion(), browRest: {} });
    f.t += dt;
    // piscar: fecha e abre em ~0,15 s, a cada 2–6 s (às vezes duas vezes seguidas)
    if ((f.blinkT -= dt) <= 0) { f.blink = 0.16; f.blinkT = Math.random() < 0.15 ? 0.25 : 2 + Math.random() * 4; }
    let lid = 0; if (f.blink > 0) { f.blink -= dt; lid = Math.sin(Math.max(0, f.blink) / 0.16 * Math.PI); }
    // boca: voz dublada (volume real) ou fala simulada (sílabas) quando está conversando
    const talking = h.talkNow, voice = h.mouthK || 0;
    const syl = talking ? Math.max(0, Math.sin(f.t * 13) * 0.6 + Math.sin(f.t * 7.3 + 1) * 0.4) * (0.6 + 0.4 * Math.abs(Math.sin(f.t * 2.1))) : 0;
    f.jaw += (Math.max(voice, syl) - f.jaw) * Math.min(1, dt * 18);
    f.brow += ((talking ? 0.5 + 0.5 * Math.max(0, Math.sin(f.t * 1.7)) : 0) - f.brow) * Math.min(1, dt * 4);
    // olhos: pequenos movimentos (sacadas) e às vezes olham de lado
    if ((f.eyeT -= dt) <= 0) { f.eyeT = 0.6 + Math.random() * 2.2; f.eyeTo = [(Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.12]; }
    f.eye[0] += (f.eyeTo[0] - f.eye[0]) * Math.min(1, dt * 20); f.eye[1] += (f.eyeTo[1] - f.eye[1]) * Math.min(1, dt * 20);
    f.right.set(1, 0, 0).applyQuaternion(rootQ); f.up.set(0, 1, 0).applyQuaternion(rootQ);
    // volta os ossos do rosto à pose de repouso antes de aplicar (senão as rotações se acumulam quadro a quadro)
    if (!f.rest) { f.rest = []; for (const n of ['MJaw', 'MBottomLip', 'LEyeBlinkTop', 'LEyeBlinkBottom', 'REyeBlinkTop', 'REyeBlinkBottom', 'LEye', 'REye']) { const b = B['Bip01 ' + n]; if (b) f.rest.push([b, b.quaternion.clone()]); } }
    for (const [b, q] of f.rest) { b.quaternion.copy(q); b.updateMatrix(); b.updateMatrixWorld(true); }
    const rot = (b, axis, ang) => { if (!b || !ang) return; b.getWorldQuaternion(_q); f.q.setFromAxisAngle(axis, ang); _q.premultiply(f.q); b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(_q)); b.updateMatrix(); b.updateMatrixWorld(true); };
    rot(B['Bip01 MJaw'], f.right, f.jaw * 0.22);
    rot(B['Bip01 MBottomLip'], f.right, f.jaw * 0.08);
    for (const s2 of ['L', 'R']) {
      // pálpebras: descem (de cima) e sobem (de baixo) — esses ossos funcionam por deslocamento
      for (const [n, dy] of [[`Bip01 ${s2}EyeBlinkTop`, -0.016], [`Bip01 ${s2}EyeBlinkBottom`, 0.004]]) { const b = B[n]; if (!b) continue;
        const rest = f.browRest[n] || (f.browRest[n] = b.position.clone()); b.parent.updateMatrixWorld(true);
        _v.copy(rest).applyMatrix4(b.parent.matrixWorld).addScaledVector(f.up, lid * dy); b.position.copy(_v.applyMatrix4(_m.copy(b.parent.matrixWorld).invert())); b.updateMatrix(); b.updateMatrixWorld(true); }
      const eye = B[`Bip01 ${s2}Eye`]; rot(eye, f.up, f.eye[0]); rot(eye, f.right, f.eye[1]);
      // sobrancelhas sobem um pouco enquanto fala
      for (const n of [`Bip01 ${s2}InnerEyebrow`, `Bip01 ${s2}OuterEyebrow`]) { const b = B[n]; if (!b) continue;
        const rest = f.browRest[n] || (f.browRest[n] = b.position.clone()); b.parent.updateMatrixWorld(true);
        _v.copy(rest).applyMatrix4(b.parent.matrixWorld).addScaledVector(f.up, f.brow * 0.004); b.position.copy(_v.applyMatrix4(_m.copy(b.parent.matrixWorld).invert())); b.updateMatrix(); b.updateMatrixWorld(true); }
    }
    for (const m of this.meshes) m.skeleton.update();
  }
  dispose() { if (this.obj.parent) this.obj.parent.remove(this.obj); }
}
