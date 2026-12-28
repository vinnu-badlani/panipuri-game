export type Filling = 'aloo' | 'chana' | 'pyaaz' | 'sprouts';
export type Pani = 'teekha' | 'meetha' | 'hing';
export type Extra = 'chutney' | 'sev';
export type Ingredient = Filling | Pani | Extra;

export interface PuriBuild {
  /** Changes every time a new puri is picked, so animations can tell puris apart. */
  id: number;
  stage: 'empty' | 'whole' | 'cracked';
  fillings: Filling[];
  pani: Pani | null;
  chutney: boolean;
  sev: boolean;
}

export interface OrderItem {
  pani: Pani;
  chutney: boolean;
  sev: boolean;
  done: boolean;
}

export interface Order {
  /** One filling preference for the whole plate. */
  fillings: Filling[];
  items: OrderItem[];
}

export type CustomerType = 'regular' | 'impatient' | 'foodie' | 'confused' | 'vip' | 'funny';
export type Mood = 'happy' | 'neutral' | 'angry';

export interface Look {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'bun' | 'long' | 'turban' | 'bald' | 'cap' | 'spiky';
  top: string;
  accent: string;
  outfit: 'kurta' | 'shirt' | 'saree' | 'hoodie' | 'suit';
  moustache: boolean;
  glasses: 'none' | 'round' | 'shades';
  scale: number;
}

export interface Customer {
  id: number;
  type: CustomerType;
  name: string;
  look: Look;
  order: Order;
  state: 'waiting' | 'happyLeave' | 'angryLeave';
  line: string;
  maxPatience: number;
  hadMistake: boolean;
  hasChangedMind: boolean;
}

export type ModeId = 'classic' | 'rush' | 'king' | 'practice' | 'mela' | 'zen';
export type ChallengeId = 'noMistakes' | 'perfectPuris' | 'speedFive' | 'comboTen';
export type Phase = 'menu' | 'countdown' | 'playing' | 'paused' | 'over';

export interface RoundStats {
  score: number;
  coins: number;
  served: number;
  perfect: number;
  wrong: number;
  lost: number;
  perfectPuris: number;
  bestCombo: number;
}
