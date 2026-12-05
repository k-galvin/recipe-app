import { parseWithGemini, parseRecipeFromTextFallback } from '../src/lib/parser';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(req: Request): Promise<Response> {
  try {
    const { text, apiKey } = (await req.json()) as { text?: string; apiKey?: string };
    if (!text || typeof text !== 'string') {
      return jsonResponse({ error: 'Text is required' }, 400);
    }

    const effectiveKey = apiKey || process.env.GEMINI_API_KEY;

    if (effectiveKey) {
      try {
        const recipe = await parseWithGemini(text, effectiveKey);
        return jsonResponse({ recipe, method: 'gemini' });
      } catch (err) {
        console.warn('Gemini parse failed, falling back to local regex:', err);
      }
    }

    const fallback = parseRecipeFromTextFallback(text);
    return jsonResponse({ recipe: fallback, method: 'fallback' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to parse text';
    return jsonResponse({ error: message }, 500);
  }
}
