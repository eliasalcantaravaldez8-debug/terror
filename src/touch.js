// CONTROLES DE TOQUE (celular / tablet). Aparecem sozinhos quando o aparelho é de toque (sem mouse);
// no PC não aparecem. Num PC com tela de toque, aparecem ao tocar na tela e somem ao usar mouse ou teclado.
// - direcional analógico (esquerda): andar / dirigir (acelerar, frear e virar) / pilotar
// - arrastar no resto da tela: girar a câmera · toque rápido: avançar diálogo
// - botões (direita e topo): ação (E), soco, atirar, mirar, pular / freio de mão, agachar, recarregar, trocar arma, celular, menu
import { WEAPON_ORDER } from './weapons.js';

export const TOUCH_DEVICE = typeof window !== 'undefined' && !!window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;

const CSS = `
#tc-layer{position:fixed;inset:0;z-index:12;display:none;touch-action:none;-webkit-user-select:none;user-select:none}
#tc-ui{position:fixed;inset:0;z-index:17;pointer-events:none;display:none;font-family:'Segoe UI',Arial,sans-serif}
#tc-ui .b{position:absolute;pointer-events:auto;touch-action:none;border-radius:50%;background:rgba(18,18,24,.55);border:2px solid rgba(255,255,255,.35);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:12px;font-weight:600;line-height:1.05;-webkit-user-select:none;user-select:none}
#tc-ui .b.on{background:rgba(224,160,80,.75);border-color:#ffd9a0}
#tc-ui .b.hot{box-shadow:0 0 0 3px rgba(224,160,80,.9);background:rgba(224,160,80,.45)}
#tc-ui .b.sq{border-radius:12px}
#tc-stick{position:absolute;left:4vw;bottom:5vh;width:150px;height:150px;border-radius:50%;background:rgba(18,18,24,.35);border:2px solid rgba(255,255,255,.3);pointer-events:none}
#tc-knob{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid #fff}
#tc-rot{position:fixed;inset:0;z-index:60;background:#000;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:'Segoe UI',Arial,sans-serif;font-size:18px;padding:24px}
body.touch #minimap{left:auto;right:10px;top:10px;bottom:auto;width:112px;height:112px}
body.touch #money{top:128px;right:12px;font-size:16px}
body.touch #stars{top:150px!important;right:12px!important}
body.touch #stats{top:auto!important;bottom:auto!important;top:64px!important;left:10px!important;transform:scale(.8);transform-origin:top left}
body.touch #objective{font-size:12px;max-width:52vw;padding:6px 10px;top:8px;left:8px}
body.touch #speedo{bottom:auto;top:8px;right:132px}
body.touch #speed{font-size:34px}
body.touch #prompt{bottom:auto;top:20%;font-size:14px}
body.touch #dialog{bottom:2%;width:min(720px,70vw)}
body.touch #fps{display:none!important}
body.touch #perf{display:none!important}
body.touch #toast{font-size:15px;letter-spacing:.06em;top:27%;width:56vw}
#tc-ui .b small{font-size:10px;opacity:.7}
body.touch #title .controls{display:none}
body:not(.touch) #tc-help{display:none}
#tc-help{margin-top:14px;font-size:14px;line-height:1.7;opacity:.9}
#tc-help b{color:#e0a050}
body.touch #title h1{font-size:min(64px,9vw)!important}
body.touch #weapon{bottom:auto!important;top:150px!important;right:12px!important;left:auto!important;font-size:13px!important}
body.touch #banner .t{font-size:26px!important}
body.touch #card-title{font-size:26px!important}
`;

export class TouchControls {
  constructor(G) {
    this.G = G; this.on = false; this.jx = 0; this.jy = 0; this.stickId = null; this.camId = null; this.fire = false; this.aim = false;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.layer = document.createElement('div'); this.layer.id = 'tc-layer'; document.body.appendChild(this.layer);
    this.ui = document.createElement('div'); this.ui.id = 'tc-ui'; document.body.appendChild(this.ui);
    this.stick = document.createElement('div'); this.stick.id = 'tc-stick'; this.knob = document.createElement('div'); this.knob.id = 'tc-knob'; this.stick.appendChild(this.knob); this.ui.appendChild(this.stick);
    this.rot = document.createElement('div'); this.rot.id = 'tc-rot'; this.rot.innerHTML = '<div style="font-size:54px">⟳</div><div>Gire o celular para a horizontal para jogar</div>'; document.body.appendChild(this.rot);
    // botões: [id, rótulo, posição css, tamanho, ação ao tocar, ao soltar]
    const B = (id, label, pos, size, down, up, cls = '') => { const b = document.createElement('div'); b.className = 'b ' + cls; b.id = 'tc-' + id; b.innerHTML = label; Object.assign(b.style, pos, { width: size + 'px', height: size + 'px' });
      b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); down && down(); }, { passive: false });
      const end = (e) => { e.preventDefault(); e.stopPropagation(); b.classList.remove('on'); up && up(); };
      b.addEventListener('touchend', end, { passive: false }); b.addEventListener('touchcancel', end, { passive: false });
      this.ui.appendChild(b); return b; };
    const hold = (code) => [() => { G._keys.add(code); G._pressed.add(code); }, () => G._keys.delete(code)];
    this.btn = {
      acao: B('acao', 'AÇÃO<br><small>E</small>', { right: '4vw', bottom: '30vh' }, 76, ...hold('KeyE')),
      soco: B('soco', 'SOCO', { right: 'calc(4vw + 88px)', bottom: '14vh' }, 64, ...hold('KeyF')),
      atirar: B('atirar', 'ATIRAR', { right: 'calc(4vw + 88px)', bottom: '14vh' }, 64, () => { this.fire = true; }, () => { this.fire = false; }),
      pular: B('pular', 'PULAR', { right: '4vw', bottom: '6vh' }, 70, ...hold('Space')),
      mirar: B('mirar', 'MIRAR', { right: 'calc(4vw + 88px)', bottom: 'calc(14vh + 76px)' }, 56, () => { this.aim = !this.aim; }, null),
      agachar: B('agachar', 'AGACHAR', { right: 'calc(4vw + 170px)', bottom: '6vh' }, 54, ...hold('KeyC')),
      recarregar: B('recarregar', 'RECAR-<br>REGAR', { right: 'calc(4vw + 170px)', bottom: 'calc(6vh + 64px)' }, 54, ...hold('KeyR')),
      arma: B('arma', 'TROCAR<br>ARMA', { right: 'calc(4vw + 170px)', bottom: 'calc(6vh + 128px)' }, 54, () => this.nextWeapon(), null),
      extra: B('extra', 'G', { right: '4vw', bottom: 'calc(30vh + 88px)' }, 56, ...hold('KeyG')),
      pulso: B('pulso', 'PULSO', { right: 'calc(4vw + 88px)', bottom: 'calc(14vh + 140px)' }, 54, ...hold('KeyQ')),
      celular: B('celular', '📱', { left: '50%', top: '8px', marginLeft: '-80px' }, 46, ...hold('KeyT'), 'sq'),
      menu: B('menu', '☰', { left: '50%', top: '8px', marginLeft: '-26px' }, 46, () => G.showPause && G.showPause(true), null, 'sq'),
      pularCena: B('pularCena', 'PULAR<br>CENA', { left: '50%', top: '8px', marginLeft: '28px' }, 52, ...hold('KeyX'), 'sq'),
    };
    // direcional + câmera na camada de baixo
    const L = this.layer; const rect = () => this.stick.getBoundingClientRect();
    L.addEventListener('touchstart', (e) => { e.preventDefault(); for (const t of e.changedTouches) {
      const r = rect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (this.stickId === null && t.clientX < window.innerWidth * 0.45 && t.clientY > window.innerHeight * 0.35 && Math.hypot(t.clientX - cx, t.clientY - cy) < 170) { this.stickId = t.identifier; this.moveStick(t, cx, cy); }
      else if (this.camId === null) { this.camId = t.identifier; this.cx = t.clientX; this.cy = t.clientY; this.ct = performance.now(); this.cmove = 0; }
    } }, { passive: false });
    L.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) {
      if (t.identifier === this.stickId) { const r = rect(); this.moveStick(t, r.left + r.width / 2, r.top + r.height / 2); }
      else if (t.identifier === this.camId) { const dx = t.clientX - this.cx, dy = t.clientY - this.cy; this.cx = t.clientX; this.cy = t.clientY; this.cmove += Math.abs(dx) + Math.abs(dy);
        if (G.cam && !G.switchAnim) G.cam.onMouse(dx * 1.5, dy * 1.5); }
    } }, { passive: false });
    const end = (e) => { e.preventDefault(); for (const t of e.changedTouches) {
      if (t.identifier === this.stickId) { this.stickId = null; this.jx = 0; this.jy = 0; this.knob.style.transform = ''; this.syncKeys(); }
      else if (t.identifier === this.camId) { this.camId = null; if (this.cmove < 12 && performance.now() - this.ct < 300 && G.story) G.story.advance = true; } // toque rápido = clique (avança diálogo)
    } };
    L.addEventListener('touchend', end, { passive: false }); L.addEventListener('touchcancel', end, { passive: false });
    // detecção: aparelho de toque já liga; PC com tela de toque liga ao tocar e desliga ao usar mouse/teclado
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.on) this.setOn(true); }, true);
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && this.on && !TOUCH_DEVICE && (Math.abs(e.movementX) + Math.abs(e.movementY)) > 2) this.setOn(false); }, true);
    window.addEventListener('keydown', () => { if (this.on && !TOUCH_DEVICE) this.setOn(false); }, true);
    // tela cheia e horizontal ao começar a jogar (no celular)
    document.addEventListener('click', (e) => { if (!this.on || !e.target || !e.target.closest || !e.target.closest('#title button, #btn-resume')) return;
      const d = document.documentElement; try { const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen && d.webkitRequestFullscreen(); if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (err) { /* sem tela cheia */ } }, true);
    // explicação dos controles de toque na tela inicial (no lugar da lista de teclas)
    { const ctl = document.querySelector('#title .controls'); if (ctl) { const h = document.createElement('div'); h.id = 'tc-help';
      h.innerHTML = '<b>Direcional</b> andar / dirigir (empurre até o fim para correr) · <b>Arraste a tela</b> girar a câmera · <b>Toque rápido</b> avançar diálogo<br><b>AÇÃO</b> falar, entrar no carro, comprar · <b>📱</b> celular (mapa e códigos) · <b>☰</b> menu, salvar e opções · jogue com o celular <b>na horizontal</b>';
      ctl.parentNode.insertBefore(h, ctl.nextSibling); } }
    if (TOUCH_DEVICE) this.setOn(true);
    setInterval(() => this.refresh(), 200);
  }
  setOn(v) { this.on = v; document.body.classList.toggle('touch', v); this.layer.style.display = v ? 'block' : 'none'; this.ui.style.display = v ? 'block' : 'none'; if (!v) { this.jx = this.jy = 0; this.fire = this.aim = false; this.syncKeys(); } this.refresh(); }
  moveStick(t, cx, cy) {
    const R = 60; let dx = t.clientX - cx, dy = t.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    this.knob.style.transform = `translate(${dx}px,${dy}px)`; this.jx = dx / R; this.jy = -dy / R; this.syncKeys();
  }
  // também aperta W/A/S/D (avião, binóculo e outros modos que leem teclas)
  syncKeys() { const K = this.G._keys; if (!K) return; const set = (c, v) => (v ? K.add(c) : K.delete(c));
    set('KeyW', this.jy > 0.4); set('KeyS', this.jy < -0.4); set('KeyA', this.jx < -0.4); set('KeyD', this.jx > 0.4); }
  // a pé: direção analógica; no limite, corre
  applyFoot(input) { if (!this.on) return; const m = Math.hypot(this.jx, this.jy); if (m < 0.12) return; input.x = this.jx; input.z = this.jy; if (m > 0.92) input.run = true; }
  // carro: cima acelera, baixo freia/ré, lados viram
  applyCar(input) { if (!this.on || this.stickId === null) return; input.steer = -this.jx * Math.min(1, Math.abs(this.jx) * 1.3); input.throttle = Math.max(0, this.jy) > 0.15 ? Math.min(1, this.jy * 1.2) : 0; input.brake = this.jy < -0.2 ? Math.min(1, -this.jy * 1.2) : 0; }
  nextWeapon() { const W = this.G.weapons; if (!W) return; const ids = WEAPON_ORDER.filter((id) => id === 'mao' || this.G.freeWeapons || (W.inv[id] && W.inv[id].owned)); const i = ids.indexOf(W.current); W.equip(ids[(i + 1) % ids.length]); }
  // mostra só os botões que fazem sentido agora
  refresh() {
    const G = this.G; if (!this.on) { this.rot.style.display = 'none'; return; }
    this.rot.style.display = window.innerHeight > window.innerWidth * 1.05 ? 'flex' : 'none';
    const started = !!(G.state && document.getElementById('title') && document.getElementById('title').style.display === 'none');
    const cut = !!(G.story && G.story.cut), P = G.player, car = !!G.car, foot = P && P.mode === 'foot' && !car;
    const dlg = document.getElementById('dialog'); const talking = dlg && dlg.style.display === 'block';
    const show = (k, v) => { const b = this.btn[k]; if (b) b.style.display = v ? 'flex' : 'none'; };
    const play = started && !cut && !talking;
    this.layer.style.display = started ? 'block' : 'none';
    this.stick.style.display = play ? 'block' : 'none';
    const armed = G.weapons && G.weapons.current && G.weapons.current !== 'mao';
    show('acao', play); show('pular', play); show('celular', started && !cut); show('menu', started); show('pularCena', started && cut);
    show('soco', play && foot && !armed); show('atirar', play && foot && armed); show('mirar', play && foot && armed); show('recarregar', play && foot && armed);
    show('agachar', play && foot); show('arma', play && foot); show('pulso', play && foot && G.state && G.state.char === 'ryan');
    const pr = document.getElementById('prompt'); const ptxt = pr && pr.style.display !== 'none' ? pr.textContent : '';
    show('extra', play && /\[G\]/.test(ptxt)); this.btn.acao.classList.toggle('hot', /\[E\]/.test(ptxt));
    this.btn.pular.innerHTML = car ? 'FREIO DE<br>MÃO' : 'PULAR';
    this.btn.mirar.classList.toggle('on', this.aim);
    if (!play) { this.fire = false; if (this.stickId !== null) { this.stickId = null; this.jx = this.jy = 0; this.knob.style.transform = ''; this.syncKeys(); } }
  }
}
