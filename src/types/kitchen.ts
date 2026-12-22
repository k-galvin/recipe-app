export type KitchenTab = 'pantry' | 'planner' | 'palate' | 'latte' | 'recipes';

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
  | 'honey'
  | 'chocolate'
  | 'oats'
  | 'skyr'
  | 'cinnamon'
  | 'cardamom'
  | 'garlic'
  | 'peanut_butter'
  | 'starter'
  | 'granola'
  | 'brown_sugar'
  | 'rye_flour'
  | 'salt'
  | 'pepper'
  | 'matcha'
  | 'chai'
  | 'mint_tea'
  | 'cereal'
  | 'coffee_beans'
  | 'comte'
  | 'parmigiano'
  | 'apples'
  | 'oranges'
  | 'avocado'
  | 'onions'
  | 'ginger'
  | 'white_sugar'
  | 'baking_powder'
  | 'baking_soda'
  | 'vanilla'
  | 'yeast'
  | 'walnuts'
  | 'seeds';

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

export interface CoreStaple {
  id: string;
  name: string;
  defaultQuantity: string;
  matchKeywords: string[];
  excludeKeywords?: string[];
  sortOrder: number;
}

export const DEFAULT_CORE_STAPLES: CoreStaple[] = [
  { id: 'staple-rye-bread', name: 'Rye Bread', defaultQuantity: '1 loaf', matchKeywords: ['rye bread', 'rugbrød', 'rugbrod', 'seeded rye', 'rye loaf'], excludeKeywords: ['flour'], sortOrder: 0 },
  { id: 'staple-smoked-fish', name: 'Smoked Fish', defaultQuantity: '1 pack', matchKeywords: ['smoked salmon', 'smoked trout', 'smoked fish', 'lox', 'smoked mackerel'], sortOrder: 1 },
  { id: 'staple-berries', name: 'Berries', defaultQuantity: '1 punnet', matchKeywords: ['berries', 'blueberry', 'blueberries', 'raspberry', 'raspberries', 'strawberry', 'strawberries', 'blackberry', 'blackberries'], sortOrder: 2 },
  { id: 'staple-greek-yogurt', name: 'Greek Yogurt', defaultQuantity: '1 tub', matchKeywords: ['greek yogurt', 'skyr', 'yogurt'], sortOrder: 3 },
  { id: 'staple-seeds', name: 'Mixed Seeds', defaultQuantity: '1 jar', matchKeywords: ['mixed seeds', 'chia', 'flax', 'pepita', 'sunflower seed', 'pumpkin seed', 'hemp', 'seeds'], excludeKeywords: ['cardamom', 'caraway', 'cumin', 'fennel', 'coriander', 'mustard'], sortOrder: 4 },
  { id: 'staple-spinach', name: 'Spinach', defaultQuantity: '1 bag', matchKeywords: ['spinach'], sortOrder: 5 },
  { id: 'staple-lentils', name: 'Lentils', defaultQuantity: '1 bag', matchKeywords: ['lentil'], sortOrder: 6 },
  { id: 'staple-walnuts', name: 'Walnuts', defaultQuantity: '1 bag', matchKeywords: ['walnut'], sortOrder: 7 },
  { id: 'staple-almonds', name: 'Almonds', defaultQuantity: '1 bag', matchKeywords: ['almonds', 'raw almond', 'roasted almond', 'sliced almond'], excludeKeywords: ['milk', 'butter', 'flour', 'meal', 'extract'], sortOrder: 8 },
  { id: 'staple-oats', name: 'Old Fashioned Oats', defaultQuantity: '1 canister', matchKeywords: ['old fashioned oats', 'rolled oats', 'steel cut oats', 'oatmeal', 'oats'], excludeKeywords: ['milk'], sortOrder: 9 },
  { id: 'staple-citrus', name: 'Citrus', defaultQuantity: '3–4 pieces', matchKeywords: ['lemon', 'lime', 'orange', 'grapefruit', 'citrus', 'mandarin', 'clementine', 'tangerine'], sortOrder: 10 },
  { id: 'staple-kiwi', name: 'Kiwi', defaultQuantity: '3–4 pieces', matchKeywords: ['kiwi'], sortOrder: 11 },
  { id: 'staple-salmon', name: 'Salmon', defaultQuantity: '2 fillets', matchKeywords: ['salmon'], excludeKeywords: ['smoked'], sortOrder: 12 },
  { id: 'staple-dark-chocolate', name: 'Dark Chocolate', defaultQuantity: '1 bar', matchKeywords: ['dark chocolate', 'chocolate bar'], sortOrder: 13 },
  { id: 'staple-mint-tea', name: 'Mint Tea', defaultQuantity: '1 tin', matchKeywords: ['mint tea', 'peppermint', 'spearmint', 'pacific coast mint'], sortOrder: 14 },
  { id: 'staple-black-coffee', name: 'Black Coffee', defaultQuantity: '1 bag', matchKeywords: ['coffee', 'espresso'], sortOrder: 15 },
];

export interface SpriteOption {
  key: PantrySprite;
  label: string;
  imageUrl: string;
}

export const PANTRY_SPRITES: SpriteOption[] = [
  // Fridge staples
  { key: 'milk', label: 'Milk / Oat', imageUrl: '/kitchen/items/milk.png' },
  { key: 'eggs', label: 'Eggs', imageUrl: '/kitchen/items/eggs.png' },
  { key: 'butter', label: 'Butter', imageUrl: '/kitchen/items/butter.png' },
  { key: 'skyr', label: 'Vanilla Skyr', imageUrl: '/kitchen/items/skyr.png' },
  { key: 'comte', label: 'Comté Cheese', imageUrl: '/kitchen/items/comte.png' },
  { key: 'parmigiano', label: 'Parmigiano', imageUrl: '/kitchen/items/parmigiano.png' },
  { key: 'cheese', label: 'Cheese & Yogurt', imageUrl: '/kitchen/items/cheese.png' },
  { key: 'starter', label: 'Sourdough Starter', imageUrl: '/kitchen/items/starter.png' },
  { key: 'greens', label: 'Greens & Herbs', imageUrl: '/kitchen/items/greens.png' },
  { key: 'avocado', label: 'Avocado', imageUrl: '/kitchen/items/avocado.png' },
  { key: 'citrus', label: 'Lemons', imageUrl: '/kitchen/items/citrus.png?v=2' },
  { key: 'oranges', label: 'Oranges', imageUrl: '/kitchen/items/oranges.png' },
  { key: 'apples', label: 'Apples', imageUrl: '/kitchen/items/apples.png' },
  { key: 'berries', label: 'Berries & Fruit', imageUrl: '/kitchen/items/berries.png' },
  { key: 'garlic', label: 'Garlic', imageUrl: '/kitchen/items/garlic.png' },
  { key: 'onions', label: 'Onions & Shallots', imageUrl: '/kitchen/items/onions.png' },
  { key: 'ginger', label: 'Fresh Ginger', imageUrl: '/kitchen/items/ginger.png' },
  { key: 'condiment', label: 'Sauce / Chili Crisp', imageUrl: '/kitchen/items/condiment.png' },
  { key: 'drink', label: 'Cold Drink', imageUrl: '/kitchen/items/drink.png' },
  // Cupboard & baking staples
  { key: 'bread', label: 'Bread & Bakery', imageUrl: '/kitchen/items/bread.png' },
  { key: 'oats', label: 'Old Fashioned Oats', imageUrl: '/kitchen/items/oats.png' },
  { key: 'granola', label: 'Granola', imageUrl: '/kitchen/items/granola.png' },
  { key: 'cereal', label: 'Cereal', imageUrl: '/kitchen/items/cereal.png' },
  { key: 'pasta', label: 'Pasta & Grains', imageUrl: '/kitchen/items/pasta.png' },
  { key: 'flour', label: 'Flour', imageUrl: '/kitchen/items/flour.png' },
  { key: 'rye_flour', label: 'Rye Flour', imageUrl: '/kitchen/items/rye_flour.png' },
  { key: 'white_sugar', label: 'White Sugar', imageUrl: '/kitchen/items/white_sugar.png' },
  { key: 'brown_sugar', label: 'Brown Sugar', imageUrl: '/kitchen/items/brown_sugar.png' },
  { key: 'baking_powder', label: 'Baking Powder', imageUrl: '/kitchen/items/baking_powder.png' },
  { key: 'baking_soda', label: 'Baking Soda', imageUrl: '/kitchen/items/baking_soda.png' },
  { key: 'vanilla', label: 'Vanilla Extract', imageUrl: '/kitchen/items/vanilla.png' },
  { key: 'yeast', label: 'Yeast', imageUrl: '/kitchen/items/yeast.png' },
  { key: 'salt', label: 'Sea Salt', imageUrl: '/kitchen/items/salt.png' },
  { key: 'pepper', label: 'Black Pepper', imageUrl: '/kitchen/items/pepper.png' },
  { key: 'cinnamon', label: 'Ground Cinnamon', imageUrl: '/kitchen/items/cinnamon.png?v=2' },
  { key: 'cardamom', label: 'Ground Cardamom', imageUrl: '/kitchen/items/cardamom.png' },
  { key: 'spice', label: 'Whole Spices', imageUrl: '/kitchen/items/spice.png' },
  { key: 'walnuts', label: 'Walnuts', imageUrl: '/kitchen/items/walnuts.png' },
  { key: 'seeds', label: 'Mixed Seeds', imageUrl: '/kitchen/items/seeds.png' },
  { key: 'peanut_butter', label: 'Peanut Butter', imageUrl: '/kitchen/items/peanut_butter.png' },
  { key: 'honey', label: 'Honey & Jam', imageUrl: '/kitchen/items/honey.png' },
  { key: 'olive_oil', label: 'Oils & Vinegar', imageUrl: '/kitchen/items/olive_oil.png' },
  // Coffee, tea & treats
  { key: 'matcha', label: "Rocky's Matcha", imageUrl: '/kitchen/items/matcha.png?v=2' },
  { key: 'chai', label: 'Dishoom Chai', imageUrl: '/kitchen/items/chai.png?v=2' },
  { key: 'mint_tea', label: 'Mint Tea', imageUrl: '/kitchen/items/mint_tea.png' },
  { key: 'coffee_beans', label: 'Coffee Beans', imageUrl: '/kitchen/items/coffee_beans.png' },
  { key: 'tea_tin', label: 'Loose-Leaf Tea', imageUrl: '/kitchen/items/tea_tin.png' },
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
  const n = name.toLowerCase().trim();

  // ── Exact / high-priority kitchen staples first ──────────────────────────
  if (/(oat milk|almond milk|soy milk|whole milk|milk|cream|half and half|kefir)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'milk', aisle: 'dairy' };
  }
  if (/(skyr|icelandic yogurt|siggi)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'skyr', aisle: 'dairy' };
  }
  if (/(comt[eé]|gruy[eè]re)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'comte', aisle: 'dairy' };
  }
  if (/(parmigiano|parmesan|pecorino|grana padano)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'parmigiano', aisle: 'dairy' };
  }
  if (/(starter|levain|mother)/.test(n)) {
    return { location: 'fridge', shelf: 'condiments', sprite: 'starter', aisle: 'bakery' };
  }
  if (/(peanut butter|\bpb\b|almond butter|cashew butter|nut butter|sunbutter)/.test(n)) {
    return { location: 'cupboard', shelf: 'jars', sprite: 'peanut_butter', aisle: 'pantry' };
  }
  if (/(garlic)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'garlic', aisle: 'produce' };
  }
  if (/(onion|shallot)/.test(n)) {
    return { location: 'cupboard', shelf: 'jars', sprite: 'onions', aisle: 'produce' };
  }
  if (/(ginger)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'ginger', aisle: 'produce' };
  }
  if (/(avocado)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'avocado', aisle: 'produce' };
  }
  if (/(baking powder)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'baking_powder', aisle: 'pantry' };
  }
  if (/(baking soda|bicarbonate)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'baking_soda', aisle: 'pantry' };
  }
  if (/(vanilla)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'vanilla', aisle: 'pantry' };
  }
  if (/(yeast)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'yeast', aisle: 'pantry' };
  }
  if (/(walnut|pecan)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'walnuts', aisle: 'pantry' };
  }
  if (/(seed|flax|pepita|sunflower|sesame|chia|poppy)/.test(n)) {
    return { location: 'cupboard', shelf: 'jars', sprite: 'seeds', aisle: 'pantry' };
  }
  if (/(cinnamon)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'cinnamon', aisle: 'pantry' };
  }
  if (/(cardamom)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'cardamom', aisle: 'pantry' };
  }
  if (/(mint tea|peppermint tea|spearmint tea|pacific coast mint)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'mint_tea', aisle: 'drinks' };
  }
  if (/(apple|honeycrisp|pink lady|fuji|gala|granny smith)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'apples', aisle: 'produce' };
  }
  if (/(orange|clementine|mandarin|tangerine|cara cara|blood orange|satsuma)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'oranges', aisle: 'produce' };
  }
  if (/(rye flour|dark rye|whole wheat flour|spelt flour|buckwheat flour)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'rye_flour', aisle: 'pantry' };
  }
  if (/(brown sugar|muscovado|demerara|dark sugar|light brown)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'brown_sugar', aisle: 'pantry' };
  }
  if (/(white sugar|granulated sugar|cane sugar|caster sugar|icing sugar|powdered sugar|\bsugar\b)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'white_sugar', aisle: 'pantry' };
  }
  if (/(granola)/.test(n)) {
    return { location: 'cupboard', shelf: 'grains', sprite: 'granola', aisle: 'pantry' };
  }
  if (/(old fashioned oat|rolled oat|steel cut oat|\boats\b|oatmeal)/.test(n)) {
    return { location: 'cupboard', shelf: 'grains', sprite: 'oats', aisle: 'pantry' };
  }
  if (/(cereal|cornflakes|cheerios|bran flakes|muesli)/.test(n)) {
    return { location: 'cupboard', shelf: 'grains', sprite: 'cereal', aisle: 'pantry' };
  }
  if (/(iced matcha|cold brew|juice|kombucha|sparkling|soda|coconut water|broth|stock)/.test(n)) {
    return { location: 'fridge', shelf: 'drinks', sprite: 'drink', aisle: 'drinks' };
  }
  if (/(matcha|rocky)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'matcha', aisle: 'drinks' };
  }
  if (/(chai|dishoom)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'chai', aisle: 'drinks' };
  }
  if (/(coffee|espresso)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'coffee_beans', aisle: 'drinks' };
  }
  if (/(salt|maldon|fleur de sel)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'salt', aisle: 'pantry' };
  }
  if (/^(black |white |cracked |ground |whole )?pepper(corn|corns)?$/.test(n) || /\b(black pepper|peppercorn|peppercorns|cracked pepper|ground pepper)\b/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'pepper', aisle: 'pantry' };
  }

  // ── General pantry & fridge categories ───────────────────────────────────
  if (/(egg)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'eggs', aisle: 'dairy' };
  }
  if (/(butter|ghee)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'butter', aisle: 'dairy' };
  }
  if (/(cheese|yogurt|ricotta|parmesan|feta|burrata|cottage|labneh|mozzarella|cheddar|brie|comte)/.test(n)) {
    return { location: 'fridge', shelf: 'dairy', sprite: 'cheese', aisle: 'dairy' };
  }
  if (/(berr|strawberr|blueberr|raspberr|blackberr|cherr|fig|peach|pear|grape|plum)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'berries', aisle: 'produce' };
  }
  if (/(lemon|lime|citrus|grapefruit|yuzu)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'citrus', aisle: 'produce' };
  }
  if (/(kale|spinach|arugula|lettuce|avocado|herb|basil|cilantro|parsley|dill|mint|chive|scallion|broccol|cucumber|carrot|tomato|onion|ginger|mushroom|bell pepper|jalapeno|chili pepper|zucchini|asparagus|celery|cabbage|radish|greens)/.test(n)) {
    return { location: 'fridge', shelf: 'produce', sprite: 'greens', aisle: 'produce' };
  }
  if (/(chili crisp|salsa|pesto|miso|mustard|mayo|tahini|hot sauce|soy sauce|tamari|harissa|kimchi|pickle|caper|olives|dressing|sauce|hummus)/.test(n)) {
    return { location: 'fridge', shelf: 'condiments', sprite: 'condiment', aisle: 'pantry' };
  }
  if (/(bread|sourdough|baguette|croissant|bun|bagel|tortilla|pita|rye|rugbrod|english muffin)/.test(n)) {
    return { location: 'cupboard', shelf: 'grains', sprite: 'bread', aisle: 'bakery' };
  }
  if (/(olive oil|oil|vinegar|balsamic|sesame oil)/.test(n)) {
    return { location: 'cupboard', shelf: 'jars', sprite: 'olive_oil', aisle: 'pantry' };
  }
  if (/(pasta|spaghetti|rigatoni|orzo|rice|quinoa|farro|noodle|couscous|lentil)/.test(n)) {
    return { location: 'cupboard', shelf: 'grains', sprite: 'pasta', aisle: 'pantry' };
  }
  if (/(flour|sugar|baking|yeast|cocoa|cornstarch|almond meal|panko|breadcrumb)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'flour', aisle: 'pantry' };
  }
  if (/(cumin|paprika|oregano|thyme|turmeric|vanilla|nutmeg|clove|garam masala|spice|sesame|za'atar|furikake|flake)/.test(n)) {
    return { location: 'cupboard', shelf: 'baking', sprite: 'spice', aisle: 'pantry' };
  }
  if (/(tea|earl grey|oolong|sencha|chamomile)/.test(n)) {
    return { location: 'cupboard', shelf: 'snacks', sprite: 'tea_tin', aisle: 'drinks' };
  }
  if (/(honey|maple|jam|marmalade|syrup)/.test(n)) {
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
  { name: 'Lemons', location: 'fridge', shelf: 'produce', sprite: 'citrus', quantity: '2 lemons', freshness: 'use_soon', notes: '' },
  { name: 'Fresh Greens & Herbs', location: 'fridge', shelf: 'produce', sprite: 'greens', quantity: '1 bunch', freshness: 'fresh', notes: 'kale, dill, or cilantro' },
  { name: 'Berries', location: 'fridge', shelf: 'produce', sprite: 'berries', quantity: '1 punnet', freshness: 'fresh', notes: '' },
  { name: 'Chili Crisp', location: 'fridge', shelf: 'condiments', sprite: 'condiment', quantity: '½ jar', freshness: 'fresh', notes: 'goes on eggs & noodles' },
  { name: 'Sourdough Loaf', location: 'cupboard', shelf: 'grains', sprite: 'bread', quantity: '½ loaf', freshness: 'use_soon', notes: 'slice & toast' },
  { name: 'Rigatoni Pasta', location: 'cupboard', shelf: 'grains', sprite: 'pasta', quantity: '1 box', freshness: 'fresh', notes: '' },
  { name: 'Extra Virgin Olive Oil', location: 'cupboard', shelf: 'jars', sprite: 'olive_oil', quantity: '1 bottle', freshness: 'fresh', notes: '' },
  { name: 'Flaky Salt', location: 'cupboard', shelf: 'baking', sprite: 'salt', quantity: 'stocked', freshness: 'fresh', notes: '' },
  { name: "Rocky's Matcha", location: 'cupboard', shelf: 'snacks', sprite: 'matcha', quantity: '1 tin', freshness: 'low', notes: 'reorder soon' },
  { name: 'Wildflower Honey', location: 'cupboard', shelf: 'jars', sprite: 'honey', quantity: '1 jar', freshness: 'fresh', notes: '' },
  { name: 'Dark Chocolate', location: 'cupboard', shelf: 'snacks', sprite: 'chocolate', quantity: '1 bar', freshness: 'fresh', notes: 'evening treat' },
];
