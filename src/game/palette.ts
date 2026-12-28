import type { Ingredient } from './types.ts';

export interface IngredientInfo { label: string; hint: string; color: string; dark: string; key: string }
/** One source of colour and naming for the 3D food and the 2D buttons. */
export const INGREDIENTS: Record<Ingredient, IngredientInfo> = {
  aloo: { label: 'Aloo', hint: 'Mashed potato', color: '#f6d365', dark: '#cf9a2c', key: '1' },
  chana: { label: 'Chana', hint: 'Chickpeas', color: '#d98f45', dark: '#9c5b20', key: '2' },
  pyaaz: { label: 'Pyaaz', hint: 'Onion', color: '#e88bb8', dark: '#a93b77', key: '3' },
  sprouts: { label: 'Sprouts', hint: 'Moong sprouts', color: '#d5e8a0', dark: '#7f9f3a', key: '4' },
  teekha: { label: 'Teekha', hint: 'Spicy green', color: '#4db02c', dark: '#246b12', key: 'Q' },
  meetha: { label: 'Meetha', hint: 'Sweet brown', color: '#d0671f', dark: '#8a3a0a', key: 'W' },
  hing: { label: 'Hing Jeera', hint: 'Cumin, dark', color: '#4a2c1b', dark: '#25130a', key: 'E' },
  chutney: { label: 'Chutney', hint: 'Sweet imli', color: '#a3173c', dark: '#5f0820', key: 'A' },
  sev: { label: 'Sev', hint: 'Crispy topping', color: '#ffc21f', dark: '#c98600', key: 'S' },
};
