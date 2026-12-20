export type KitchenTab = 'pantry' | 'planner' | 'recipes';

export type PantryLocation = 'fridge' | 'cupboard' | 'freezer';

export type PantryShelf =
  | 'produce'
  | 'dairy'
  | 'condiments'
  | 'drinks'
  | 'grains'
  | 'baking'
  | 'jars'
  | 'snacks'
  | 'freezer_all';

export type Freshness = 'fresh' | 'use_soon' | 'low';

export type PantrySprite =
  | 'milk'
  | 'eggs'
  | 'butter'
  | 'greens'
  | 'citrus'
  | 'berries'
  | 'condiment'
  | 'cheese'
  | 'drink'
  | 'bread'
  | 'olive_oil'
  | 'pasta'
  | 'spice'
  | 'flour'
  | 'tea_tin'
  | 'tinned'
  | 'honey'
  | 'chocolate';

export interface PantryItem {
  id: string;
  name: string;
  location: PantryLocation;
  shelf: PantryShelf;
  sprite: PantrySprite;
  quantity: string;
  freshness: Freshness;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type MealTag = '' | 'leftovers' | 'cleanout' | 'dining_out' | 'prep';

export interface MealPlanEntry {
  id: string;
  weekStart: string; // ISO Monday 'YYYY-MM-DD'
  dayKey: DayKey;
  slot: MealSlot;
  title: string;
  recipeId?: string | null;
  tag: MealTag;
  notes: string;
  updatedAt: string;
}

export type GroceryAisle = 'produce' | 'dairy' | 'bakery' | 'pantry' | 'drinks' | 'other';

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  aisle: GroceryAisle;
  checked: boolean;
  source: 'manual' | 'meal_plan' | 'pantry_low';
  createdAt: string;
  updatedAt: string;
}

export interface SpriteOption {
  key: PantrySprite;
  label: string;
  imageUrl: string;
}

export const PANTRY_SPRITES: SpriteOption[] = [
  { key: 'milk', label: 'Milk / Oat', imageUrl: '/kitchen/items/milk.png' },
  { key: 'eggs', label: 'Eggs', imageUrl: '/kitchen/items/eggs.png' },
  { key: 'butter', label: 'Butter', imageUrl: '/kitchen/items/butter.png' },
  { key: 'greens', label: 'Greens & Herbs', imageUrl: '/kitchen/items/greens.png' },
  { key: 'citrus', label: 'Citrus & Avocado', imageUrl: '/kitchen/items/citrus.png' },
  { key: 'berries', label: 'Berries & Fruit', imageUrl: '/kitchen/items/berries.png' },
  { key: 'condiment', label: 'Sauce / Chili Crisp', imageUrl: '/kitchen/items/condiment.png' },
  { key: 'cheese', label: 'Cheese & Yogurt', imageUrl: '/kitchen/items/cheese.png' },
  { key: 'drink', label: 'Cold Drink / Matcha', imageUrl: '/kitchen/items/drink.png' },
  { key: 'bread', label: 'Bread & Bakery', imageUrl: '/kitchen/items/bread.png' },
  { key: 'olive_oil', label: 'Oils & Vinegar', imageUrl: '/kitchen/items/olive_oil.png' },
  { key: 'pasta', label: 'Pasta & Grains', imageUrl: '/kitchen/items/pasta.png' },
  { key: 'spice', label: 'Spices & Salt', imageUrl: '/kitchen/items/spice.png' },
  { key: 'flour', label: 'Flour & Baking', imageUrl: '/kitchen/items/flour.png' },
  { key: 'tea_tin', label: 'Tea & Coffee', imageUrl: '/kitchen/items/tea_tin.png' },
  { key: 'tinned', label: 'Tinned & Canned', imageUrl: '/kitchen/items/tinned.png' },
  { key: 'honey', label: 'Honey & Jam', imageUrl: '/kitchen/items/honey.png' },
  { key: 'chocolate', label: 'Treats & Snacks', imageUrl: '/kitchen/items/chocolate.png' },
];

export const SPRITE_MAP: Record<PantrySprite, string> = PANTRY_SPRITES.reduce(
  (acc, s) => {
    acc[s.key] = s.imageUrl;
    return acc;
  },
  {} as Record<PantrySprite, string>
);

export const FRIDGE_SHELVES: { key: PantryShelf; label: string; hint: string }[] = [
  { key: 'produce', label: 'Produce & Herbs', hint: 'greens, fruit, citrus, veggies' },
  { key: 'dairy', label: 'Dairy & Eggs', hint: 'milk, eggs, butter, cheese, yogurt' },
  { key: 'condiments', label: 'Sauces & Jars', hint: 'chili crisp, miso, mustard, jam' },
  { key: 'drinks', label: 'Drinks & Leftovers', hint: 'matcha, cold brew, prepped bowls' },
];

export const CUPBOARD_SHELVES: { key: PantryShelf; label: string; hint: string }[] = [
  { key: 'grains', label: 'Bread, Pasta & Grains', hint: 'sourdough, rice, oats, noodles' },
  { key: 'baking', label: 'Baking & Spices', hint: 'flour, cardamom, flaky salt, vanilla' },
  { key: 'jars', label: 'Oils, Tins & Jars', hint: 'olive oil, tomatoes, beans, honey' },
  { key: 'snacks', label: 'Coffee, Tea & Treats', hint: 'beans, matcha tin, dark chocolate' },
];

export const DAYS_OF_WEEK: { key: DayKey; short: string; full: string }[] = [
  { key: 'mon', short: 'MON', full: 'Monday' },
  { key: 'tue', short: 'TUE', full: 'Tuesday' },
  { key: 'wed', short: 'WED', full: 'Wednesday' },
  { key: 'thu', short: 'THU', full: 'Thursday' },
  { key: 'fri', short: 'FRI', full: 'Friday' },
  { key: 'sat', short: 'SAT', full: 'Saturday' },
  { key: 'sun', short: 'SUN', full: 'Sunday' },
];

export const MEAL_SLOTS: { key: MealSlot; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack / Treat' },
];

export const MEAL_TAG_META: Record<MealTag, { label: string; badgeClass: string }> = {
  '': { label: 'None', badgeClass: '' },
  leftovers: { label: 'Leftovers', badgeClass: 'tag-leftovers' },
  cleanout: { label: 'Fridge Clean-Out', badgeClass: 'tag-cleanout' },
  dining_out: { label: 'Eating Out', badgeClass: 'tag-dining' },
  prep: { label: 'Batch Prep', badgeClass: 'tag-prep' },
};

export const GROCERY_AISLES: { key: GroceryAisle; label: string }[] = [
  { key: 'produce', label: 'Produce' },
  { key: 'dairy', label: 'Dairy & Eggs' },
  { key: 'bakery', label: 'Bakery' },
  { key: 'pantry', label: 'Pantry & Spices' },
  { key: 'drinks', label: 'Coffee & Drinks' },
  { key: 'other', label: 'Other' },
];

export function inferPantryDefaults(name: string): {
  location: PantryLocation;
  shelf: PantryShelf;
  sprite: PantrySprite;
  aisle: GroceryAisle;
} {
  const n = name.toLowerCase();

  if (/(milk|oat milk|almond milk|cream|half and half|kefir)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'milk', aisle: 'dairy' };
  }
  if (/(egg)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'eggs', aisle: 'dairy' };
  }
  if (/(butter|ghee)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'butter', aisle: 'dairy' };
  }
  if (/(cheese|yogurt|ricotta|parmesan|feta|burrata|cottage|labneh|mozzarella|cheddar|brie|comte)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'cheese', aisle: 'dairy' };
  }
  if (/(berr|strawberr|blueberr|raspberr|blackberr|cherr|fig|peach|apple|pear|grape|plum)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'berries', aisle: 'produce' };
  }
  if (/(lemon|lime|orange|citrus|grapefruit|avocado|yuzu|mandarin|tangerine)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'citrus', aisle: 'produce' };
  }
  if (/(kale|spinach|arugula|lettuce|herb|basil|cilantro|parsley|dill|mint|chive|scallion|broccol|cucumber|carrot|tomato|onion|garlic|ginger|mushroom|pepper|zucchini|asparagus|celery|cabbage|radish|greens)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'greens', aisle: 'produce' };
  }
  if (/(chili crisp|salsa|pesto|miso|mustard|mayo|tahini|hot sauce|soy sauce|tamari|harissa|kimchi|pickle|caper|olives|dressing|sauce|hummus)/.test(n)) {
    return { location: 'fridge', shelf: 'condiments', sprite: 'condiment', aisle: 'pantry' };
  }
  if (/(iced|juice|kombucha|sparkling|soda|cold brew|coconut water|broth|stock)/.test(n)) {
    return { location: 'fridge', shelf: 'drinks', sprite: 'drink', aisle: 'drinks' };
  }
  if (/(bread|sourdough|baguette|croissant|bun|bagel|tortilla|pita|rye|rugbrod|english muffin)/.test(n)) {
    return { location: 'cupboard', shelf: 'grains', sprite: 'bread', aisle: 'bakery' };
  }
  if (/(olive oil|oil|vinegar|balsamic|sesame oil)/.test(n)) {
    return { location: 'cupboard', shelf: 'jars', sprite: 'olive_oil', aisle: 'pantry' };
  }
  if (/(pasta|spaghetti|rigatoni|orzo|rice|quinoa|oat|farro|noodle|couscous|lentil|granola|cereal)/.test(n)) {
    return { location: 'cupboard', shelf: 'grains', sprite: 'pasta', aisle: 'pantry' };
  }
  if (/(flour|sugar|baking|yeast|cocoa|cornstarch|almond meal|panko|breadcrumb)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'flour', aisle: 'pantry' };
  }
  if (/(salt|pepper|cardamom|cinnamon|cumin|paprika|oregano|thyme|turmeric|vanilla|nutmeg|spice|sesame|za'atar|furikake|flake)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'spice', aisle: 'pantry' };
  }
  if (/(matcha|tea|coffee|espresso|chai|earl grey)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'tea_tin', aisle: 'drinks' };
  }
  if (/(can |canned|tinned|chickpea|bean|tuna|sardine|anchov|coconut milk|crushed tomato|san marzano)/.test(n)) {
    return { location: 'cupboard', shelf: 'jars', sprite: 'tinned', aisle: 'pantry' };
  }
  if (/(honey|maple|jam|marmalade|peanut butter|almond butter|nut butter|syrup)/.test(n)) {
    return { location: 'cupboard', shelf: 'jars', sprite: 'honey', aisle: 'pantry' };
  }
  if (/(chocolate|cookie|cracker|chip|nut|almond|walnut|pistachio|date|snack|popcorn|candy)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'chocolate', aisle: 'pantry' };
  }

  return { location: 'fridge', shelf: 'produce', sprite: 'greens', aisle: 'produce' };
}

export function getMondayIso(offsetWeeks = 0): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday + offsetWeeks * 7);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatWeekRange(weekStartIso: string): string {
  const [y, m, d] = weekStartIso.split('-').map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1);
  const end = new Date(y, (m || 1) - 1, (d || 1) + 6);
  const fmt = (dt: Date) =>
    dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export const STARTER_PANTRY_ITEMS: Omit<PantryItem, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { name: 'Pasture Eggs', location: 'fridge', shelf: 'dairy', sprite: 'eggs', quantity: '½ dozen', freshness: 'fresh', notes: 'soft-boiled or scrambled' },
  { name: 'Oat Milk', location: 'fridge', shelf: 'dairy', sprite: 'milk', quantity: '1 carton', freshness: 'fresh', notes: 'barista blend for lattes' },
  { name: 'Cultured Butter', location: 'fridge', shelf: 'dairy', sprite: 'butter', quantity: '1 stick', freshness: 'fresh', notes: 'salted, for toast & bakes' },
  { name: 'Greek Yogurt', location: 'fridge', shelf: 'dairy', sprite: 'cheese', quantity: '1 tub', freshness: 'use_soon', notes: 'with honey & berries' },
  { name: 'Lemons & Avocado', location: 'fridge', shelf: 'produce', sprite: 'citrus', quantity: '2 lemons, 1 avo', freshness: 'use_soon', notes: '' },
  { name: 'Fresh Greens & Herbs', location: 'fridge', shelf: 'produce', sprite: 'greens', quantity: '1 bunch', freshness: 'fresh', notes: 'kale, dill, or cilantro' },
  { name: 'Berries', location: 'fridge', shelf: 'produce', sprite: 'berries', quantity: '1 punnet', freshness: 'fresh', notes: '' },
  { name: 'Chili Crisp', location: 'fridge', shelf: 'condiments', sprite: 'condiment', quantity: '½ jar', freshness: 'fresh', notes: 'goes on eggs & noodles' },
  { name: 'Sourdough Loaf', location: 'cupboard', shelf: 'grains', sprite: 'bread', quantity: '½ loaf', freshness: 'use_soon', notes: 'slice & toast' },
  { name: 'Rigatoni Pasta', location: 'cupboard', shelf: 'grains', sprite: 'pasta', quantity: '1 box', freshness: 'fresh', notes: '' },
  { name: 'Extra Virgin Olive Oil', location: 'cupboard', shelf: 'jars', sprite: 'olive_oil', quantity: '1 bottle', freshness: 'fresh', notes: '' },
  { name: 'Flaky Salt & Cardamom', location: 'cupboard', shelf: 'baking', sprite: 'spice', quantity: 'stocked', freshness: 'fresh', notes: '' },
  { name: 'Ceremonial Matcha', location: 'cupboard', shelf: 'snacks', sprite: 'tea_tin', quantity: '1 tin', freshness: 'low', notes: 'reorder soon' },
  { name: 'Wildflower Honey', location: 'cupboard', shelf: 'jars', sprite: 'honey', quantity: '1 jar', freshness: 'fresh', notes: '' },
  { name: 'Dark Chocolate', location: 'cupboard', shelf: 'snacks', sprite: 'chocolate', quantity: '1 bar', freshness: 'fresh', notes: 'evening treat' },
];
