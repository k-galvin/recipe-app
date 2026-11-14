import { NextResponse } from "next/server";
import { Recipe } from "@/types/recipe";

export async function POST(req: Request) {
  try {
    const { prompt, recipes, apiKey } = await req.json();
    const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    // 1. If Gemini API key is provided, use Google AI Studio Gemini 2.5 Flash
    if (effectiveApiKey) {
      const recipeSummaries = (recipes || []).map((r: Recipe) => ({
        id: r.id,
        title: r.title,
        tags: r.tags,
        ingredients: r.ingredients.map((i) => i.name),
      }));

      const systemPrompt = `You are the resident culinary director at a chic Copenhagen day cafe (like Atelier September, Lido, or Riviera).
You speak in a warm, understated, inspiring, and concise culinary voice.
The user has a personal recipe archive. Below is their saved recipe collection:
${JSON.stringify(recipeSummaries, null, 2)}

User question or request:
"${prompt}"

Instructions:
- Provide thoughtful, creative, and succinct advice or recipe suggestions.
- If recommending one of their saved recipes, mention its exact title clearly.
- If recommending a new technique, flavor pairing, or substitution, keep it elegant, seasonal, and uncluttered.
- Keep formatting clean with short paragraphs or minimal bullet points. Avoid robotic lists or corporate tone.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${effectiveApiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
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
          return NextResponse.json({ suggestion: reply, poweredBy: "gemini" });
        }
      }
    }

    // 2. Intelligent local fallback if no API key is entered
    const lowerPrompt = prompt.toLowerCase();
    const matchedRecipes: Recipe[] = [];

    (recipes || []).forEach((r: Recipe) => {
      const text = `${r.title} ${r.tags.join(" ")} ${r.ingredients.map((i) => i.name).join(" ")}`.toLowerCase();
      // Match key words from user prompt
      const words = lowerPrompt.split(/\s+/).filter((w: string) => w.length > 3);
      const hasMatch = words.some((w: string) => text.includes(w));
      if (hasMatch) matchedRecipes.push(r);
    });

    if (matchedRecipes.length > 0) {
      const topPick = matchedRecipes[0];
      return NextResponse.json({
        suggestion: `Based on what you're thinking, **${topPick.title}** is an ideal match from your archive. It takes about ${(topPick.prepTimeMinutes || 0) + (topPick.cookTimeMinutes || 0)} minutes and pairs beautifully with crisp greens and a warm beverage.`,
        poweredBy: "local",
      });
    }

    return NextResponse.json({
      suggestion: `A simple classic: toast thick sourdough in good olive oil or salted butter. Top with creamy cheese (ricotta or labneh), shaved seasonal produce, a drizzle of honey, and flaky salt. Add your free Google AI Studio key in Settings for personalized culinary suggestions!`,
      poweredBy: "local",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to generate suggestions" },
      { status: 500 }
    );
  }
}
