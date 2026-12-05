import type { Recipe, Ingredient, InstructionStep } from '../types/recipe';

// Regex helper to detect minute durations in recipe text (e.g. "cook for 15 minutes", "20-25 min", "1 hour")
export function extractTimerMinutes(text: string): number | null {
  const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hour|hr|hrs)/i);
  if (hourMatch) {
    const hours = parseFloat(hourMatch[1]);
    const minMatch = text.match(/(\d+)\s*(?:minute|min|mins)/i);
    const mins = minMatch ? parseInt(minMatch[1], 10) : 0;
    return Math.round(hours * 60 + mins);
  }

  // Range match e.g. "15 to 20 minutes" or "15-20 mins"
  const rangeMatch = text.match(/(\d+)\s*(?:-|to)\s*(\d+)\s*(?:minute|min|mins)/i);
  if (rangeMatch) {
    return parseInt(rangeMatch[1], 10);
  }

  const singleMatch = text.match(/(\d+)\s*(?:minute|min|mins)/i);
  if (singleMatch) {
    return parseInt(singleMatch[1], 10);
  }

  return null;
}

// Simple heuristic parser for raw text (works 100% offline with zero APIs)
export function parseRecipeFromTextFallback(rawText: string): Partial<Recipe> {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return {
      title: 'Untitled Recipe',
      ingredients: [],
      instructions: [],
      servings: 2,
      tags: [],
    };
  }

  // Extract title
  let title = lines[0].replace(/^[#*-\s]+/, '').trim();
  if (title.toLowerCase().startsWith('recipe:') || title.toLowerCase().startsWith('title:')) {
    title = title.replace(/^(?:recipe|title):\s*/i, '');
  }

  let inIngredients = false;
  let inInstructions = false;
  let currentIngredientSection: string | null = null;
  const ingredients: Ingredient[] = [];
  const instructions: InstructionStep[] = [];
  const tags: string[] = [];
  let servings = 2;
  let prepTimeMinutes: number | undefined = undefined;
  let cookTimeMinutes: number | undefined = undefined;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();

    if (
      lower.includes('ingredient') ||
      lower.startsWith('you will need') ||
      lower.startsWith('what you need')
    ) {
      inIngredients = true;
      inInstructions = false;
      continue;
    }

    if (
      lower.includes('instruction') ||
      lower.includes('direction') ||
      lower.includes('method') ||
      lower.includes('preparation') ||
      lower.startsWith('how to make')
    ) {
      inIngredients = false;
      inInstructions = true;
      continue;
    }

    if (lower.includes('serving') || lower.includes('yield')) {
      const match = line.match(/(\d+)/);
      if (match) servings = parseInt(match[1], 10);
      continue;
    }

    if (lower.includes('prep time')) {
      const mins = extractTimerMinutes(line);
      if (mins) prepTimeMinutes = mins;
      continue;
    }

    if (lower.includes('cook time') || lower.includes('total time')) {
      const mins = extractTimerMinutes(line);
      if (mins) cookTimeMinutes = mins;
      continue;
    }

    if (inIngredients && !inInstructions) {
      const isSubheader =
        /^\[.+\]$/.test(line) ||
        /^#{1,4}\s+/.test(line) ||
        (line.endsWith(':') && !/^\d/.test(line)) ||
        lower.startsWith('for the ') ||
        /^(?:crust|dough|filling|glaze|frosting|sauce|dressing|topping|marinade|batter|fonduta|pasta|syrup|garnish):?$/i.test(
          line
        );

      if (isSubheader) {
        currentIngredientSection = line
          .replace(/^[#*-\s]+/, '')
          .replace(/[:[\]]/g, '')
          .trim();
        continue;
      }

      const cleaned = line.replace(/^[•*\-\d.]+\s*/, '').trim();
      if (cleaned.length > 1) {
        ingredients.push({
          id: `ing-${ingredients.length + 1}-${Date.now()}`,
          name: cleaned,
          originalText: cleaned,
          section: currentIngredientSection,
        });
      }
    } else if (inInstructions) {
      const cleaned = line.replace(/^[\d.)\-\s]+/, '').trim();
      if (cleaned.length > 2) {
        const stepNum = instructions.length + 1;
        instructions.push({
          id: `step-${stepNum}-${Date.now()}`,
          stepNumber: stepNum,
          instruction: cleaned,
          timerMinutes: extractTimerMinutes(cleaned),
        });
      }
    } else {
      if (
        /^[•*-]\s+/.test(line) ||
        /^\d+\s*(?:g|ml|tbsp|tsp|cup|cups|oz|lb|clove|slice|piece)/i.test(line)
      ) {
        const cleaned = line.replace(/^[•*\-\s]+/, '').trim();
        ingredients.push({
          id: `ing-${ingredients.length + 1}-${Date.now()}`,
          name: cleaned,
          originalText: cleaned,
          section: currentIngredientSection,
        });
      } else if (/^\d+[.)]\s+/.test(line)) {
        const cleaned = line.replace(/^\d+[.)]\s*/, '').trim();
        const stepNum = instructions.length + 1;
        instructions.push({
          id: `step-${stepNum}-${Date.now()}`,
          stepNumber: stepNum,
          instruction: cleaned,
          timerMinutes: extractTimerMinutes(cleaned),
        });
      }
    }
  }

  const allText = rawText.toLowerCase();
  if (allText.includes('pasta') || allText.includes('spaghetti')) tags.push('Pasta');
  if (
    allText.includes('breakfast') ||
    allText.includes('morning') ||
    allText.includes('granola') ||
    allText.includes('egg')
  ) {
    tags.push('Morning');
  }
  if (allText.includes('salad') || allText.includes('greens')) tags.push('Salad');
  if (
    allText.includes('bake') ||
    allText.includes('cake') ||
    allText.includes('cookie') ||
    allText.includes('sourdough')
  ) {
    tags.push('Baking');
  }
  if (
    (cookTimeMinutes && cookTimeMinutes <= 25) ||
    allText.includes('quick') ||
    allText.includes('15 minute')
  ) {
    tags.push('Quick');
  }

  return {
    title,
    servings,
    prepTimeMinutes: prepTimeMinutes || 10,
    cookTimeMinutes: cookTimeMinutes || 15,
    tags: tags.length ? tags : ['Savory'],
    ingredients: ingredients.length
      ? ingredients
      : [{ id: 'ing-1', name: 'See instructions', originalText: 'See instructions' }],
    instructions: instructions.length
      ? instructions
      : [{ id: 'step-1', stepNumber: 1, instruction: rawText }],
  };
}

// Call Gemini 2.5 Flash via standard fetch using Google AI Studio free key
export async function parseWithGemini(
  content: string,
  apiKey: string,
  _isUrl: boolean = false
): Promise<Partial<Recipe>> {
  const prompt = `You are a minimalist culinary editor for an archival recipe collection.
Extract or convert the following text or recipe content into clean, structured JSON.
Strip all fluff, personal life stories, ads, and filler.

CONTENT:
${content}

Return ONLY a valid JSON object matching this TypeScript structure, with no markdown code fences:
{
  "title": "string (clean, elegant title)",
  "summary": "string (1-2 sentence aesthetic culinary description)",
  "source": "string (name of creator, TikTok handle, or website)",
  "prepTimeMinutes": number,
  "cookTimeMinutes": number,
  "servings": number,
  "tags": ["Morning"|"Bread"|"Pastry"|"Sweets"|"Savory"|"Pasta"|"Salad"|"Quick"|"Vegetarian"],
  "ingredients": [
    {
      "name": "string (e.g. whole milk ricotta)",
      "amount": number or null (e.g. 250 or 1.5),
      "unit": "string or null (e.g. g, cups, tbsp)",
      "originalText": "string (e.g. 250g fresh whole milk ricotta)",
      "section": "string or null (group/subheading if ingredients are divided into components, e.g. 'Dough', 'Filling', 'Glaze', 'Fonduta')"
    }
  ],
  "instructions": [
    {
      "stepNumber": number,
      "instruction": "string (clear, concise technique)",
      "timerMinutes": number or null (if step involves baking/simmering/resting for specific minutes)
    }
  ],
  "notes": "string or null (chef tip or substitution)"
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawJson) {
    throw new Error('No response returned from Gemini');
  }

  const parsed = JSON.parse(rawJson);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ingredients: Ingredient[] = (parsed.ingredients || []).map((ing: any, idx: number) => ({
    id: `ing-${idx + 1}-${Date.now()}`,
    name: ing.name || 'Ingredient',
    amount: typeof ing.amount === 'number' ? ing.amount : null,
    unit: ing.unit || null,
    originalText:
      ing.originalText || `${ing.amount || ''} ${ing.unit || ''} ${ing.name || ''}`.trim(),
    section: ing.section || null,
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const instructions: InstructionStep[] = (parsed.instructions || []).map((st: any, idx: number) => ({
    id: `step-${idx + 1}-${Date.now()}`,
    stepNumber: st.stepNumber || idx + 1,
    instruction: st.instruction,
    timerMinutes: st.timerMinutes || null,
  }));

  return {
    title: parsed.title || 'Untitled Dish',
    summary: parsed.summary,
    source: parsed.source,
    prepTimeMinutes: parsed.prepTimeMinutes || 10,
    cookTimeMinutes: parsed.cookTimeMinutes || 15,
    servings: parsed.servings || 2,
    tags: Array.isArray(parsed.tags) ? parsed.tags : ['Savory'],
    ingredients,
    instructions,
    notes: parsed.notes || undefined,
  };
}

// Local suggestion generator (works offline without API)
export function generateLocalSuggestion(prompt: string, recipes: Recipe[]): string {
  const lowerPrompt = prompt.toLowerCase();
  const words = lowerPrompt
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const scored = recipes
    .map((r) => {
      const haystack = `${r.title} ${r.summary || ''} ${r.tags.join(' ')} ${r.ingredients
        .map((i) => `${i.name} ${i.originalText}`)
        .join(' ')}`.toLowerCase();
      let score = 0;
      for (const w of words) {
        if (haystack.includes(w)) score += 1;
      }
      return { recipe: r, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    const top = scored.slice(0, 3);
    const lines = top.map(({ recipe }) => {
      const total = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);
      const timeStr = total > 0 ? ` (~${total}m)` : '';
      return `• ${recipe.title}${timeStr} — ${recipe.summary || recipe.tags.join(', ') || 'From your archive'}`;
    });
    return `Matched from your recipe archive:\n\n${lines.join('\n')}\n\nTip: Add a free Google AI Studio key in Settings for bespoke culinary pairings and variations.`;
  }

  return `A simple archival classic: toast thick sourdough in olive oil or cultured butter, top with whipped ricotta or labneh, shaved seasonal produce, a drizzle of honey, and flaky salt.\n\nAdd a free Google AI Studio key in Settings for personalized culinary notes drawn from your collection.`;
}
