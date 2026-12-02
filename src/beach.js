// PRAINHA DA BAÍA: faixa de areia na margem leste da baía (entre Los Valles e a ponte de Westhaven),
// com coqueiros, quiosques, guarda-sóis, cangas, cadeiras de praia, posto de salva-vidas e água rasa para molhar os pés.
import * as THREE from 'three';
import { Batcher, box, plane, cyl, mat } from './geo.js';
import { CURB } from './city.js';
import { mats, paint } from './materials.js';
import { BEACH, BAY } from './places.js';
import { rand, rr, pick, setSeed } from './textures.js';

function sandTex() {
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#d9c391'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const v = rr(-26, 22); g.fillStyle = `rgb(${217 + v},${195 + v},${145 + v * 0.8})`; g.fillRect(rand() * S, rand() * S, rr(1, 2.5), rr(1, 2.5)); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(150,120,70,0.10)'; g.lineWidth = rr(1, 3); g.beginPath(); const y = rand() * S; g.moveTo(0, y); g.bezierCurveTo(S * 0.3, y + rr(-12, 12), S * 0.6, y + rr(-12, 12), S, y); g.stroke(); } // marcas do vento
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Beach {
  constructor(scene, world, city) {
    this.scene = scene; this.world = world; this.city = city; this.root = new THREE.Group(); this.root.name = 'Prainha'; scene.add(this.root);
    this.cangas = []; this.umbrellas = []; this.kiosks = [];
    setSeed(4242); this.build();
  }
  build() {
    const M = mats(), W = this.world, B = new Batcher(); const { x0, x1, z0, z1, dry } = BEACH; const cz = (z0 + z1) / 2, len = z1 - z0;
    const sand = new THREE.MeshLambertMaterial({ map: sandTex(), color: 0xffffff }); sand.map.repeat.set(1, 1);
    const sandWet = new THREE.MeshLambertMaterial({ map: sand.map, color: 0xc9b896 });
    // areia seca (plana) e areia molhada descendo até a água
    B.add(plane(x1 - dry, len, 6), sand, mat((dry + x1) / 2, CURB + 0.012, cz));
    const slope = new THREE.PlaneGeometry(dry - x0, len, 1, 1); slope.rotateX(-Math.PI / 2);
    const pos = slope.attributes.position; for (let i = 0; i < pos.count; i++) { const lx = pos.getX(i); pos.setY(i, lx < 0 ? -1.25 - CURB : 0); } slope.computeVertexNormals();
    const uv = slope.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (dry - x0) / 6, uv.getY(i) * len / 6);
    B.add(slope, sandWet, mat((x0 + dry) / 2, CURB + 0.012, cz));
    // espuma na beira d'água
    const foam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }); foam.userData.castShadow = false;
    const xw = dry - (dry - x0) * ((CURB + 0.8) / (CURB + 1.25)); // onde a areia cruza o nível da água (-0.8)
    this.foam = new THREE.Mesh(new THREE.PlaneGeometry(1.4, len, 1, 1).rotateX(-Math.PI / 2), foam); this.foam.position.set(xw, -0.78, cz); this.root.add(this.foam); this.foamX = xw;
    // água rasa por cima da areia (mesma cor da baía)
    // caminho de areia batida até a rodovia
    B.add(plane(5, z0 - 10, 3), M.dirt, mat(x1 - 10, CURB + 0.014, (10 + z0) / 2));

    // COQUEIROS: tronco curvo em gomos, folhas caídas e cocos
    const trunkM = new THREE.MeshLambertMaterial({ color: 0x8a7050 }); const leafM = new THREE.MeshLambertMaterial({ color: 0x3f7a2c, side: THREE.DoubleSide }); const cocoM = new THREE.MeshLambertMaterial({ color: 0x5a4020 });
    const palm = (x, z, h, lean, dirA) => {
      const segs = 7; let px = x, pz = z, py = CURB;
      for (let i = 0; i < segs; i++) {
        const t = (i + 1) / segs; const off = lean * t * t; const nx = x + Math.cos(dirA) * off, nz = z + Math.sin(dirA) * off, ny = CURB + h * t;
        const dx = nx - px, dy = ny - py, dz = nz - pz, L = Math.hypot(dx, dy, dz);
        const g = cyl(0.17 - t * 0.06, 0.2 - t * 0.06, L * 1.04, 7); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
        g.applyQuaternion(q); g.translate((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2); B.add(g, trunkM);
        px = nx; py = ny; pz = nz;
      }
      for (let k = 0; k < 8; k++) { // folhas: lâmina comprida caindo para fora
        const a = (k / 8) * Math.PI * 2 + rr(-0.2, 0.2); const fl = rr(2.6, 3.4);
        const g = new THREE.PlaneGeometry(0.75, fl, 1, 4); const p2 = g.attributes.position;
        for (let i = 0; i < p2.count; i++) { const v = (p2.getY(i) + fl / 2) / fl; p2.setX(i, p2.getX(i) * (1 - v * 0.75)); p2.setZ(i, -v * v * 1.6); }
        g.translate(0, fl / 2, 0); g.rotateX(-Math.PI / 2 + 0.35); g.rotateY(a); g.translate(px, py, pz); g.computeVertexNormals(); B.add(g, leafM);
      }
      for (let k = 0; k < 3; k++) { const a = k * 2.1; B.add(new THREE.SphereGeometry(0.13, 7, 5), cocoM, mat(px + Math.cos(a) * 0.2, py - 0.25, pz + Math.sin(a) * 0.2)); }
      W.addCentered(x, 0, z, 0.45, h, 0.45);
    };
    for (let z = z0 + 6; z < z1 - 4; z += rr(11, 17)) palm(rr(dry + 8, x1 - 3), z, rr(6.5, 9.5), rr(0.8, 2.2), rr(Math.PI * 0.7, Math.PI * 1.3)); // fileira de trás
    for (let z = z0 + 14; z < z1 - 10; z += rr(28, 40)) palm(rr(dry + 1, dry + 4), z, rr(7, 10), rr(1.6, 2.8), Math.PI + rr(-0.3, 0.3)); // alguns perto da água, inclinados para o mar

    // QUIOSQUES (casinhas de praia): base colorida, balcão, telhado de palha, bancos altos e cardápio
    const straw = new THREE.MeshLambertMaterial({ color: 0xc8a860 }); const wood = M.wood;
    const names = ['Quiosque do Zé', 'Água de Coco', 'Pastel da Praia', 'Açaí Baía'];
    let ki = 0;
    for (const kz of [z0 + 30, z0 + 85, z0 + 140, z0 + 195]) {
      if (kz > z1 - 10) break;
      const kx = x1 - 9, col = pick([0x2a8ad8, 0xe85a3a, 0x3ab87a, 0xf0c030, 0xe87ab0]);
      B.add(box(4.2, 2.4, 3.6), M.wall(col), mat(kx, CURB + 1.2, kz)); // corpo
      B.add(box(4.4, 0.12, 0.8), wood, mat(kx - 2.2, CURB + 1.15, kz)); // balcão virado para a areia
      B.add(box(0.1, 1.2, 3.0), M.darkTrim, mat(kx - 2.11, CURB + 1.85, kz)); // janela de atendimento
      const roof = new THREE.ConeGeometry(4.0, 1.8, 4, 1); roof.rotateY(Math.PI / 4); B.add(roof, straw, mat(kx, CURB + 3.3, kz));
      for (const sz of [-1.2, 0, 1.2]) { B.add(cyl(0.2, 0.2, 0.06, 10), M.wall(col), mat(kx - 3.0, CURB + 0.78, kz + sz)); B.add(cyl(0.04, 0.05, 0.75, 6), M.metalDark, mat(kx - 3.0, CURB + 0.38, kz + sz)); }
      B.add(box(0.06, 1.0, 0.8), M.wall(0x1a1a1a), mat(kx - 2.15, CURB + 2.6, kz + 1.4)); // cardápio
      W.addCentered(kx, 0, kz, 4.2, 2.6, 3.6);
      this.kiosks.push({ x: kx - 3.4, z: kz, name: names[ki++ % names.length] });
    }
    // POSTO DE SALVA-VIDAS
    { const lx = dry + 6, lz = cz; for (const [sx, sz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) B.add(box(0.12, 2.4, 0.12), wood, mat(lx + sx, CURB + 1.2, lz + sz));
      B.add(box(2.2, 0.12, 2.2), wood, mat(lx, CURB + 2.4, lz)); B.add(box(2.0, 1.4, 2.0), M.wall(0xd83a2a), mat(lx, CURB + 3.15, lz)); B.add(box(2.4, 0.15, 2.4), M.wall(0xf2f2f2), mat(lx, CURB + 3.9, lz));
      B.add(cyl(0.03, 0.03, 2.5, 5), M.metalDark, mat(lx, CURB + 5.1, lz)); B.add(box(0.03, 0.6, 0.9), M.wall(0xe83a2a), mat(lx, CURB + 6.0, lz + 0.45));
      W.addCentered(lx, 0, lz, 2.0, 3.9, 2.0); }
    // GUARDA-SÓIS, CANGAS e CADEIRAS
    const cols = [0xe84a3a, 0x2a8ad8, 0xf0c030, 0x3ab87a, 0xe87ab0, 0xff8a1a, 0xf2f2f2, 0x8a4ae8];
    for (let z = z0 + 8; z < z1 - 8; z += rr(9, 14)) {
      const ux = rr(dry + 2, dry + 14); if (Math.abs(z - cz) < 5 && Math.abs(ux - (dry + 6)) < 4) continue;
      const c1 = pick(cols), c2 = pick(cols);
      // guarda-sol listrado: dois cones alternando gomos
      B.add(cyl(0.03, 0.03, 2.4, 6), M.metalLight, mat(ux, CURB + 1.2, z, 0, 0.08));
      for (let s = 0; s < 8; s++) { const g = new THREE.ConeGeometry(1.5, 0.55, 2, 1, true, s * Math.PI / 4, Math.PI / 4); B.add(g, M.wall(s % 2 ? c1 : c2), mat(ux + 0.1, CURB + 2.45, z, 0, 0.08)); }
      this.umbrellas.push([ux, z]);
      // canga estampada no chão (duas faixas de cor)
      const ry = rr(-0.4, 0.4) + Math.PI / 2, kx = ux + rr(-1.4, -0.6), kzz = z + rr(-1.2, 1.2); const cg = pick(cols), cs = pick(cols);
      B.add(plane(1.0, 1.8, 1), M.wall(cg), mat(kx, CURB + 0.03, kzz, ry)); B.add(plane(1.02, 0.25, 1), M.wall(cs), mat(kx, CURB + 0.035, kzz, ry)); B.add(plane(0.16, 1.82, 1), M.wall(cs), mat(kx, CURB + 0.036, kzz, ry));
      this.cangas.push([kx, kzz, ry]);
      if (rand() < 0.6) { // cadeira de praia
        const cx2 = ux + rr(0.6, 1.4), cz2 = z + rr(-1, 1), cc = pick(cols);
        B.add(box(0.6, 0.05, 0.7), M.wall(cc), mat(cx2, CURB + 0.32, cz2)); B.add(box(0.6, 0.7, 0.05), M.wall(cc), mat(cx2 + 0.33, CURB + 0.6, cz2, Math.PI / 2, 0, -0.5));
        for (const sz of [-0.3, 0.3]) B.add(box(0.03, 0.32, 0.03), M.metalLight, mat(cx2, CURB + 0.16, cz2 + sz));
      }
      if (rand() < 0.3) B.add(cyl(0.2, 0.22, 0.4, 10), M.wall(pick([0x2a6ab8, 0xe84a3a, 0xf2f2f2])), mat(ux + rr(-1, 1), CURB + 0.2, z + rr(1.2, 1.8))); // caixa térmica
    }
    // placa da praia na entrada
    B.add(box(0.12, 2.6, 0.12), wood, mat(x1 - 12.5, CURB + 1.3, z0 - 2)); B.add(box(0.12, 2.6, 0.12), wood, mat(x1 - 7.5, CURB + 1.3, z0 - 2));
    B.add(box(5.4, 1.1, 0.12), M.wall(0x2a8ad8), mat(x1 - 10, CURB + 2.5, z0 - 2));
    this.signPos = [x1 - 10, CURB + 2.5, z0 - 2.08];
    B.flush(this.root);
    // as boias da área de banho
    const buoyM = new THREE.MeshLambertMaterial({ color: 0xff6a1a }); const bg = new THREE.SphereGeometry(0.25, 8, 6);
    this.buoys = []; for (let z = z0 + 10; z < z1 - 5; z += 10) { const m = new THREE.Mesh(bg, buoyM); m.position.set(BAY.x1 - 26, -0.75, z); this.root.add(m); this.buoys.push(m); }
    this.t = 0;
  }
  update(dt) { // ondinhas: a espuma vai e volta e as boias balançam
    this.t += dt; if (this.foam) { this.foam.position.x = this.foamX + Math.sin(this.t * 0.9) * 0.5; this.foam.material.opacity = 0.4 + Math.sin(this.t * 0.9 + 1) * 0.15; }
    for (let i = 0; i < this.buoys.length; i++) this.buoys[i].position.y = -0.75 + Math.sin(this.t * 1.4 + i) * 0.06;
  }
}
