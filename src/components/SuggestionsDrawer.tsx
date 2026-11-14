"use client";

import React, { useState } from "react";
import { Recipe } from "@/types/recipe";
import { getStoredSettings } from "@/lib/storage";

interface SuggestionsDrawerProps {
  recipes: Recipe[];
  onClose: () => void;
  onSelectRecipeTitle?: (title: string) => void;
}

export function SuggestionsDrawer({
  recipes,
  onClose,
  onSelectRecipeTitle,
}: SuggestionsDrawerProps) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<string | null>(null);

  const suggestedPrompts = [
    "What can I cook with rye bread, butter, and eggs?",
    "Suggest a simple seasonal accompaniment or salad for pasta.",
    "Give me an elevated breakfast idea using citrus and yogurt.",
    "What sweet afternoon bake should I try this week?",
  ];

  async function handleSend(queryText?: string) {
    const q = queryText || prompt;
    if (!q.trim()) return;
    setLoading(true);
    setResponse(null);

    try {
      const settings = getStoredSettings();
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: q,
          recipes,
          apiKey: settings.geminiApiKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to get suggestions");
      setResponse(data.suggestion);
    } catch (err: any) {
      setResponse(err.message || "Could not generate suggestion right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#141312]/30 backdrop-blur-2xs flex justify-end">
      <div className="bg-[#FAF8F4] w-full max-w-md h-full border-l border-[#DFDAD0] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#DFDAD0] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-xl font-normal text-[#141312]">
              pantry notes & variations
            </h2>
            <span className="text-[10px] tracking-widest uppercase text-[#8E877C]">
              culinary journal
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-xs text-[#8E877C] hover:text-[#141312]"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <p className="text-xs text-[#5C5851] leading-relaxed font-light">
            Inquire about pairings, ingredient substitutions, or suggestions drawn from your saved collection.
          </p>

          {/* Prompts list */}
          <div className="space-y-2">
            <span className="text-[10px] tracking-[0.18em] uppercase text-[#8E877C]">
              Inspirations
            </span>
            <div className="flex flex-col gap-2">
              {suggestedPrompts.map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setPrompt(p);
                    handleSend(p);
                  }}
                  className="text-left text-xs p-3 bg-white border border-[#DFDAD0] hover:border-[#141312] text-[#2C2A29] transition-colors leading-relaxed font-light"
                >
                  "{p}"
                </button>
              ))}
            </div>
          </div>

          {/* Output Card */}
          {loading && (
            <div className="p-4 border border-[#DFDAD0] bg-[#F6F3EC] text-xs text-[#5C5851] italic font-editorial">
              reflecting on flavor notes...
            </div>
          )}

          {response && (
            <div className="p-5 bg-white border border-[#DFDAD0] space-y-2">
              <span className="text-[10px] tracking-widest uppercase text-[#8E877C] block">
                kitchen note
              </span>
              <div className="font-editorial text-base text-[#141312] leading-relaxed whitespace-pre-line">
                {response}
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-[#F6F3EC] border-t border-[#DFDAD0]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Sourdough, ricotta, and lemons..."
              className="flex-1 bg-white border border-[#D8D2C6] px-3.5 py-2 text-xs text-[#141312] placeholder-[#8E877C] focus:border-[#141312] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="px-4 py-2 text-xs text-[#FAF8F4] bg-[#141312] hover:bg-[#2C2A29] disabled:opacity-40 transition-colors shrink-0"
            >
              ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
