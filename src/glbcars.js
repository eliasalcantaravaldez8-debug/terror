// Carros feitos a partir de modelos 3D externos (GLB). O arquivo vem em dist/models/<nome>.js (base64),
// carregado sob demanda com uma tag <script> (funciona até abrindo o index.html direto, sem servidor).
// Enquanto o modelo não chega, o carro usa a versão procedural parecida; quando chega, todos se reconstroem.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { envRT } from './materials.js';

const templates = new Map(); // nome -> { body, wheels, steering }
const loading = new Map();
const waiting = new Map(); // nome -> Set de veículos para reconstruir quando o modelo chegar

// créditos exigidos pela licença (CC BY 4.0)
export const GLB_CREDITS = {
  supercarro: '"Mid-Engine Supercar" por vinish.dev (https://vinish.dev/free-3d-models/), licença CC BY 4.0 — modificado (malha simplificada e comprimida para o jogo)',
};

function prepare(gltf) {
  const root = gltf.scene; const byName = {};
  root.traverse((o) => { if (o.name) byName[o.name] = o; });
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.isMeshStandardMaterial) { m.envMap = envRT.texture; m.envMapIntensity = m.name === 'Glass' || m.name === 'Lens' ? 1.2 : 0.9; }
      if (m.transparent) { m.depthWrite = false; o.castShadow = false; o.renderOrder = 2; }
      m.needsUpdate = true;
    }
  });
  const body = byName.Body; const kids = body.children.slice();
  const wheels = kids.filter((k) => /^Wheel_/.test(k.name)).map((k) => ({ name: k.name, obj: k, front: /F[LR]$/.test(k.name), pos: k.position.clone(), quat: k.quaternion.clone(), r: /F[LR]$/.test(k.name) ? 0.33 : 0.355 }));
  const steering = byName.Steering_Wheel;
  for (const k of kids) if (/^Wheel_|^Steering_Wheel$/.test(k.name) || k === steering) body.remove(k); // rodas e volante saem; as peças da carroceria ficam
  body.position.set(0, 0, 0);
  return { body, wheels, steering: { obj: steering, pos: steering.position.clone(), quat: steering.quaternion.clone() } };
}

export function glbTemplate(name) { return templates.get(name) || null; }

// pede o modelo (uma vez) e avisa o veículo quando chegar
export function requestGlb(name, vehicle) {
  if (templates.has(name)) return;
  if (vehicle) { if (!waiting.has(name)) waiting.set(name, new Set()); waiting.get(name).add(vehicle); }
  if (loading.has(name)) return;
  const p = new Promise((res, rej) => {
    const parse = () => {
      const b64 = window.__GLB && window.__GLB[name]; if (!b64) { rej(new Error('modelo ausente: ' + name)); return; }
      const bin = atob(b64); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
      MeshoptDecoder.ready.then(() => loader.parse(buf.buffer, '', (g) => res(prepare(g)), rej));
    };
    if (window.__GLB && window.__GLB[name]) { parse(); return; }
    const s = document.createElement('script'); s.src = `models/${name}.js`; s.onload = parse; s.onerror = () => rej(new Error('não carregou models/' + name + '.js')); document.head.appendChild(s);
  });
  loading.set(name, p);
  p.then((tpl) => { templates.set(name, tpl); const set = waiting.get(name); if (set) for (const v of set) if (!v.removed) v.rebuild(); waiting.delete(name); })
    .catch((e) => { console.warn('Modelo 3D não carregado (o carro fica com a versão simples):', e.message); });
}

// monta o visual do modelo num veículo: carroceria (pintura própria), rodas nos pivôs, volante e luz de freio de verdade
export function attachGlb(v, tpl, paint) {
  const body = tpl.body.clone(true);
  let tail = null;
  body.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material && o.material.name === 'Paint_Yellow') { o.material = o.material.clone(); o.material.color.setHex(paint); }
    if (o.material && o.material.name === 'LED_Red') tail = o;
  });
  return { body, tail, wheels: tpl.wheels.map((w) => ({ ...w, mesh: w.obj.clone(true) })), steering: { mesh: tpl.steering.obj.clone(true), pos: tpl.steering.pos, quat: tpl.steering.quat } };
}
