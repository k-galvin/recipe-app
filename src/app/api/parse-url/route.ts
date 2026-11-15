import { NextResponse } from "next/server";
import { parseRecipeFromTextFallback, parseWithGemini, extractTimerMinutes } from "@/lib/parser";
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

// Decode standard HTML entities and unicode numeric entities
function decodeHtmlEntities(text: string): string {
  if (!text) return "";
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#176;/g, "°")
    .replace(/&#x2022;/g, "•")
    .replace(/&#x2B;/g, "+")
    .replace(/&#xF8;/gi, "ø")
    .replace(/&#xE5;/gi, "å")
    .replace(/&#xE6;/gi, "æ")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

// Check if a line inside an ingredients list is actually a section heading
function isIngredientSectionHeader(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^\[.+\]$/.test(trimmed)) return true;
  if (trimmed.endsWith(":") && !/^\d/.test(trimmed)) return true;
  if (trimmed.toLowerCase().startsWith("for the ")) return true;
  if (
    /^(?:levain|soaker|grain soaker|pan prep|crust|dough|filling|glaze|frosting|sauce|dressing|topping|marinade|batter|fonduta|pasta|syrup|garnish)(?:\s*\([^)]*\))?:?$/i.test(
      trimmed
    )
  ) {
    return true;
  }
  // Short title without numbers or common culinary units
  if (
    !/^\d/.test(trimmed) &&
    !/^(?:pinch|dash|handful|splash|clove|few)/i.test(trimmed) &&
    trimmed.length < 45 &&
    !/\b(?:g|ml|tbsp|tsp|cup|cups|oz|lb|pound|teaspoon|tablespoon|pinch|pieces?|slices?)\b/i.test(
      trimmed
    )
  ) {
    return true;
  }
  return false;
}

// Check if an item in instructions is a phase or step section header
function isInstructionPhaseHeader(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^\[.+\]$/.test(trimmed)) return true;
  if (
    /^(?:build|mix|pan prep|room-temperature|room temperature|proof|bake|de-mold|cure|assemble|prep|finish|chill|cool|serve)(?:\s+.*)?$/i.test(
      trimmed
    ) &&
    trimmed.length < 55 &&
    !trimmed.endsWith(".") &&
    !/^(?:in a|add |whisk |pour |combine |with |using |scatter |place |generously |bake at|cook for)/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (
    trimmed.length < 40 &&
    (trimmed.endsWith(":") || /^(?:step|phase|part)\s+\d+/i.test(trimmed)) &&
    !trimmed.endsWith(".")
  ) {
    return true;
  }
  return false;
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
    const parsedUrl = new URL(url);
    const domainHost = parsedUrl.hostname.replace(/^www\./, "");

    // -------------------------------------------------------------
    // 1. Try to find Schema.org ld+json Recipe
    // -------------------------------------------------------------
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
      const title = decodeHtmlEntities(foundRecipeData.name || "Imported Recipe");
      const summary = decodeHtmlEntities(foundRecipeData.description || "");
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
        const rawIngStr = decodeHtmlEntities(String(rawIngredients[idx] || "")).trim();
        if (!rawIngStr) continue;

        if (isIngredientSectionHeader(rawIngStr)) {
          currentSection = rawIngStr.replace(/^[#*-\s]+/, "").replace(/^[:\s]+|[:\s]+$/g, "").trim();
          continue;
        }

        ingredients.push({
          id: `ing-${idx + 1}-${Date.now()}`,
          name: rawIngStr,
          originalText: rawIngStr,
          section: currentSection,
        });
      }

      // Instructions
      const rawInstructions = foundRecipeData.recipeInstructions || [];
      const instructions: InstructionStep[] = [];
      let stepNum = 1;
      let currentStepSection: string | null = null;

      const processStep = (item: any) => {
        let text = "";
        let sectionName = currentStepSection;
        if (typeof item === "string") {
          text = item;
        } else if (item.text) {
          text = item.text;
          if (item.name && item["@type"] === "HowToSection") {
            currentStepSection = decodeHtmlEntities(item.name);
            sectionName = currentStepSection;
          }
        } else if (item.itemListElement && Array.isArray(item.itemListElement)) {
          if (item.name) {
            currentStepSection = decodeHtmlEntities(item.name);
          }
          item.itemListElement.forEach(processStep);
          return;
        }

        if (text) {
          const cleanText = decodeHtmlEntities(text.replace(/<[^>]*>/g, "")).trim();
          if (cleanText) {
            if (isInstructionPhaseHeader(cleanText)) {
              currentStepSection = cleanText.replace(/^[#*-\s]+/, "").replace(/^[:\s]+|[:\s]+$/g, "").trim();
              return;
            }

            instructions.push({
              id: `step-${stepNum}-${Date.now()}`,
              stepNumber: stepNum,
              instruction: cleanText,
              timerMinutes: extractTimerMinutes(cleanText),
              section: currentStepSection,
            });
            stepNum++;
          }
        }
      };

      if (Array.isArray(rawInstructions)) {
        rawInstructions.forEach(processStep);
      } else if (typeof rawInstructions === "string") {
        processStep(rawInstructions);
      }

      let source = domainHost;
      if (foundRecipeData.author?.name) {
        source = decodeHtmlEntities(foundRecipeData.author.name);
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
          tags: ["Savory"],
          imageUrl: imageUrl || undefined,
          ingredients,
          instructions,
        },
        method: "schema.org-jsonld",
      });
    }

    // -------------------------------------------------------------
    // 2. Try HTML Microdata / Recipe Keeper Extraction
    // -------------------------------------------------------------
    const isMicrodataRecipe =
      /itemtype=["'][^"']*schema\.org\/Recipe["']/i.test(html) ||
      /class=["'][^"']*recipe-details[^"']*["']/i.test(html) ||
      parsedUrl.hostname.includes("recipekeeperonline.com");

    if (isMicrodataRecipe) {
      // Title
      const nameMatch =
        html.match(/<[^>]*itemprop=["']name["'][^>]*>([\s\S]*?)<\/[^>]+>/i) ||
        html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
      let title = nameMatch ? decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, "").trim()) : "";
      title = title.replace(/^Recipe Keeper - /i, "").trim() || "Imported Recipe";

      // Yield / Servings
      let servings = 2;
      const yieldMatch = html.match(/itemprop=["']recipeYield["'][^>]*>([\s\S]*?)<\//i);
      if (yieldMatch) {
        const yStr = decodeHtmlEntities(yieldMatch[1]);
        const num = yStr.match(/(\d+)/);
        if (num) servings = parseInt(num[1], 10);
      }

      // Times
      const prepMatch = html.match(
        /(?:content=["']([^"']+)["'][^>]*itemprop=["']prepTime["']|itemprop=["']prepTime["'][^>]*content=["']([^"']+)["'])/i
      );
      const cookMatch = html.match(
        /(?:content=["']([^"']+)["'][^>]*itemprop=["']cookTime["']|itemprop=["']cookTime["'][^>]*content=["']([^"']+)["'])/i
      );
      const prepTimeMinutes = parseDurationToMinutes(prepMatch ? prepMatch[1] || prepMatch[2] : undefined) || 20;
      const cookTimeMinutes = parseDurationToMinutes(cookMatch ? cookMatch[1] || cookMatch[2] : undefined) || 30;

      // Category
      const catMatch =
        html.match(/itemprop=["']recipeCategory["'][^>]*content=["']([^"']+)["']/i) ||
        html.match(/itemprop=["']recipeCategory["'][^>]*>([\s\S]*?)<\//i);
      const categoryTag = catMatch ? decodeHtmlEntities(catMatch[1].replace(/<[^>]+>/g, "").trim()) : "Savory";

      // Image
      let imageUrl: string | undefined = undefined;
      const photoMatch =
        html.match(/<img[^>]*class=["'][^"']*recipe-photo[^"']*["'][^>]*src=["']([^"']+)["']/i) ||
        html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<img[^>]*itemprop=["']image["'][^>]*src=["']([^"']+)["']/i);
      if (photoMatch) {
        const rawUrl = photoMatch[1].trim();
        if (rawUrl.startsWith("//")) imageUrl = "https:" + rawUrl;
        else if (rawUrl.startsWith("http://")) imageUrl = rawUrl.replace("http://", "https://");
        else if (rawUrl.startsWith("/")) imageUrl = `${parsedUrl.protocol}//${parsedUrl.host}${rawUrl}`;
        else imageUrl = rawUrl;
      }

      // Notes
      let notes: string | undefined = undefined;
      const notesBlock =
        html.match(/<ul[^>]*itemprop=["']recipeNotes["'][^>]*>([\s\S]*?)<\/ul>/i) ||
        html.match(/<div[^>]*class=["'][^"']*recipe-notes[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
      if (notesBlock) {
        notes = decodeHtmlEntities(notesBlock[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
      }

      // Ingredients
      const ingRegex = /<li[^>]*itemprop=["'](?:ingredient|recipeIngredient)["'][^>]*>([\s\S]*?)<\/li>/gi;
      const ingredients: Ingredient[] = [];
      let currentSection: string | null = null;
      let im;
      let ingIdx = 1;

      while ((im = ingRegex.exec(html)) !== null) {
        const rawLine = decodeHtmlEntities(im[1].replace(/<[^>]+>/g, "").trim());
        if (!rawLine) continue;

        if (isIngredientSectionHeader(rawLine)) {
          currentSection = rawLine.replace(/^[#*-\s]+/, "").replace(/^[:\s]+|[:\s]+$/g, "").trim();
          continue;
        }

        ingredients.push({
          id: `ing-${ingIdx++}-${Date.now()}`,
          name: rawLine,
          originalText: rawLine,
          section: currentSection,
        });
      }

      // Directions / Instructions
      const instructions: InstructionStep[] = [];
      const dirBlockMatch =
        html.match(/<ul[^>]*itemprop=["']recipeInstructions["'][^>]*>([\s\S]*?)<\/ul>/i) ||
        html.match(/<ol[^>]*itemprop=["']recipeInstructions["'][^>]*>([\s\S]*?)<\/ol>/i) ||
        html.match(/<div[^>]*class=["'][^"']*recipe-directions[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);

      if (dirBlockMatch) {
        const stepRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        let sm;
        let stepNum = 1;
        let currentStepSection: string | null = null;

        while ((sm = stepRegex.exec(dirBlockMatch[1])) !== null) {
          const txt = decodeHtmlEntities(sm[1].replace(/<[^>]+>/g, "").trim());
          if (!txt) continue;

          if (isInstructionPhaseHeader(txt)) {
            currentStepSection = txt.replace(/^[#*-\s]+/, "").replace(/^[:\s]+|[:\s]+$/g, "").trim();
            continue;
          }

          instructions.push({
            id: `step-${stepNum}-${Date.now()}`,
            stepNumber: stepNum++,
            instruction: txt,
            timerMinutes: extractTimerMinutes(txt),
            section: currentStepSection,
          });
        }
      }

      if (ingredients.length > 0 || instructions.length > 0) {
        return NextResponse.json({
          recipe: {
            title,
            summary: notes ? `From ${domainHost}. ${notes}` : `Recipe imported from ${domainHost}.`,
            source: domainHost.includes("recipekeeper") ? "Recipe Keeper" : domainHost,
            sourceUrl: url,
            prepTimeMinutes,
            cookTimeMinutes,
            servings,
            tags: [categoryTag || "Savory"],
            imageUrl,
            ingredients,
            instructions,
            notes,
          },
          method: "microdata",
        });
      }
    }

    // -------------------------------------------------------------
    // 3. Fallback: Strip HTML cleanly preserving linebreaks
    // -------------------------------------------------------------
    const textWithNewlines = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
      .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, "")
      .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, "")
      .replace(/<(?:br|p|div|h[1-6]|li|tr)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .split("\n")
      .map((line) => decodeHtmlEntities(line).trim())
      .filter(Boolean)
      .join("\n")
      .slice(0, 12000);

    if (effectiveGeminiKey) {
      try {
        const geminiRecipe = await parseWithGemini(textWithNewlines, effectiveGeminiKey, true);
        return NextResponse.json({
          recipe: {
            ...geminiRecipe,
            sourceUrl: url,
            source: domainHost,
          },
          method: "gemini",
        });
      } catch (err: any) {
        console.warn("Gemini parsing failed, falling back to heuristic parser:", err);
      }
    }

    // 4. Fallback heuristic parser
    const fallbackRecipe = parseRecipeFromTextFallback(textWithNewlines);
    return NextResponse.json({
      recipe: {
        ...fallbackRecipe,
        sourceUrl: url,
        source: domainHost,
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
