// Personagens da história e tipos de NPC (aparência). Edite aqui para ajustar a história.
import { rand, pick, rr } from './textures.js';

// Elenco da história (aparência). Os diálogos ficam nas missões (missions_ethan.js / missions_ryan.js).
const ETHAN_SKIN = 0xd09a74, ETHAN_HAIR = 0x2a1c12;
export const CHARACTERS = {
  ethan: { name: 'Ethan Cross', look: { skin: ETHAN_SKIN, hair: ETHAN_HAIR, shirt: 0x4a5560, jacket: 0x4a4038, pants: 0x34425e, shoes: 0x3a2a1e, hairStyle: 'short', height: 1.0, build: 1.0 } },
  ethanPrison: { name: 'Ethan Cross', look: { skin: ETHAN_SKIN, hair: ETHAN_HAIR, shirt: 0xe0661a, pants: 0xd85e16, shoes: 0xe8e8e8, longSleeve: false, jacket: null, // uniforme laranja da penitenciária
    hairStyle: 'short', beard: true, height: 1.0, build: 1.02 } },
  ethanYoung: { name: 'Ethan', look: { skin: ETHAN_SKIN, hair: ETHAN_HAIR, shirt: 0x8a2a2a, pants: 0x2a2f3a, shoes: 0xe0e0e0, hairStyle: 'short', hat: 'cap', hatColor: 0x1a1a1a, height: 1.0, build: 0.97 } },
  ryan: { name: 'Ryan Cole', look: { skin: 0xb07856, hair: 0x18120c, shirt: 0xe8e2d6, jacket: 0x5a3b26, pants: 0x1f2430, shoes: 0x141414, hairStyle: 'short', beard: true, height: 1.03, build: 1.08 } },
  ryanYoung: { name: 'Ryan', look: { skin: 0xb07856, hair: 0x18120c, shirt: 0x2a4a7a, pants: 0x2a2a2a, shoes: 0x141414, hairStyle: 'short', height: 1.03, build: 1.02 } },
  victor: { name: 'Victor Kane', look: { skin: 0xc8946c, hair: 0x101010, shirt: 0xf0f0f0, jacket: 0x1a1a1e, pants: 0x1a1a1e, shoes: 0x0a0a0a, tie: 0x6a1010, hairStyle: 'short', beard: true, height: 1.04, build: 1.1, longSleeve: true } },
  blake: { name: 'Blake Morrison', look: { skin: 0xe0b090, hair: 0x6a4a2a, shirt: 0x3a3a3a, jacket: 0x2a3a2a, pants: 0x2a2a2a, shoes: 0x1a1a1a, hairStyle: 'short', height: 1.0, build: 1.05 } },
  lucas: { name: 'Lucas', look: { skin: 0xe8c0a0, hair: 0x3a2a1a, shirt: 0x2a3d6a, pants: 0x1c2638, shoes: 0x111111, hairStyle: 'short', height: 0.99, build: 0.98, longSleeve: true, badge: true } },
  fernando: { name: 'Fernando del Costa', look: { skin: 0xd8a882, hair: 0x2a1a10, shirt: 0xe8e8e0, pants: 0x3a3a4a, shoes: 0x2a2a2a, hairStyle: 'short', beard: true, height: 1.0, build: 1.0 } },
  brother: { name: '???', look: { skin: ETHAN_SKIN, hair: ETHAN_HAIR, shirt: 0x2a2a2a, jacket: 0x101012, pants: 0x1a1a1a, shoes: 0x0a0a0a, hairStyle: 'short', height: 1.01, build: 1.0 } },
  reed: { name: 'Detective Marcus Reed', look: { skin: 0x8a5a3c, hair: 0x5a5a5a, shirt: 0xd8d4c8, jacket: 0x6a5a40, pants: 0x3a3428, shoes: 0x2a1a10, tie: 0x2a2a4a, hairStyle: 'short', beard: true, height: 1.02, build: 1.08, longSleeve: true } },
  investigator: { name: 'Investigador', look: { skin: 0x9a6a4a, hair: 0x2a2a2a, shirt: 0xd0ccc0, jacket: 0x3a3a3a, pants: 0x2a2a2a, shoes: 0x1a1a1a, hairStyle: 'short', height: 1.0, build: 1.05, longSleeve: true } },
  driver: { name: 'Motorista', look: { skin: 0x6a4a34, hair: 0x101010, shirt: 0xf0f0f0, jacket: 0x101010, pants: 0x101010, shoes: 0x050505, tie: 0x101010, hairStyle: 'bald', height: 1.02, build: 1.1, longSleeve: true } },
  mystery: { name: 'Pessoa misteriosa', look: { skin: 0x7a5a44, hair: 0x101010, shirt: 0x141416, pants: 0x121214, shoes: 0x0a0a0a, hat: 'hood', hatColor: 0x121214, hairStyle: 'bald', height: 0.98, build: 0.95, longSleeve: true } },
};
// grupos
export function allyGuardLook() { return { ...randomPedestrian(), female: false, skirt: null, shirt: 0x1a1a1a, jacket: 0x22252a, pants: 0x1a1a1a, shoes: 0x0a0a0a, hat: null, hairStyle: 'short', build: rr(1.05, 1.15), height: rr(1, 1.05), longSleeve: true }; }
export function rivalLook() { return { ...randomPedestrian(), female: false, skirt: null, shirt: pick([0x7a1a1a, 0x5a1010, 0x8a2a1a]), jacket: rand() < 0.5 ? 0x1a1a1a : null, pants: pick([0x1a1a1a, 0x2a2a3a]), hat: rand() < 0.4 ? 'cap' : null, hatColor: 0x7a1010, hairStyle: 'short', build: rr(1, 1.12) }; }
export function mansionGuardLook() { return { ...randomPedestrian(), female: false, skirt: null, shirt: 0xe8e8e8, jacket: 0x14161a, pants: 0x14161a, shoes: 0x050505, tie: 0x14161a, hairStyle: pick(['short', 'bald']), hat: null, build: rr(1.08, 1.18), height: rr(1, 1.06), longSleeve: true }; }
export function corruptCopLook() { return { ...policeLook() }; }

const SKINS = [0xf1c6a5, 0xe0ac86, 0xc68a64, 0xa8714f, 0x8a5a3c, 0x5e3b26, 0xd9a582];
const HAIRS = [0x1a1410, 0x2b1d14, 0x4a3020, 0x7a5a30, 0xb08850, 0x606060, 0x1a1a1a];
const SHIRTS = [0xb83a3a, 0x3a6ab8, 0x3a8a5a, 0xe0e0e0, 0x2a2a2a, 0xd8a030, 0x7a4aa0, 0x4a8a9a, 0xc06a8a, 0x8a6a4a];
const PANTS = [0x2c3e50, 0x1c1c1c, 0x4a4030, 0x3a4a6a, 0x5a5a5a, 0x6a5040, 0x2a3a2a];

// estilos de roupa: cada pedestre sorteia um, assim a rua tem gente de terno, de academia, de praia, skatista etc.
const STYLES = ['casual', 'casual', 'casual', 'social', 'esporte', 'praia', 'urbano', 'urbano', 'estudante', 'idoso', 'trabalhador'];
const BRIGHT = [0xe8452c, 0x2c8ae8, 0x2cc86a, 0xf0c020, 0xe85ab0, 0x1ac0c0, 0xff8a1a, 0x8a4ae8, 0xf2f2f2, 0x161616];
export function randomPedestrian(style = pick(STYLES)) {
  const female = rand() < 0.5;
  const skirt = female && rand() < 0.4 ? pick(['short', 'long']) : null;
  const L = {
    female, skirt, skirtColor: pick([0x2a2a3a, 0x8a2a3a, 0x3a5a8a, 0x1a1a1a, 0x6a4a7a, 0xc8a070]), lips: pick([0xa83a4a, 0x8a3a3a, 0xc85a6a, 0x9a4a40]), earrings: female && rand() < 0.5,
    eyes: pick([0x4a3020, 0x2a1a10, 0x3a6a8a, 0x4a6a3a, 0x6a4a2a]),
    skin: pick(SKINS), hair: pick(HAIRS), shirt: pick(SHIRTS), pants: pick(PANTS), shoes: pick([0x1a1a1a, 0x4a3020, 0xe0e0e0, 0x3a3a5a]),
    jacket: rand() < 0.3 ? pick([0x2a2a2a, 0x4a3a2a, 0x2a3a5a, 0x6a2a2a]) : null,
    hairStyle: female ? pick(['long', 'bun', 'long', 'ponytail', 'bob']) : pick(['short', 'short', 'bald']),
    beard: !female && rand() < 0.25, hat: rand() < 0.1 ? 'cap' : null, hatColor: pick([0xaa2222, 0x2244aa, 0x222222]),
    height: female ? rr(0.92, 0.99) : rr(0.97, 1.06), build: female ? rr(0.88, 0.95) : rr(0.95, 1.12), longSleeve: rand() < 0.4,
    glasses: rand() < 0.12 ? pick([0x111111, 0x1a1a1a, 0x3a2a1a]) : null, style,
  };
  if (style === 'social') { // terno, camisa clara e às vezes gravata
    Object.assign(L, { jacket: pick([0x1a1a22, 0x2a2a34, 0x3a3a40, 0x2a2018]), shirt: pick([0xf2f2f2, 0xd8e4f0, 0xf0e8d8]), pants: pick([0x1a1a22, 0x2a2a34]), shoes: pick([0x111111, 0x3a2414]), longSleeve: true, hat: null, tie: !female && rand() < 0.7 ? pick([0x6a1a1a, 0x1a2a5a, 0x222222]) : null, skirt: female && rand() < 0.5 ? 'short' : null });
    L.skirtColor = L.pants;
  } else if (style === 'esporte') { // academia/corrida: regata, bermuda, tênis
    Object.assign(L, { shirt: pick(BRIGHT), tank: rand() < 0.6, shorts: true, skirt: null, jacket: null, longSleeve: false, pants: pick([0x161616, 0x2a2a3a, 0x3a3a3a]), shoes: pick([0xf2f2f2, 0xe8452c, 0x2c8ae8, 0x161616]), socks: 0xf2f2f2, hat: rand() < 0.3 ? 'cap' : null, hatColor: pick(BRIGHT), hairStyle: female ? 'ponytail' : L.hairStyle });
  } else if (style === 'praia') { // camiseta solta, bermuda colorida, chinelo e óculos escuros
    Object.assign(L, { shirt: pick([0xf2f2f2, 0x7ad0e8, 0xf0d070, 0xe88a6a, 0x9ae07a]), tank: rand() < 0.5, shorts: true, skirt: null, jacket: null, longSleeve: false, pants: pick([0x2c8ae8, 0xe85a2c, 0x2cc8a0, 0xf0c020, 0xc8b08a]), shoes: pick([0x2a2a2a, 0x1a6ac8, 0xe8e0c8]), glasses: 0x0a0a0a, hat: rand() < 0.25 ? 'cap' : null, hatColor: 0xf2f2f2 });
  } else if (style === 'urbano') { // streetwear: moletom, boné ou gorro, tênis chamativo
    Object.assign(L, { shirt: pick([0x161616, 0xf2f2f2, 0x8a1a1a, 0x2a3a2a, 0x5a5a5a]), stripe: rand() < 0.5 ? pick(BRIGHT) : null, jacket: rand() < 0.35 ? pick([0x161616, 0x3a4a2a, 0x8a1a1a]) : null, longSleeve: true, pants: pick([0x161616, 0x2c3e50, 0x4a4a4a, 0x3a4a2a]), shoes: pick([0xf2f2f2, 0xe8452c, 0x161616, 0xf0c020]), hat: pick(['cap', 'beanie', null]), hatColor: pick([0x161616, 0xf2f2f2, 0x8a1a1a, 0x2244aa]), skirt: null });
  } else if (style === 'estudante') { // mochila nas costas
    Object.assign(L, { backpack: pick([0x1a1a1a, 0x2a4a8a, 0x8a1a2a, 0x2a6a3a, 0xc8801a]), shirt: pick(SHIRTS.concat(BRIGHT)), stripe: rand() < 0.3 ? 0xf2f2f2 : null, height: L.height * 0.97, glasses: rand() < 0.25 ? 0x111111 : null });
  } else if (style === 'idoso') { // cabelo grisalho, cardigã, roupas sóbrias
    Object.assign(L, { hair: pick([0xb8b8b8, 0xd8d8d8, 0x8a8a8a]), jacket: rand() < 0.6 ? pick([0x6a5a4a, 0x4a5a6a, 0x7a6a5a, 0x5a3a3a]) : null, pants: pick([0x5a5040, 0x4a4a4a, 0x3a3a48]), shoes: pick([0x3a2414, 0x1a1a1a]), longSleeve: true, glasses: rand() < 0.6 ? 0x3a2a1a : null, hairStyle: female ? pick(['bun', 'bob']) : pick(['short', 'bald']), build: L.build * 1.03, height: L.height * 0.97, hat: !female && rand() < 0.2 ? 'beanie' : null, hatColor: 0x4a4a4a });
  } else if (style === 'trabalhador') { // macacão/colete de trabalho com faixa refletiva
    const vest = pick([0xf08a1a, 0xe8d020, 0x2a5a9a]);
    Object.assign(L, { shirt: vest, stripe: 0xd8d8d0, pants: pick([0x2a3a5a, 0x3a3a3a, 0x4a4030]), shoes: 0x3a2414, jacket: null, skirt: null, longSleeve: rand() < 0.5, hat: rand() < 0.4 ? 'cap' : null, hatColor: vest });
  }
  return L;
}
export function shopkeeperLook() {
  return { ...randomPedestrian(), shirt: pick([0xc0392b, 0x2471a3, 0x1e8449, 0xd68910]), jacket: null, tie: rand() < 0.3 ? 0x222222 : null, longSleeve: true };
}
export function policeLook() {
  return { skin: pick(SKINS), hair: pick(HAIRS), shirt: 0x2a3d6a, pants: 0x1c2638, shoes: 0x111111, hat: 'police', badge: true, hairStyle: 'short', height: rr(0.98, 1.05), build: rr(1.0, 1.12), longSleeve: true };
}
export const SHOP_LINES = [
  'Bem-vindo! Posso ajudar em alguma coisa?',
  'Fique à vontade para dar uma olhada.',
  'Está tudo tão estranho na cidade ultimamente...',
  'Fechamos às dez. Depois disso, ninguém anda por aí.',
  'Você não é daqui do bairro, é?',
];
export const PED_LINES = ['Boa noite.', 'Com licença.', 'Hm?', 'Não tenho tempo agora.', 'Cuidado por onde anda.', 'Dizem que algo estranho acontece na praça à noite...'];
export const POLICE_LINES = ['Circulando, cidadão.', 'Tudo certo por aqui?', 'Não vá dirigir em alta velocidade, hein.'];
