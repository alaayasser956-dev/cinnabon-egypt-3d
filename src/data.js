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
