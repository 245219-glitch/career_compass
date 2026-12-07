// Theme list for the theme switcher. Colors live in styles/themes.css. Cappuccino is the permanent default.
export const themes = [
  { id: 'coffee', name: 'Coffee Brown', mode: 'dark', colors: ['#33231a', '#B8693A'] },
  { id: 'sage', name: 'Sage Leaf', mode: 'dark', colors: ['#193326', '#3F8F68'] },
  { id: 'charcoal', name: 'Charcoal Cup', mode: 'dark', colors: ['#25272e', '#6B7A99'] },
  { id: 'midnight', name: 'Midnight Blue', mode: 'dark', colors: ['#102641', '#4C7DFF'] },
  { id: 'plum', name: 'Plum Night', mode: 'dark', colors: ['#2d2040', '#8A55D6'] },
  { id: 'latte', name: 'Latte Cream', mode: 'light', colors: ['#fffaf3', '#A8643A'] },
  { id: 'cappuccino', name: 'Cappuccino', mode: 'light', colors: ['#fbf5ec', '#9C5F34'] },
  { id: 'mint', name: 'Mint Fresh', mode: 'light', colors: ['#ffffff', '#2E8B67'] },
  { id: 'sky', name: 'Sky Light', mode: 'light', colors: ['#ffffff', '#2F63D8'] },
  { id: 'rose', name: 'Rose Quartz', mode: 'light', colors: ['#ffffff', '#C2415D'] },
  { id: 'lavender', name: 'Lavender Mist', mode: 'light', colors: ['#ffffff', '#6D4AD8'] },
];

export const defaultTheme = 'cappuccino';
export const getTheme = (id) => themes.find((t) => t.id === id) || themes[0];
