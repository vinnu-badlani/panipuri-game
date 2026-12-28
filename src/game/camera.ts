/** Camera state shared with scenery: 0 = menu view from the street, 1 = behind the counter. */
export const view = { k: 0 };
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
