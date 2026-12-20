export type PalateKind = 'favorite' | 'obsession' | 'learning';

export type LearningStage = 'avoiding' | 'curious' | 'tried' | 'growing' | 'converted';

export interface TastingNote {
  id: string;
  date: string;
  note: string;
  vibe: 'nope' | 'okay' | 'liked';
}

export interface PalateItem {
  id: string;
  name: string;
  kind: PalateKind;
  status: string; // obsession: 'active' | 'past'; learning: LearningStage; favorite: 'staple' | 'seasonal'
  gatewayIdeas: string;
  notes: string;
  tastingLog: TastingNote[];
  createdAt: string;
  updatedAt: string;
}

export const LEARNING_STAGES: { key: LearningStage; label: string; short: string }[] = [
  { key: 'avoiding', label: 'Avoiding', short: '1 · Avoiding' },
  { key: 'curious', label: 'Curious', short: '2 · Curious' },
  { key: 'tried', label: 'Tried It', short: '3 · Tried' },
  { key: 'growing', label: 'Growing on Me', short: '4 · Growing' },
  { key: 'converted', label: 'Converted!', short: '5 · Converted' },
];

export const GATEWAY_SUGGESTIONS: Record<string, string> = {
  'raw tomatoes': 'Try peak-summer Sungold cherry tomatoes halved with flaky salt, olive oil, and basil — or finely diced in bright pico de gallo (way sweeter and firmer than watery supermarket slices).',
  tomatoes: 'Slow-roast cherry tomatoes in olive oil with garlic & flaky salt until jammy on sourdough, or try sweet Sungold tomatoes raw with salt.',
  peas: 'Skip mushy peas — start with crisp sugar snap peas raw or quickly sautéed in butter with lemon & mint, or smash sweet petite peas with ricotta and flaky salt on toast.',
  olives: 'Try buttery mild Castelvetrano olives first, or finely chopped in warm pasta with lemon & herbs.',
  mushrooms: 'Roast thinly sliced cremini or maitake until deeply browned & crispy with butter, garlic & thyme (no spongy texture!).',
  cilantro: 'Start with a tiny scatter paired with bright lime juice and crunchy tacos or avocado.',
  'blue cheese': 'Try a mild creamy gorgonzola dolce melted over warm figs or pears with honey.',
  'goat cheese': 'Whip with honey and lemon zest on warm sourdough, or crumble lightly over roasted fruit.',
  'cottage cheese': 'Blend smooth with berries, honey, and cinnamon — or spoon onto toast with flaky salt & chili crisp.',
  anchovies: 'Melt 1 fillet into warm olive oil with garlic for pasta — pure savory umami, zero fishiness.',
  beets: 'Roast golden beets until sweet and pair with whipped ricotta, citrus, and pistachios.',
  eggplant: 'Char until smoky (like baba ganoush) or roast cubes until caramelized and crisp.',
  celery: 'Shave paper-thin into a bright lemony salad with shaved Parmigiano and walnuts.',
  'bell peppers': 'Roast red bell peppers until sweet and blistered, or try crisp mini sweet peppers raw.',
  broccoli: 'Roast florets at high heat (425°F) with olive oil until the edges get nutty and crispy, then finish with lemon & Parmigiano.',
  'brussels sprouts': 'Shave thin for a crisp raw Caesar-style salad, or sear cut-side down until deeply caramelized with honey & flaky salt.',
  cauliflower: 'Roast thin florets with olive oil, cumin, or curry spices until golden and crisp at the edges.',
  beans: 'Start with crispy pan-fried white beans in olive oil, garlic, and herbs on toast, or smooth hummus.',
  chickpeas: 'Roast with olive oil and spices until crunchy like croutons, or simmer gently in spiced tomato sauce.',
  mayo: 'Mix with lemon zest, garlic, or chili crisp as a thin swipe on crusty toasted bread.',
  mustard: 'Whisk a teaspoon of Dijon into a honey-lemon vinaigrette for bright depth without sharpness.',
  pickles: 'Try quick-pickled red onions or crisp cornichons alongside rich Comté and butter.',
  tofu: 'Press and pan-sear extra-firm tofu cubes until shatteringly golden, then glaze with chili crisp.',
  seafood: 'Start with mild, flaky roasted cod or crispy salmon skin with lemon & herb butter.',
  oysters: 'Try small, crisp, briny East Coast oysters ice-cold with mignonette and a squeeze of lemon.',
  capers: 'Fry capers in olive oil until crispy like salty little blossoms over pasta or eggs.',
  fennel: 'Shave razor-thin with oranges, olive oil, and flaky salt — crisp, bright, and barely licoricey.',
  raisins: 'Try plump golden raisins soaked briefly in warm chai or orange juice inside a spiced bake.',
  coconut: 'Start with lightly toasted coconut flakes over yogurt or granola for crunch without heavy sweetness.',
};

export function inferGatewayIdea(name: string): string {
  const lower = name.toLowerCase().trim();
  // Check exact / longer keys first so 'raw tomatoes' beats 'tomatoes'
  const sortedKeys = Object.keys(GATEWAY_SUGGESTIONS).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    if (lower.includes(key) || key.includes(lower)) return GATEWAY_SUGGESTIONS[key];
  }
  return 'Start with a small amount paired alongside one of your favorite flavors, or try a different texture (crisp & fresh vs. softly cooked or blended).';
}

export interface ObsessionSuggestion {
  name: string;
  why: string;
  tryWith: string;
}

export const CURATED_OBSESSION_IDEAS: ObsessionSuggestion[] = [
  {
    name: 'Brown Butter & Miso',
    why: 'Deep nutty-salty umami that elevates both savory noodles and sweet cookies.',
    tryWith: 'tossed with rigatoni, or folded into chocolate chip cookies',
  },
  {
    name: 'Whipped Ricotta & Lemon Zest',
    why: 'Cloud-light, bright, and endlessly versatile for solo breakfasts or quick dinners.',
    tryWith: 'thick sourdough toast, flaky salt, honey, or roasted cherry tomatoes',
  },
  {
    name: 'Tahini & Date Caramel',
    why: 'Toasty, sesame-rich, and lightly sweet — feels like an elevated Nordic-meets-California bake.',
    tryWith: 'swirled into banana bread, over vanilla skyr, or drizzled on apples',
  },
  {
    name: 'Labneh & Za’atar',
    why: 'Tangier and creamier than yogurt, with herby, citrusy sumac warmth.',
    tryWith: 'soft-boiled eggs, cucumbers, olive oil & seeded rye',
  },
  {
    name: 'Yuzu Kosho',
    why: 'Bright fermented citrus-chili paste that wakes up anything with a tiny dab.',
    tryWith: 'soft scrambled eggs, avocado toast, or buttered pasta',
  },
  {
    name: 'Crisp Fried Sage & Brown Butter',
    why: 'Aromatic, cozy, and takes 3 minutes in a frying pan.',
    tryWith: 'ravioli, roasted squash, or a fried egg on sourdough',
  },
  {
    name: 'Preserved Lemon',
    why: 'Intense, floral, salty citrus peel that makes simple grain bowls taste restaurant-level.',
    tryWith: 'finely minced into yogurt dressings, roasted chicken, or chickpeas',
  },
  {
    name: 'Toasted Black Sesame',
    why: 'Nutty, earthy, and gorgeous in bakes or morning oats.',
    tryWith: 'cardamom buns, morning skyr bowls, or shortbread',
  },
  {
    name: 'Pickled Mustard Seeds',
    why: 'Tiny tangy pops of texture that cut right through rich cheese and butter.',
    tryWith: 'aged Comté, sourdough, and smoked salmon bowls',
  },
  {
    name: 'Pistachio Cream & Orange Blossom',
    why: 'Delicate, bakery-style richness without being cloying.',
    tryWith: 'warm croissants, financiers, or Greek yogurt & berries',
  },
];

// ── Latte Art Studio ────────────────────────────────────────────────────────

export type LattePattern =
  | 'microfoam'
  | 'monks_head'
  | 'heart'
  | 'tulip'
  | 'rosetta'
  | 'swan';

export interface LattePour {
  id: string;
  pattern: LattePattern;
  milkType: string;
  rating: number; // 1–5
  imageUrl?: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface LatteStageGuide {
  key: LattePattern;
  step: string;
  name: string;
  imageUrl: string;
  goal: string;
  cupTilt: string;
  pitcherHeight: string;
  flowRate: string;
  cues: string[];
}

export const LATTE_STAGES: LatteStageGuide[] = [
  {
    key: 'microfoam',
    step: '01',
    name: 'Pitcher Prep & Base',
    imageUrl: '/kitchen/latte/microfoam.png',
    goal: 'NanoFoamer PRO handles the microfoam — your job here is keeping it glossy during transfer and building a clean canvas.',
    cupTilt: '45° tilt toward your pouring pitcher',
    pitcherHeight: 'Start 2–3 inches high to dive cleanly under',
    flowRate: 'Slow, steady pencil-thin stream',
    cues: [
      'Use a lower NanoFoamer PRO program (Program 1–2 for silky latte-art milk; higher programs make thick foam that blobs).',
      'Transfer immediately into a pointed-spout pouring pitcher, tap once to pop stray bubbles, and swirl briskly until mirror-glossy.',
      'Pour high and slow into the tilted cup until ~55% full so the milk dives cleanly under the espresso or matcha without leaving white streaks.',
    ],
  },
  {
    key: 'monks_head',
    step: '02',
    name: "Monk's Head",
    imageUrl: '/kitchen/latte/monks_head.png',
    goal: 'Master setting a clean, centered white dot on the surface without dragging or smudging.',
    cupTilt: '45° → level as cup fills',
    pitcherHeight: 'High to set base → spout kissing surface',
    flowRate: 'Slow base, then medium push at center',
    cues: [
      'Pour high and slow into the center until ~55–60% full to build a smooth, even canvas.',
      'Drop the pitcher spout right down so it almost touches the liquid at the center of the cup.',
      'Increase flow slightly so white microfoam blooms into a crisp round circle, then lift cleanly straight up.',
    ],
  },
  {
    key: 'heart',
    step: '03',
    name: 'Classic Heart',
    imageUrl: '/kitchen/latte/heart.png',
    goal: 'Turn your Monk’s Head into a crisp, symmetrical heart with a clean pull-through.',
    cupTilt: '45° → gradually level to 0°',
    pitcherHeight: 'Spout kissing surface → lift 2" on pull-through',
    flowRate: 'Steady bloom → thin high stream to finish',
    cues: [
      'Set your base at ~60% full, then bring spout right down to the center of the surface.',
      'Hold steady as the white circle expands to fill the center (gently un-tilting the cup as it rises).',
      'Right before the rim, lift the pitcher 1–2 inches so the stream thins, and slice smoothly straight through to the far rim.',
    ],
  },
  {
    key: 'tulip',
    step: '04',
    name: 'Stacked Tulip',
    imageUrl: '/kitchen/latte/tulip.png',
    goal: 'Layer 2–3 crisp nested white petals by pausing and pushing gently into each stack.',
    cupTilt: '45° → level on final heart',
    pitcherHeight: 'Low at surface for every push → high on cut',
    flowRate: 'Confident pulses (pour, pause, push)',
    cues: [
      'After setting your base (~55%), drop low just past center and pour your first rounded petal, pushing slightly forward.',
      'Briefly stop the flow, shift slightly closer to you, drop low again, and pour the second petal into the first so it wraps around.',
      'Top with a tiny third dot, then lift high and pull cleanly through all layers.',
    ],
  },
  {
    key: 'rosetta',
    step: '05',
    name: 'Rosetta',
    imageUrl: '/kitchen/latte/rosetta.png',
    goal: 'Fluid, delicate feathered leaves created by a relaxed wrist wiggle as you drift backward.',
    cupTilt: '45° → level as you back out',
    pitcherHeight: 'Spout kissing the crema during wiggle',
    flowRate: 'Brisk, even flow while wiggling',
    cues: [
      'Start slightly lower (~50% base) so you have room to draw back across the cup.',
      'Drop low, bloom a small base, then gently wiggle your wrist side-to-side (not your whole arm) while slowly drifting backward.',
      'Pause briefly at the top to form a tiny heart tip, lift high, and slice cleanly down the spine.',
    ],
  },
  {
    key: 'swan',
    step: '06',
    name: 'Swan',
    imageUrl: '/kitchen/latte/swan.png',
    goal: 'Combine a half-rosetta wing with a graceful S-curve neck and mini heart head.',
    cupTilt: '45° → level on neck & head',
    pitcherHeight: 'Low for wing, slightly lifted for slender neck',
    flowRate: 'Medium wing → controlled thin neck',
    cues: [
      'Pour a slight angled rosetta on the right half of the cup to form the feathered wing.',
      'Instead of cutting straight through, curve smoothly along the left edge of the wing to sweep down and up into an S-shaped neck.',
      'Drop low at the top of the neck to place a tiny heart for the head, then lift and flick gently forward for the beak.',
    ],
  },
];

export interface LatteTroubleshootItem {
  id: string;
  symptom: string;
  cause: string;
  fix: string;
}

export const LATTE_TROUBLESHOOTING: LatteTroubleshootItem[] = [
  {
    id: 'blob',
    symptom: 'Big white cloud or stiff blob',
    cause: 'Foam was slightly too thick, separated while sitting, or poured from a wide rim instead of a pointed spout.',
    fix: 'Drop one NanoFoamer PRO program lower (Program 1–2), transfer into a spouted pitcher, and swirl vigorously right before pouring.',
  },
  {
    id: 'sank',
    symptom: 'Milk sank right under the surface',
    cause: 'Spout was too high when starting the art, or cup wasn’t tilted enough to bring the liquid close.',
    fix: 'Tilt the cup a full 45° so the pitcher spout literally kisses the surface, and push with a slightly more confident flow.',
  },
  {
    id: 'dragged',
    symptom: 'Art dragged / stretched during pull-through',
    cause: 'Pitcher stayed too low or stream stayed too thick while slicing through the heart or tulip.',
    fix: 'Lift the pitcher a full 2 inches higher and slow the flow to a thin thread before slicing straight across to the far rim.',
  },
  {
    id: 'matcha',
    symptom: 'Matcha art blurs or loses contrast',
    cause: 'Matcha has less surface tension than espresso crema, so a watery base lets microfoam spread quickly.',
    fix: 'Keep your matcha concentrate tight (2g sifted in ~25–30ml water), whisk smooth, and pour immediately after swirling your milk.',
  },
  {
    id: 'offcenter',
    symptom: 'Pattern came out crooked or cramped',
    cause: 'Cup wasn’t angled squarely toward the pitcher spout, or the base was filled too high before starting the art.',
    fix: 'Align the cup handle straight toward you (or 3 o’clock), drop low to start around 55% full, and keep your wrist centered.',
  },
];

export const DAILY_DRINK_RATIOS = [
  {
    name: 'Flat White / Latte',
    ratio: '18g in → 36g out · 130–170ml milk',
    note: 'Swirl espresso to smooth crema before pouring.',
  },
  {
    name: "Rocky's Matcha",
    ratio: '2g sifted · 30ml 175°F water · 150ml milk',
    note: 'Whisk briskly in a W-motion until glossy jade microfoam forms.',
  },
  {
    name: 'Dishoom House Chai',
    ratio: 'Assam + crushed cardamom & ginger · whole milk',
    note: 'Simmer spices first, add tea & milk, and bring to a gentle rise.',
  },
];
