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
    id: "atelier-almond-pancakes",
    title: "Financier Almond Pancakes with Warm Blueberries",
    summary: "Atelier September's famous morning pancakes. Dense yet cloud-like with finely ground almond flour and browned butter, crowned with simmering wild blueberries.",
    source: "Atelier September",
    prepTimeMinutes: 10,
    cookTimeMinutes: 12,
    servings: 2,
    tags: ["Morning", "Sweet", "Baking"],
    imageUrl: "/images/almond-pancakes.jpg",
    ingredients: [
      { id: "i1", name: "Blanched almond flour", amount: 100, unit: "g", originalText: "100g finely ground blanched almond flour" },
      { id: "i2", name: "Pastry or all-purpose flour", amount: 60, unit: "g", originalText: "60g fine organic flour" },
      { id: "i3", name: "Eggs", amount: 2, unit: "large", originalText: "2 large pasture-raised eggs, separated" },
      { id: "i4", name: "Cultured unsalted butter", amount: 45, unit: "g", originalText: "45g butter, browned until nutty" },
      { id: "i5", name: "Whole milk", amount: 120, unit: "ml", originalText: "120ml whole milk or buttermilk" },
      { id: "i6", name: "Cane sugar", amount: 2, unit: "tbsp", originalText: "2 tbsp raw cane sugar" },
      { id: "i7", name: "Wild blueberries", amount: 150, unit: "g", originalText: "150g wild blueberries simmered with 1 tbsp maple syrup" },
      { id: "i8", name: "Heavy cream or creme fraiche", amount: 100, unit: "ml", originalText: "100ml cold heavy cream, whipped with a pinch of vanilla" }
    ],
    instructions: [
      { id: "s1", stepNumber: 1, instruction: "Brown the butter in a small pan over medium heat until foamy and golden-brown with a nutty hazelnut aroma. Remove from heat and cool slightly.", timerMinutes: 3 },
      { id: "s2", stepNumber: 2, instruction: "Whisk the dry ingredients together: almond flour, flour, sugar, baking powder, and a pinch of salt." },
      { id: "s3", stepNumber: 3, instruction: "In a separate bowl, whisk egg yolks, milk, and the cooled browned butter. Stir into the dry ingredients." },
      { id: "s4", stepNumber: 4, instruction: "Whip egg whites to soft peaks and gently fold into the batter to create an airy, souffled texture." },
      { id: "s5", stepNumber: 5, instruction: "Ladle palm-sized rounds into a lightly buttered skillet over low-medium heat. Cook until small bubbles appear, flip, and cook until golden.", timerMinutes: 6 },
      { id: "s6", stepNumber: 6, instruction: "Stack high and ladle warm wild blueberries with their juices over the top, accompanied by cold whipped cream." }
    ],
    notes: "Whipping the egg whites separately gives the almond batter its signature marshmallow-like interior.",
    createdAt: "2026-11-14T09:30:00.000Z",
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
    favorite: false,
  }
];
