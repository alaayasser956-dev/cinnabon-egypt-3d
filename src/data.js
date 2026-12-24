// Products and prices read from cinnabon.store/en on 24 December 2026, in EGP.
export const CREAM = '#fff3dc', CARAMEL = '#c98740', MAKARA = '#4e1a06', CHOC = '#2a100a';

export const FLAVOURS = {
  classic: { price: 139, frost: CREAM, fill: MAKARA, syrup: false, pecans: false, ground: '#65cbc9' },
  choco: { price: 159, frost: CREAM, fill: CHOC, syrup: true, pecans: false, ground: '#3d1a10' },
  caramel: { price: 159, frost: CARAMEL, fill: MAKARA, syrup: false, pecans: false, ground: '#f6c667' },
  pecan: { price: 189, frost: CARAMEL, fill: MAKARA, syrup: false, pecans: true, ground: '#7a3413' },
  chocopecan: { price: 189, frost: CREAM, fill: CHOC, syrup: true, pecans: true, ground: '#051d49' },
};
export const ORDER = Object.keys(FLAVOURS);

// [pack price, price of the same rolls bought singly on the store]
export const PACKS = {
  classic: { 2: [225, 278], 4: [425, 556], 6: [595, 834] },
  choco: { 2: [275, 318], 4: [530, 636], 6: [770, 954] },
  caramel: { 2: [275, 318], 4: [530, 636], 6: [770, 954] },
  pecan: { 2: [340, 378], 4: [660, 756], 6: [960, 1134] },
  chocopecan: { 2: [340, 378], 4: [660, 756], 6: [960, 1134] },
  mixed: { 2: [299, 348], 4: [499, 626], 6: [740, 974] },
};
export const MIXED = {
  2: ['pecan', 'classic'],
  4: ['classic', 'choco', 'pecan', 'classic'],
  6: ['classic', 'pecan', 'choco', 'caramel', 'chocopecan', 'classic'],
};

export const DRINKS = {
  hotchoc: { price: 105, cup: 'hot', color: '#4a2212' },
  makara: { price: 95, cup: 'hot', color: '#b5794a' },
  rolllatte: { price: 105, cup: 'hot', color: '#c99867' },
  mocha: { price: 100, cup: 'hot', color: '#6d3c22' },
  americano: { price: 70, cup: 'hot', color: '#241009' },
  chcaramel: { price: 110, cup: 'cold', color: '#d6a066', sauce: '#a85d17' },
  chstraw: { price: 110, cup: 'cold', color: '#ea8f9b', sauce: '#b3162b' },
  chcapp: { price: 110, cup: 'cold', color: '#b98a63', sauce: '#a85d17' },
  chcookies: { price: 110, cup: 'cold', color: '#b3a79f', sauce: '#2a100a' },
  icedchoc: { price: 100, cup: 'cold', color: '#5f3320', sauce: '#2a100a' },
};

export const MINI = { classic: 99 }, BITES = { classic: 95 };
// from cinnabon.store/en/content/1-delivery, read on 24 December 2026
export const DELIVERY = 58, AREAS = ['cairo', 'giza', 'october', 'maadi', 'alex', 'mansoura', 'portsaid'];

// Cinnabon Egypt's own product pictures, as linked from cinnabon.store on 24 December 2026
const PHOTOS = {
  'roll:classic': '408 cinnabon-classic-roll', 'roll:choco': '409 chocobon', 'roll:caramel': '380 caramel-roll', 'roll:pecan': '388 caramel-pecanbon-roll', 'roll:chocopecan': '386 choco-pecanbon',
  'mini:classic': '407 minibon-classic', 'bites:classic': '32 classic-bites-4-pcs',
  'box:2:classic': '73 cinnabon-classic-2pk', 'box:4:classic': '72 cinnabon-classic-4pk', 'box:6:classic': '121 cinnabon-classic-6pk',
  'box:2:choco': '71 cinnabon-chocobon-2pk', 'box:4:choco': '70 cinnabon-chocobon-4pk', 'box:6:choco': '120 cinnabon-chocobon-6pk',
  'box:2:caramel': '139 cinnabon-classic-2pk', 'box:4:caramel': '141 cinnabon-classic-4pk', 'box:6:caramel': '123 cinnabon-caramel-6pk',
  'box:2:pecan': '69 cinnabon-caramel-pecanbon-2pk', 'box:4:pecan': '68 cinnabon-caramel-pecanbon-4pk', 'box:6:pecan': '119 cinnabon-caramel-pecanbon-6pk',
  'box:2:chocopecan': '131 cinnabon-caramel-pecanbon-2pk', 'box:4:chocopecan': '133 cinnabon-caramel-pecanbon-4pk', 'box:6:chocopecan': '122 cinnabon-choco-pecanbon-6pk',
  'box:2:mixed': '410 cinnabon-combo-pack-4pk', 'box:4:mixed': '67 cinnabon-combo-pack-4pk', 'box:6:mixed': '125 combo-nuts-6pk',
  'drink:hotchoc': '366 signature-hot-chocolate', 'drink:makara': '359 makara-latte', 'drink:rolllatte': '368 cinnamon-roll-latte', 'drink:mocha': '364 mocha', 'drink:americano': '361 americano',
  'drink:chcaramel': '462 chillatta-caramel-banana', 'drink:chstraw': '356 chillatta-strawberry', 'drink:chcapp': '42 chillattas-cappuccino', 'drink:chcookies': '357 chillatta-cookies-cream', 'drink:icedchoc': '358 signature-iced-chocolate',
};
export const photo = (id) => { const [n, slug] = PHOTOS[id].split(' '); return `https://cinnabon.store/${n}-home_default/${slug}.jpg`; };
