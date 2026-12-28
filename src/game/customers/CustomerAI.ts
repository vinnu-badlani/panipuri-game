import type { Customer, CustomerType, Look, Mood } from '../types.ts';
import { generateOrder, pick, type Rng } from '../mechanics/OrderSystem.ts';

interface TypeInfo {
  label: string;
  /** Multiplies the time the customer will wait. */
  patience: number;
  weight: (d: number) => number;
  names: string[];
  hello: string[];
  happy: string[];
  wrong: string[];
  leave: string[];
}

export const CUSTOMER_TYPES: Record<CustomerType, TypeInfo> = {
  regular: {
    label: 'Regular', patience: 1, weight: () => 4,
    names: ['Sharma ji', 'Priya', 'Aman', 'Meena aunty', 'Rohit'],
    hello: ['Bhaiya, ek plate lagana!', 'Jaldi se khila do!', 'Aaj toh pani puri banti hai.'],
    happy: ['Wah bhaiya, maza aa gaya!', 'Ek plate aur kal!', 'Perfect!'],
    wrong: ['Yeh maine nahi maanga…', 'Arre bhaiya, galat hai!'],
    leave: ['Rehne do, ghar pe kha lunga.', 'Bahut late ho gaya!'],
  },
  impatient: {
    label: 'In a hurry', patience: 0.62, weight: (d) => 0.6 + d * 2.4,
    names: ['Late-Latif Lalit', 'Metro Mohan', 'Deadline Divya'],
    hello: ['Jaldi jaldi! Meri metro nikal jayegi!', 'Do minute hai bas!', 'Bhaiya, fast forward!'],
    happy: ['Superfast! Chalo bye!', 'Isko kehte hain speed!'],
    wrong: ['Time waste!', 'Itna time nahi hai mere paas!'],
    leave: ['Meri metro gayi!', 'Bas, main chala!'],
  },
  foodie: {
    label: 'Foodie', patience: 1.05, weight: (d) => 0.8 + d,
    names: ['Chatori Chitra', 'Foodie Faizan', 'Vlogger Vicky'],
    hello: ['Is stall ka review likhna hai.', 'Sabne bola yahan best milta hai!', 'Perfect banana, tip pakki!'],
    happy: ['Paanch star! Tip rakh lo!', 'Crunch, masala, pani… uff!'],
    wrong: ['Ek star review pakka.', 'Taste ka balance bigad gaya!'],
    leave: ['Review: service slow.', 'Follow nahi karunga!'],
  },
  confused: {
    label: 'Confused', patience: 1.15, weight: (d) => (d < 0.25 ? 0 : 1.5),
    names: ['Confused Kabir', 'Soch-mein Sonal', 'Shayad Shyam'],
    hello: ['Umm… yeh. Nahi, woh. Haan yeh!', 'Shayad yeh wala… pakka? Shayad.'],
    happy: ['Yahi chahiye tha! Shayad!', 'Sahi decision liya maine!'],
    wrong: ['Maine yeh bola tha? Nahi na?', 'Ab main aur confuse ho gaya.'],
    leave: ['Main yahan kyun aaya tha?', 'Samosa hi kha leta hoon.'],
  },
  vip: {
    label: 'VIP', patience: 1.35, weight: (d) => (d < 0.35 ? 0 : 1.1),
    names: ['Seth Dhaniram', 'Madam Moneywala', 'Minister ji'],
    hello: ['Paisa koi problem nahi. Taste chahiye.', 'Meri gaadi double-parked hai. Shuru karo.'],
    happy: ['Shabash! Yeh lo inaam!', 'Poora stall khareed lun kya?'],
    wrong: ['Jaante ho main kaun hoon?', 'Yeh kya mazaak hai?'],
    leave: ['Driver, gaadi nikaalo!', 'Main paanch-star ja raha hoon.'],
  },
  funny: {
    label: 'Joker', patience: 1, weight: () => 1.3,
    names: ['Mazakiya Manoj', 'Comedy Kamla', 'PJ Pankaj'],
    hello: ['Doctor ne pani zyada peene ko bola hai!', 'Diet kal se. Pakka kal se.', 'Sukhi puri free hai na? Main paanch lunga!'],
    happy: ['Aankh se pani, dil se wah!', 'Meri diet ne resign kar diya!'],
    wrong: ['Yeh puri hai ya prank?', 'Camera kahan hai? Prank hai na?'],
    leave: ['Itne mein toh main khud stall khol leta!', 'Bhookh bhi thak ke so gayi.'],
  },
};

const SKINS = ['#8d5524', '#a8693a', '#c68642', '#b5763f', '#d99a5e'];
const TOPS = ['#e23d6d', '#1c8c8c', '#f08a24', '#3f63c9', '#7bb342', '#f2c230', '#c23b2e'];
const ACCENTS = ['#ffd54a', '#ffffff', '#ff7a59', '#7ee0d0'];

const WOMEN = new Set(['Priya', 'Meena aunty', 'Deadline Divya', 'Chatori Chitra', 'Soch-mein Sonal', 'Madam Moneywala', 'Comedy Kamla']);

/** `name` keeps the character's look in step with who they are. */
export function makeLook(type: CustomerType, r: Rng = Math.random, name = ''): Look {
  const base: Look = {
    skin: pick(r, SKINS), hair: pick(r, ['#1d1412', '#2b1a14', '#3a2219']),
    hairStyle: pick(r, ['short', 'bun', 'long', 'turban', 'spiky'] as const),
    top: pick(r, TOPS), accent: pick(r, ACCENTS),
    outfit: pick(r, ['kurta', 'shirt', 'saree'] as const),
    moustache: false, glasses: r() < 0.25 ? 'round' : 'none', scale: 0.96 + r() * 0.1,
  };
  if (type === 'impatient') Object.assign(base, { outfit: 'shirt', top: '#f4f0e6', accent: '#d8332b', hairStyle: pick(r, ['short', 'long'] as const), glasses: 'round' });
  if (type === 'foodie') Object.assign(base, { outfit: 'hoodie', top: '#f08a24', hairStyle: 'cap', scale: 1.08 });
  if (type === 'confused') Object.assign(base, { hairStyle: 'spiky', glasses: 'round', outfit: 'hoodie', top: '#6fb7c9' });
  if (type === 'vip') Object.assign(base, { outfit: 'suit', top: '#5b1230', accent: '#ffc933', glasses: 'shades', hairStyle: pick(r, ['bald', 'bun', 'turban'] as const), scale: 1.1 });
  if (type === 'funny') Object.assign(base, { hairStyle: pick(r, ['bald', 'spiky'] as const), top: '#f2c230', accent: '#e23d6d', outfit: 'kurta', moustache: true });
  const feminine = WOMEN.has(name);
  if (feminine) base.hairStyle = pick(r, ['bun', 'long'] as const);
  else if (base.hairStyle === 'bun' || base.hairStyle === 'long') base.hairStyle = 'short';
  if (base.outfit === 'saree' && !feminine) base.outfit = 'kurta';
  if (feminine) base.moustache = false;
  else if (type !== 'funny') base.moustache = base.hairStyle === 'turban' || r() < 0.4;
  return base;
}

export function chooseType(difficulty: number, last: CustomerType | null, r: Rng = Math.random): CustomerType {
  const entries = (Object.keys(CUSTOMER_TYPES) as CustomerType[]).map(
    (t) => [t, CUSTOMER_TYPES[t].weight(difficulty) * (t === last && t !== 'regular' ? 0.15 : 1)] as const,
  );
  let n = r() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [t, w] of entries) if ((n -= w) <= 0) return t;
  return 'regular';
}

export function createCustomer(
  id: number, difficulty: number, patienceFactor: number, maxPuris: number,
  last: Customer | null, r: Rng = Math.random,
): Customer {
  let type = chooseType(difficulty, last?.type ?? null, r);
  if (maxPuris < 3 && type === 'vip') type = 'foodie';
  const info = CUSTOMER_TYPES[type];
  const order = generateOrder(difficulty, type, r, maxPuris);
  const name = pick(r, info.names.filter((n) => n !== last?.name));
  return {
    id, type, name, look: makeLook(type, r, name), order, state: 'waiting', line: pick(r, info.hello),
    maxPatience: (11 + order.items.length * 7.5 + order.fillings.length * 1.5) * info.patience * patienceFactor,
    hadMistake: false, hasChangedMind: false,
  };
}

export const moodFor = (patience: number): Mood => (patience > 0.55 ? 'happy' : patience > 0.27 ? 'neutral' : 'angry');

/** People further back in the queue lose patience more slowly than the one being served. */
export const patienceDrain = (customer: Customer, dt: number, isFront: boolean) =>
  (dt / customer.maxPatience) * (isFront ? 1 : 0.3);

export const shouldChangeMind = (c: Customer, patience: number, puriInHandHasPani: boolean) =>
  c.type === 'confused' && !c.hasChangedMind && patience < 0.72 &&
  // With one puri left, never pull the rug after the pani has gone in.
  (c.order.items.filter((i) => !i.done).length > 1 || !puriInHandHasPani);
