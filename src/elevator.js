// ELEVADOR DOS PRÉDIOS: porta no térreo, escolha do andar e um andar de verdade na altura certa.
// O andar é montado só quando o jogador chega nele (um por vez) e some quando ele sai. As aberturas das
// janelas mostram a cidade real lá fora, da altura em que ele está. Terraço = telhado do próprio prédio.
import * as THREE from 'three';
import { Batcher, box, plane, cyl } from './geo.js';
import { mats } from './materials.js';

// materiais do andar: um pouco de brilho próprio para o ambiente fechado não ficar escuro (sem luz extra na cena)
let IM = null;
function imats() {
  if (IM) return IM;
  const M = mats(); const wallBase = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a4640, map: M.interior.map });
  IM = { ceil: new THREE.MeshLambertMaterial({ color: 0xf2efe8, emissive: 0x8a8680 }), wall: (c) => ({ isPaint: true, mat: wallBase, color: c }) };
  return IM;
}
const mat4 = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));

// altura do piso do andar k (1 = primeiro andar acima do térreo)
export function floorY(E, k) { return E.y0 + (E.GF ? E.GF + (k - 1) * E.fh : k * E.fh); }
export function floorCount(E) { return E.GF ? Math.max(1, Math.floor((E.H - E.GF) / E.fh)) : Math.max(1, E.floors - 1); }

// lista de destinos (prédios muito altos: alguns andares escolhidos, para o menu não ficar enorme)
export function floorOptions(E, current) {
  const n = floorCount(E); let ks = [];
  if (n <= 10) for (let k = 1; k <= n; k++) ks.push(k);
  else { ks = [1, 2, 3, 4, 5]; for (let k = 10; k < n; k += 5) ks.push(k); if (ks[ks.length - 1] !== n) ks.push(n); }
  const out = [{ k: 0, text: 'Térreo (rua)' }, ...ks.map((k) => ({ k, text: `${k}º andar` })), { k: 'roof', text: 'Terraço (telhado)' }];
  return out.map((o) => (o.k === current ? { ...o, text: o.text + ' — você está aqui' } : o));
}

// monta o andar: piso, teto, paredes com janelas abertas para a cidade, mobília conforme o tipo de prédio
export function buildFloor(E, k, world, scene) {
  const M = mats(); const I = imats(); const B = new Batcher(); const y = floorY(E, k); const h = E.fh - 0.25;
  const hw = E.w / 2 - 0.45, hd = E.d / 2 - 0.45; // por dentro da fachada
  const cx = E.cx, cz = E.cz; const boxes = []; const prev = Batcher.recordHard; Batcher.recordHard = false;
  const office = E.kind === 'office' || E.kind === 'concrete';
  const wallC = office ? 0xe8e6e0 : [0xf0e6d6, 0xe6eef0, 0xf2e2d8, 0xe8f0e0][k % 4];
  B.add(plane(hw * 2, hd * 2, hw, hd), office ? M.interiorFloor : M.interiorWood, mat4(cx, y + 0.02, cz));
  const ceil = plane(hw * 2, hd * 2, 2, 2); ceil.rotateX(Math.PI); B.add(ceil, I.ceil, mat4(cx, y + h, cz));
  // paredes (planos virados para dentro) com vãos de janela: o vão fica aberto e mostra a cidade de verdade
  const walls = [[0, -hd, hw * 2, 0], [0, hd, hw * 2, Math.PI], [-hw, 0, hd * 2, Math.PI / 2], [hw, 0, hd * 2, -Math.PI / 2]];
  for (const [ox, oz, len, ry] of walls) {
    const n = Math.max(1, Math.floor(len / 3.2)); const seg = len / n; const wy0 = 0.9, wy1 = h - 0.4; // peitoril e verga
    const vertical = (x0, x1, y0, y1) => { const g = plane(x1 - x0, y1 - y0, (x1 - x0) / 2, (y1 - y0) / 2); g.rotateX(-Math.PI / 2); g.rotateY(0); return g; };
    for (let i = 0; i < n; i++) {
      const a0 = -len / 2 + i * seg, a1 = a0 + seg, m = (a0 + a1) / 2, ww = seg * 0.62;
      const parts = [[a0, a1, 0, wy0], [a0, a1, wy1, h], [a0, m - ww / 2, wy0, wy1], [m + ww / 2, a1, wy0, wy1]];
      for (const [x0, x1, y0, y1] of parts) {
        const g = vertical(x0, x1, y0, y1); g.rotateX(Math.PI); // plano vertical olhando para +z local
        g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); g.rotateY(ry); g.translate(cx + ox, y, cz + oz);
        B.add(g, I.wall(wallC));
      }
      const gl = plane(ww, wy1 - wy0, 1, 1); gl.rotateX(Math.PI / 2); gl.translate(m, (wy0 + wy1) / 2, -0.06); gl.rotateY(ry); gl.translate(cx + ox, y, cz + oz); B.add(gl, M.glass);
      const sill = box(ww, 0.05, 0.22); sill.translate(m, wy0, 0.08); sill.rotateY(ry); sill.translate(cx + ox, y, cz + oz); B.add(sill, M.trim);
    }
  }
  // colisão do andar: piso, paredes (a câmera também para nelas) e teto
  const T = 0.3;
  boxes.push(world.addBox(cx - hw - 1, y - 0.5, cz - hd - 1, cx + hw + 1, y, cz + hd + 1));
  boxes.push(world.addBox(cx - hw - T, y, cz - hd - T, cx + hw + T, y + h, cz - hd));
  boxes.push(world.addBox(cx - hw - T, y, cz + hd, cx + hw + T, y + h, cz + hd + T));
  boxes.push(world.addBox(cx - hw - T, y, cz - hd, cx - hw, y + h, cz + hd));
  boxes.push(world.addBox(cx + hw, y, cz - hd, cx + hw + T, y + h, cz + hd));
  const solid = (x, z, w, d, hh) => boxes.push(world.addBox(x - w / 2, y, z - d / 2, x + w / 2, y + hh, z + d / 2));
  // porta do elevador por dentro, na parede do lado da rua
  const [ex, ez, ery] = E.inside;
  const ed = box(1.5, 2.3, 0.08); ed.rotateY(ery); ed.translate(ex, y + 1.15, ez); B.add(ed, M.metalLight);
  const ef = box(1.8, 2.6, 0.06); ef.rotateY(ery); ef.translate(ex, y + 1.3, ez); B.add(ef, M.metalDark);
  const seam = box(0.03, 2.3, 0.1); seam.rotateY(ery); seam.translate(ex, y + 1.15, ez); B.add(seam, M.darkTrim);
  // luminárias no teto
  for (let x = -hw + 3; x < hw - 1; x += 6) for (let z = -hd + 3; z < hd - 1; z += 6) { const l = box(1.2, 0.05, 0.4); l.translate(cx + x, y + h - 0.04, cz + z); B.add(l, M.lamp); }
  // mobília: escritório (mesas, monitores, cadeiras, plantas) ou apartamento (sofá, TV, mesa, cama, tapete)
  const rnd = mulberry(Math.floor(cx * 13 + cz * 7 + k * 101));
  const free = (x, z) => Math.hypot(x - (ex - cx), z - (ez - cz)) > 3.2;
  const add = (g, m, x, yy, z, ry = 0) => { g.rotateY(ry); g.translate(cx + x, y + yy, cz + z); B.add(g, m); };
  if (office) {
    for (let x = -hw + 2.5; x < hw - 2; x += 3.4) for (let z = -hd + 3; z < hd - 2.5; z += 3.2) {
      if (!free(x, z) || rnd() < 0.15) continue;
      add(box(1.6, 0.05, 0.8), M.wood, x, 0.74, z); for (const sx of [-0.72, 0.72]) add(box(0.05, 0.72, 0.7), M.metalDark, x + sx, 0.37, z);
      add(box(0.55, 0.34, 0.04), M.darkTrim, x, 1.0, z - 0.2); add(box(0.5, 0.29, 0.01), M.lamp, x, 1.0, z - 0.175);
      add(box(0.5, 0.05, 0.5), M.metalDark, x, 0.45, z + 0.65); add(box(0.5, 0.5, 0.06), M.metalDark, x, 0.75, z + 0.9);
      solid(cx + x, cz + z, 1.6, 0.8, 0.8);
    }
    for (const [x, z] of [[-hw + 0.7, -hd + 0.7], [hw - 0.7, hd - 0.7], [hw - 0.7, -hd + 0.7]]) { add(cyl(0.25, 0.2, 0.45, 8), M.darkTrim, x, 0.22, z); add(new THREE.SphereGeometry(0.45, 8, 6), M.wall(0x3a7a3a), x, 0.95, z); }
    add(box(0.35, 1.2, 0.35), M.white, -hw + 0.6, 0.6, hd - 2.2); add(cyl(0.14, 0.14, 0.4, 8), M.wall(0x8ac0e8), -hw + 0.6, 1.4, hd - 2.2); // bebedouro
  } else {
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const sofaC = pick([0x6a4a3a, 0x3a4a6a, 0x5a6a4a, 0x8a3a3a, 0x7a7a7a]);
    add(box(2.6, 0.45, 0.9), M.wall(sofaC), -hw + 2.2, 0.22, hd - 0.7); add(box(2.6, 0.5, 0.25), M.wall(sofaC), -hw + 2.2, 0.7, hd - 0.25); solid(cx - hw + 2.2, cz + hd - 0.6, 2.6, 1.0, 0.9);
    add(box(2.4, 1.6, 0.02), M.wall(pick([0xa83a3a, 0x3a5a8a, 0xc8a050, 0x4a6a4a])), -hw + 2.2, 0.015, hd - 2.4); // tapete
    add(box(1.3, 0.5, 0.45), M.wood, -hw + 2.2, 0.25, hd - 4.0); add(box(1.2, 0.68, 0.05), M.darkTrim, -hw + 2.2, 0.85, hd - 4.05); solid(cx - hw + 2.2, cz + hd - 4.0, 1.3, 0.5, 1.2); // rack e TV
    add(box(1.4, 0.05, 0.9), M.wood, hw - 2.2, 0.75, hd - 1.5); for (const [sx, sz] of [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]]) add(box(0.05, 0.75, 0.05), M.wood, hw - 2.2 + sx, 0.37, hd - 1.5 + sz); solid(cx + hw - 2.2, cz + hd - 1.5, 1.4, 0.9, 0.8);
    if (hd > 5) { add(box(1.6, 0.5, 2.0), M.wall(0xf2f2f2), hw - 1.2, 0.25, -hd + 1.4); add(box(1.6, 0.9, 0.1), M.wood, hw - 1.2, 0.45, -hd + 0.4); add(box(1.5, 0.12, 1.2), M.wall(pick([0x3a5a8a, 0x8a3a5a, 0x6a6a4a])), hw - 1.2, 0.55, -hd + 1.8); solid(cx + hw - 1.2, cz - hd + 1.3, 1.6, 2.1, 0.7); }
    add(cyl(0.22, 0.18, 0.4, 8), M.darkTrim, -hw + 0.5, 0.2, -hd + 0.5); add(new THREE.SphereGeometry(0.4, 8, 6), M.wall(0x3a7a3a), -hw + 0.5, 0.8, -hd + 0.5);
  }
  Batcher.recordHard = prev;
  const group = new THREE.Group(); group.name = 'andar';
  for (const m of B.flush(group, { castShadow: false })) { m.receiveShadow = false; m.castShadow = false; }
  scene.add(group);
  return { group, boxes, y };
}

export function removeFloor(F, world, scene) {
  if (!F) return; scene.remove(F.group);
  F.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  for (const b of F.boxes) world.disableBox(b);
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
