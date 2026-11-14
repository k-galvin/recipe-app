import { NextResponse } from "next/server";
import { parseRecipeFromTextFallback, parseWithGemini } from "@/lib/parser";
import { Recipe, Ingredient, InstructionStep } from "@/types/recipe";

// Helper to convert ISO 8601 durations like PT20M, PT1H30M to minutes
function parseDurationToMinutes(duration?: string): number | undefined {
  if (!duration || typeof duration !== "string") return undefined;
  const match = duration.match(/P(?:T(?:(\d+)H)?(?:(\d+)M)?)?/i);
  if (!match) return undefined;
  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const total = hours * 60 + minutes;
  return total > 0 ? total : undefined;
}

export async function POST(req: Request) {
  try {
    const { url, geminiKey } = await req.json();
    const effectiveGeminiKey = geminiKey || process.env.GEMINI_API_KEY;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "A valid URL is required" }, { status: 400 });
    }

    // Fetch page HTML
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Could not fetch website (HTTP ${response.status})` },
        { status: 400 }
      );
    }

    const html = await response.text();

    // 1. Try to find Schema.org ld+json Recipe
    const jsonLdRegex = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let match;
    let foundRecipeData: any = null;

    while ((match = jsonLdRegex.exec(html)) !== null) {
      try {
        const parsed = JSON.parse(match[1]);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item["@type"] === "Recipe" || (Array.isArray(item["@type"]) && item["@type"].includes("Recipe"))) {
              foundRecipeData = item;
              break;
            }
          }
        } else if (parsed["@type"] === "Recipe" || (Array.isArray(parsed["@type"]) && parsed["@type"].includes("Recipe"))) {
          foundRecipeData = parsed;
          break;
        } else if (parsed["@graph"] && Array.isArray(parsed["@graph"])) {
          for (const item of parsed["@graph"]) {
            if (item["@type"] === "Recipe" || (Array.isArray(item["@type"]) && item["@type"].includes("Recipe"))) {
              foundRecipeData = item;
              break;
            }
          }
        }
      } catch {
        // Continue searching
      }
      if (foundRecipeData) break;
    }

    if (foundRecipeData) {
      // Parse Schema.org directly
      const title = foundRecipeData.name || "Imported Recipe";
      const summary = foundRecipeData.description || "";
      let imageUrl = "";
      if (typeof foundRecipeData.image === "string") {
        imageUrl = foundRecipeData.image;
      } else if (Array.isArray(foundRecipeData.image) && foundRecipeData.image.length > 0) {
        imageUrl = typeof foundRecipeData.image[0] === "string" ? foundRecipeData.image[0] : foundRecipeData.image[0].url || "";
      } else if (foundRecipeData.image?.url) {
        imageUrl = foundRecipeData.image.url;
      }

      const prepTimeMinutes = parseDurationToMinutes(foundRecipeData.prepTime) || 10;
      const cookTimeMinutes = parseDurationToMinutes(foundRecipeData.cookTime) || 15;

      let servings = 2;
      if (foundRecipeData.recipeYield) {
        const yieldStr = Array.isArray(foundRecipeData.recipeYield)
          ? foundRecipeData.recipeYield[0]
          : String(foundRecipeData.recipeYield);
        const num = yieldStr.match(/(\d+)/);
        if (num) servings = parseInt(num[1], 10);
      }

      // Ingredients
      const rawIngredients = foundRecipeData.recipeIngredient || [];
      const ingredients: Ingredient[] = [];
      let currentSection: string | null = null;

      for (let idx = 0; idx < rawIngredients.length; idx++) {
        const ingStr = String(rawIngredients[idx] || "").trim();
        if (!ingStr) continue;

        // Check if item is actually a section heading (e.g. "For the crust:", "[Filling]")
        const isHeader =
          /^\[.+\]$/.test(ingStr) ||
          /^#{1,4}\s+/.test(ingStr) ||
          (ingStr.endsWith(":") && !/^\d/.test(ingStr)) ||
          ingStr.toLowerCase().startsWith("for the ") ||
          /^(?:crust|dough|filling|glaze|frosting|sauce|dressing|topping|marinade|batter|fonduta|pasta|syrup|garnish):?$/i.test(ingStr);

        if (isHeader) {
          currentSection = ingStr.replace(/^[#*-\s]+/, "").replace(/[:\[\]]/g, "").trim();
          continue;
        }

        ingredients.push({
          id: `ing-${idx + 1}-${Date.now()}`,
          name: ingStr,
          originalText: ingStr,
          section: currentSection,
        });
      }

      // Instructions
      const rawInstructions = foundRecipeData.recipeInstructions || [];
      const instructions: InstructionStep[] = [];

      let stepNum = 1;
      const processStep = (item: any) => {
        let text = "";
        if (typeof item === "string") {
          text = item;
        } else if (item.text) {
          text = item.text;
        } else if (item.itemListElement && Array.isArray(item.itemListElement)) {
          item.itemListElement.forEach(processStep);
          return;
        }
        if (text) {
          const cleanText = text.replace(/<[^>]*>/g, "").trim();
          instructions.push({
            id: `step-${stepNum}-${Date.now()}`,
            stepNumber: stepNum,
            instruction: cleanText,
            timerMinutes: null,
          });
          stepNum++;
        }
      };

      if (Array.isArray(rawInstructions)) {
        rawInstructions.forEach(processStep);
      } else if (typeof rawInstructions === "string") {
        processStep(rawInstructions);
      }

      let source = new URL(url).hostname.replace(/^www\./, "");
      if (foundRecipeData.author?.name) {
        source = foundRecipeData.author.name;
      }

      return NextResponse.json({
        recipe: {
          title,
          summary,
          source,
          sourceUrl: url,
          prepTimeMinutes,
          cookTimeMinutes,
          servings,
          tags: ["Imported", "Web"],
          imageUrl: imageUrl || undefined,
          ingredients,
          instructions,
        },
        method: "schema.org",
      });
    }

    // 2. If no Schema.org, strip HTML and try Gemini (if key available) or fallback
    const strippedText = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
      .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, "")
      .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 10000); // Truncate to reasonable length

    if (effectiveGeminiKey) {
      try {
        const geminiRecipe = await parseWithGemini(strippedText, effectiveGeminiKey, true);
        return NextResponse.json({
          recipe: {
            ...geminiRecipe,
            sourceUrl: url,
            source: new URL(url).hostname.replace(/^www\./, ""),
          },
          method: "gemini",
        });
      } catch (err: any) {
        console.warn("Gemini parsing failed, falling back to heuristic parser:", err);
      }
    }

    // 3. Fallback heuristic parser
    const fallbackRecipe = parseRecipeFromTextFallback(strippedText);
    return NextResponse.json({
      recipe: {
        ...fallbackRecipe,
        sourceUrl: url,
        source: new URL(url).hostname.replace(/^www\./, ""),
      },
      method: "heuristic",
    });
  } catch (error: any) {
    console.error("Error in parse-url route:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process recipe URL" },
      { status: 500 }
    );
  }
}
