import type { Recipe } from '../src/types/recipe';
import { generateLocalSuggestion } from '../src/lib/parser';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(req: Request): Promise<Response> {
  try {
    const { prompt, recipes, apiKey } = (await req.json()) as {
      prompt?: string;
      recipes?: Recipe[];
      apiKey?: string;
    };
    const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;

    if (!prompt) {
      return jsonResponse({ error: 'Prompt is required' }, 400);
    }

    if (effectiveApiKey) {
      const recipeSummaries = (recipes || []).map((r: Recipe) => ({
        id: r.id,
        title: r.title,
        tags: r.tags,
        ingredients: r.ingredients.map((i) => i.name),
      }));

      const systemPrompt = `You are the resident culinary editor for an archival personal recipe repository.
You speak in a warm, understated, inspiring, and concise culinary voice.
Below is the user's saved recipe collection:
${JSON.stringify(recipeSummaries, null, 2)}

User question or request:
"${prompt}"

Instructions:
- Provide thoughtful, creative, and succinct advice or recipe suggestions.
- If recommending one of their saved recipes, mention its exact title clearly.
- If recommending a new technique, flavor pairing, or substitution, keep it elegant, seasonal, and uncluttered.
- Keep formatting clean with short paragraphs or minimal bullet points.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${effectiveApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 500,
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          return jsonResponse({ suggestion: reply, poweredBy: 'gemini' });
        }
      }
    }

    const suggestion = generateLocalSuggestion(prompt, recipes || []);
    return jsonResponse({ suggestion, poweredBy: 'local' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate suggestions';
    return jsonResponse({ error: message }, 500);
  }
}
