// APRES product catalogue. Colours and photos come from the supplier listings (AliExpress, checked 2026-11-30 / 12-01).
// Photos: img/p/<item>-<colour>.(png|jpg), made by tools/process-images.mjs from the supplier images.
// price = price to the customer (incl. VAT) when the item is bought on its own or added to a box.

const HEX = {
  black: '#1f2321', grey: '#8d928e', wine: '#7a2434', navy: '#22325a', khaki: '#a89470',
  white: '#e9e8e3', lightblue: '#9fc7e2', green: '#2f7d68', blue: '#2e66c4', red: '#c4322d',
  pink: '#efc9d4', yellow: '#e6c23b', silver: '#c3c7cb', gold: '#c7a24c', orange: '#e0782f',
  darkgreen: '#3f7a3a', purple: '#c9b8ea',
};

const COLOR_NAME = {
  black: 'שחור', grey: 'אפור', wine: 'בורדו', navy: 'כחול כהה', khaki: 'חאקי', white: 'לבן',
  lightblue: 'תכלת', green: 'ירוק', blue: 'כחול', red: 'אדום', pink: 'ורוד', yellow: 'צהוב',
  silver: 'נירוסטה', gold: 'זהב', orange: 'כתום', darkgreen: 'ירוק', purple: 'סגול בהיר',
};

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const ITEMS = {
  goggles:    { name: 'משקפי סקי', desc: 'עדשה כפולה נגד אדים, UV400.', colors: ['black', 'orange', 'blue', 'green', 'red', 'pink', 'gold', 'silver', 'yellow'], costUSD: 6.80, price: 119, colorLabel: 'עדשה' },
  gloves:     { name: 'כפפות סקי', desc: 'עמידות למים ולרוח, אצבעות עובדות על מסך מגע.', colors: ['black'], costUSD: 9.52, price: 119,
                option: { key: 'size', label: 'מידה', values: ['M', 'L'] } },
  jersey:     { name: 'חולצת פוטבול', desc: 'רשת אוברסייז שלובשים מעל המעיל. השם והמספר תפורים.', colors: ['navy', 'red', 'green', 'grey', 'blue', 'lightblue'], costUSD: 8.13, price: 119,
                option: { key: 'size', label: 'מידה', values: SIZES }, personal: 'jersey' },
  shorts:     { name: 'מגן ישבן וירכיים', desc: 'מכנס קצר עם ריפוד EVA. לנפילות של היום הראשון בסנובורד.', colors: ['black'], costUSD: 12.55, price: 129,
                option: { key: 'size', label: 'מידה', values: SIZES } },
  beanie:     { name: 'כובע גרב', desc: 'סריג רך עם בטנת פליז.', colors: ['black', 'grey', 'darkgreen', 'pink', 'purple'], costUSD: 10.72, price: 89, tile: true },
  buff:       { name: 'באף צוואר סרוג', desc: 'סריג עם בטנת פליז. חם, ועוצר רוח ברכבל.', colors: ['black', 'grey', 'wine', 'navy', 'khaki'], costUSD: 2.48, price: 49, personal: 'print' },
  earwarmer:  { name: 'מחמם אוזניים', desc: 'סרט פליז שמכסה את האוזניים. נכנס מתחת לקסדה.', colors: ['black'], costUSD: 4.08, price: 45 },
  flask:      { name: 'פלאסק', desc: 'נירוסטה, נכנס לכיס הפנימי של המעיל.', colors: ['silver'], costUSD: 2.17, price: 49, personal: 'engrave' },
  socks:      { name: 'גרבי סקי', desc: 'עבות, עם דחיסה וריפוד בשוק.', colors: ['black', 'blue', 'pink'], costUSD: 3.33, price: 49,
                colorNote: { pink: 'נשים', black: 'גברים', blue: 'גברים' } },
  sunglasses: { name: 'משקפי שמש', desc: 'מסגרת ספורט, UV400. לשעות שאחרי המסלול.', colors: ['black', 'blue', 'yellow'], costUSD: 2.95, price: 59, colorLabel: 'מסגרת' },
  bottle:     { name: 'בקבוק מתקפל', desc: '500 מ"ל, מתקפל לכיס כשהוא ריק.', colors: ['lightblue', 'navy', 'white'], costUSD: 3.52, price: 39, tile: true },
  earphones:  { name: 'אוזניות חוטיות', desc: 'בלי סוללה שמתה בקור.', colors: ['black', 'green', 'blue', 'red'], costUSD: 2.41, price: 39, tile: true,
                option: { key: 'plug', label: 'חיבור', values: ['Type-C', '3.5 מ"מ'] } },
  lanyard:    { name: 'רצועה לטלפון', desc: 'קליפס ורצועה נמתחת. הטלפון נשאר עליך.', colors: ['black'], costUSD: 3.0, price: 35 },
};

const img = (key, color) => `img/w/${key}-${color}.webp`; // WebP versions of img/p (tools: sharp)

const BYO = { boxFee: 25, minItems: 3, freeShipFrom: 350, ship: 29 };

const TIERS = {
  classic: {
    name: 'Classic', price: 199, ship: 29,
    pitch: 'הדברים הקטנים שתמיד נשארים בבית: באף, מחמם אוזניים, פלאסק, גרביים, בקבוק, אוזניות ורצועה לטלפון.',
    items: ['buff', 'earwarmer', 'flask', 'socks', 'bottle', 'earphones', 'lanyard'],
    box: 'קופסת קרטון טבעי',
  },
  premium: {
    name: 'Premium', price: 399, ship: 0,
    pitch: 'כל מה שב-Classic, ועוד כפפות, משקפי סקי ומשקפי שמש.',
    items: ['goggles', 'gloves', 'buff', 'earwarmer', 'flask', 'socks', 'sunglasses', 'bottle', 'earphones', 'lanyard'],
    box: 'קופסה קשיחה שחורה, סגירה מגנטית',
  },
  custom: {
    name: 'Custom', price: 649, ship: 0, custom: true,
    pitch: 'קופסת Premium עם כובע גרב וחולצת פוטבול עם השם והמספר שלו. מעלים תמונה להדפסה על הבאף או לחריטה על הפלאסק.',
    items: ['goggles', 'gloves', 'jersey', 'beanie', 'buff', 'earwarmer', 'flask', 'socks', 'sunglasses', 'bottle', 'earphones', 'lanyard'],
    box: 'קופסה קשיחה עם שם על המכסה',
  },
  byo: {
    name: 'בונים לבד', price: 0, ship: 0, byo: true,
    pitch: 'בוחרים רק את מה שצריך, מכל 13 הפריטים. מינימום 3 פריטים, משלוח חינם מ-₪350.',
    items: Object.keys(ITEMS),
    box: 'קופסה קשיחה שחורה',
  },
};
