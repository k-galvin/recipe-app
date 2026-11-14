import { Recipe } from "@/types/recipe";

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: "atelier-avocado-mad",
    title: "Avocado Mad on Dense Danish Rye",
    summary: "The defining dish created by Frederik Bille Brahe at Atelier September. Thinly fanned avocado, cultured butter, chives, and espelette pepper over dark rugbrød.",
    source: "Atelier September",
    prepTimeMinutes: 5,
    cookTimeMinutes: 0,
    servings: 1,
    tags: ["Morning", "Quick", "No-Cook"],
    imageUrl: "/images/avocado-mad.jpg",
    ingredients: [
      { id: "i1", name: "Danish sourdough rye bread (Rugbrød)", amount: 1, unit: "thick slice", originalText: "1 thick slice of Danish seeded rye bread (rugbrød)" },
      { id: "i2", name: "Cultured salted butter", amount: 1, unit: "generous tbsp", originalText: "1 generous tbsp room-temperature Danish cultured butter" },
      { id: "i3", name: "Ripe avocado", amount: 1, unit: "medium", originalText: "1 perfectly ripe Hass avocado, sliced paper-thin" },
      { id: "i4", name: "Fresh chives", amount: 1, unit: "tbsp", originalText: "1 tbsp finely snipped fresh chives" },
      { id: "i5", name: "Piment d'Espelette or Aleppo pepper", amount: 1, unit: "pinch", originalText: "Pinch of Piment d'Espelette or mild chili flakes" },
      { id: "i6", name: "Flaky sea salt (Læsø or Maldon)", amount: 1, unit: "pinch", originalText: "Coarse flaky sea salt" },
      { id: "i7", name: "Lemon", amount: 0.25, unit: "lemon", originalText: "A few drops of fresh lemon juice" }
    ],
    instructions: [
      { id: "s1", stepNumber: 1, instruction: "Spread the room-temperature cultured butter generously from edge to edge across the dark rye bread." },
      { id: "s2", stepNumber: 2, instruction: "Cut the avocado in half, remove the pit, and peel each half gently. Lay flat on a cutting board and slice very thinly crosswise." },
      { id: "s3", stepNumber: 3, instruction: "Using the flat of your knife, gently fan out the avocado slices into a clean, overlapping ribbon and lay across the buttered rye." },
      { id: "s4", stepNumber: 4, instruction: "Finish with a few drops of lemon juice, a shower of finely snipped chives, flaky sea salt, and a dusting of Piment d'Espelette." }
    ],
    notes: "Do not toast the rugbrød—it should be soft, dense, and fragrant with seeds.",
    createdAt: "2026-11-14T10:00:00.000Z",
    favorite: true,
  },
  {
    id: "atelier-grapefruit-granola",
    title: "Kyoto Grapefruit with Cardamom Granola & Mint",
    summary: "The iconic citrus plate at Atelier September in Copenhagen. Bitter-sweet pink grapefruit carved into glistening jewels, fresh labneh, and cardamom crunch.",
    source: "Atelier September",
    prepTimeMinutes: 8,
    cookTimeMinutes: 0,
    servings: 1,
    tags: ["Morning", "Quick", "No-Cook"],
    imageUrl: "/images/kyoto-grapefruit.jpg",
    ingredients: [
      { id: "i1", name: "Pink grapefruit", amount: 1, unit: "large", originalText: "1 large pink grapefruit, segmented with all white pith removed" },
      { id: "i2", name: "Thick unsweetened labneh or Greek yogurt", amount: 1, unit: "cup", originalText: "1 cup cold whole milk labneh or strained Greek yogurt" },
      { id: "i3", name: "Cardamom & toasted oat granola", amount: 0.5, unit: "cup", originalText: "1/2 cup coarse cardamom granola" },
      { id: "i4", name: "Raw wildflower honey", amount: 1.5, unit: "tbsp", originalText: "1.5 tbsp raw wildflower honey" },
      { id: "i5", name: "Fresh mint", amount: 4, unit: "leaves", originalText: "4 fresh mint leaves, torn by hand" },
      { id: "i6", name: "Flaky sea salt", amount: 1, unit: "pinch", originalText: "Flaky sea salt (Maldon)" }
    ],
    instructions: [
      { id: "s1", stepNumber: 1, instruction: "Cut top and bottom off the grapefruit. Stand upright and carve away peel and white pith completely. Carefully slice between membranes to free clean segments." },
      { id: "s2", stepNumber: 2, instruction: "Spoon cold labneh into a shallow ceramic bowl, spreading with the back of a spoon into an off-center pool." },
      { id: "s3", stepNumber: 3, instruction: "Arrange the glistening grapefruit segments over the yogurt. Scatter cardamom granola and torn mint leaves." },
      { id: "s4", stepNumber: 4, instruction: "Finish with a ribbon of raw honey and a pinch of flaky salt." }
    ],
    notes: "Chilling the grapefruit prior to slicing keeps the citrus clean and crisp.",
    createdAt: "2026-11-12T09:00:00.000Z",
    favorite: true,
  },
  {
    id: "lido-morning-plate",
    title: "Sourdough, Whipped Butter & Soft Egg",
    summary: "The quintessential Copenhagen morning plate from Chiara Barla at Lido and Apotek 57. High-hydration sourdough with cultured butter, aged cheese, and an exact six-minute egg.",
    source: "Lido / Apotek 57",
    prepTimeMinutes: 5,
    cookTimeMinutes: 7,
    servings: 1,
    tags: ["Morning", "Quick", "Eggs"],
    imageUrl: "/images/morning-egg-plate.jpg",
    ingredients: [
      { id: "i1", name: "Country sourdough bun or slice", amount: 1, unit: "piece", originalText: "1 fresh high-hydration sourdough bun or thick slice" },
      { id: "i2", name: "Cold-fermented farm egg", amount: 1, unit: "large", originalText: "1 large pasture-raised egg at room temperature" },
      { id: "i3", name: "Whipped salted butter", amount: 2, unit: "tbsp", originalText: "2 tbsp whipped salted butter, room temperature" },
      { id: "i4", name: "Midsommer or aged Comté cheese", amount: 40, unit: "g", originalText: "40g shaved aged cheese (Midsommer, Vesterhavsost, or Comté)" },
      { id: "i5", name: "Persian cucumber", amount: 0.5, unit: "cucumber", originalText: "1/2 crisp cucumber, shaved into thin ribbons" },
      { id: "i6", name: "Flaky sea salt & coarse black pepper", amount: 1, unit: "pinch", originalText: "Flaky sea salt and freshly cracked black pepper" }
    ],
    instructions: [
      { id: "s1", stepNumber: 1, instruction: "Bring a small pot of water to a rolling boil. Gently lower the egg with a spoon and boil for exactly 6 minutes and 30 seconds.", timerMinutes: 6.5 },
      { id: "s2", stepNumber: 2, instruction: "Immediately transfer the egg to an ice bath or run under ice-cold water for 1 minute to stop cooking, then peel carefully." },
      { id: "s3", stepNumber: 3, instruction: "Slice the warm sourdough in half. Place a generous mound of whipped butter in a shallow ceramic dish." },
      { id: "s4", stepNumber: 4, instruction: "Serve the peeled soft egg in an egg cup, sliced open to reveal the jammy yolk. Season with salt, pepper, and accompany with shaved cheese and cucumber ribbons." }
    ],
    notes: "The egg yolk should be molten and custard-like, never runny or chalky.",
    createdAt: "2026-11-13T12:00:00.000Z",
    favorite: false,
  },
  {
    id: "riviera-savory-ricotta-toast",
    title: "Whipped Ricotta, Jammy Datterini & Confit Garlic on Sourdough",
    summary: "Chiara Barla's signature Italian-Nordic balance at Riviera in Indre By. Whipped lemon ricotta, slow-roasted sweet tomatoes, and warm olive oil.",
    source: "Riviera",
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    servings: 2,
    tags: ["Midday", "Vegetarian", "Sourdough"],
    imageUrl: "/images/ricotta-toast.jpg",
    ingredients: [
      { id: "i1", name: "Sweet cherry or datterini tomatoes", amount: 250, unit: "g", originalText: "250g sweet datterini or cherry tomatoes" },
      { id: "i2", name: "Whole-milk sheep or cow ricotta", amount: 200, unit: "g", originalText: "200g drained fresh whole-milk ricotta" },
      { id: "i3", name: "Rustic sourdough bread", amount: 2, unit: "slices", originalText: "2 thick slices rustic sourdough bread" },
      { id: "i4", name: "Extra virgin olive oil", amount: 3, unit: "tbsp", originalText: "3 tbsp cold-pressed olive oil" },
      { id: "i5", name: "Garlic cloves", amount: 2, unit: "cloves", originalText: "2 garlic cloves (1 smashed for roasting, 1 cut to rub on toast)" },
      { id: "i6", name: "Fresh oregano or thyme", amount: 3, unit: "sprigs", originalText: "3 sprigs fresh thyme or wild oregano" },
      { id: "i7", name: "Organic lemon zest", amount: 0.5, unit: "tsp", originalText: "1/2 tsp finely grated lemon zest" }
    ],
    instructions: [
      { id: "s1", stepNumber: 1, instruction: "Preheat oven to 200°C (400°F). Toss tomatoes with smashed garlic, olive oil, thyme, and sea salt in an enamel or cast-iron dish.", timerMinutes: 5 },
      { id: "s2", stepNumber: 2, instruction: "Roast until skins wrinkle and blister and tomato sugars caramelize into a rich red oil, about 20 minutes.", timerMinutes: 20 },
      { id: "s3", stepNumber: 3, instruction: "Whip the ricotta with lemon zest, 1 tbsp olive oil, and sea salt with a fork or small whisk until light and airy." },
      { id: "s4", stepNumber: 4, instruction: "Toast sourdough until deep golden and crackling. Rub the surface lightly with the cut garlic clove." },
      { id: "s5", stepNumber: 5, instruction: "Spoon whipped ricotta onto the warm bread, top with warm jammy tomatoes and spoonfuls of aromatic roasting oil." }
    ],
    notes: "Let the roasted tomatoes sit for 3 minutes before spooning over ricotta so the temperature contrast is warm, not scalding.",
    createdAt: "2026-11-10T11:00:00.000Z",
    favorite: false,
  }
];
