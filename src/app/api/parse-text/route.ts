import { NextResponse } from "next/server";
import { parseWithGemini, parseRecipeFromTextFallback } from "@/lib/parser";

export async function POST(req: Request) {
  try {
    const { text, apiKey } = await req.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const effectiveKey = apiKey || process.env.GEMINI_API_KEY;

    if (effectiveKey) {
      try {
        const recipe = await parseWithGemini(text, effectiveKey);
        return NextResponse.json({ recipe, method: "gemini" });
      } catch (err: any) {
        console.warn("Gemini parse failed, falling back to local regex:", err);
      }
    }

    const fallback = parseRecipeFromTextFallback(text);
    return NextResponse.json({ recipe: fallback, method: "fallback" });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to parse text" },
      { status: 500 }
    );
  }
}
