"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Recipe, Ingredient } from "@/types/recipe";

interface CookModeProps {
  recipe: Recipe;
  onClose: () => void;
}

export function CookMode({ recipe, onClose }: CookModeProps) {
  const [scale, setScale] = useState<number>(1);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [mobileTab, setMobileTab] = useState<"method" | "ingredients">("method");

  // Timer state
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [timerTotal, setTimerTotal] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerLabel, setTimerLabel] = useState<string>("");

  // Screen Wake Lock
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<any>(null);

  useEffect(() => {
    async function requestWakeLock() {
      try {
        if ("wakeLock" in navigator) {
          wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
          setWakeLockActive(true);
          wakeLockRef.current.addEventListener("release", () => {
            setWakeLockActive(false);
          });
        }
      } catch (err) {
        console.warn("Screen Wake Lock not supported or denied:", err);
      }
    }

    requestWakeLock();

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
      }
    };
  }, []);

  // Timer interval countdown
  useEffect(() => {
    let interval: any = null;
    if (timerRunning && timerRemaining !== null && timerRemaining > 0) {
      interval = setInterval(() => {
        setTimerRemaining((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            playTimerChime();
            setTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, timerRemaining]);

  // Understated acoustic chime via Web Audio API
  function playTimerChime() {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.25); // E5
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 1.3);
    } catch (e) {
      console.warn("Could not play audio chime", e);
    }
  }

  function startTimer(minutes: number, label: string) {
    const totalSecs = Math.round(minutes * 60);
    setTimerTotal(totalSecs);
    setTimerRemaining(totalSecs);
    setTimerRunning(true);
    setTimerLabel(label);
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function toggleIngredient(id: string) {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleStep(id: string) {
    setCompletedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function formatAmount(amount?: number | null): string {
    if (amount === undefined || amount === null) return "";
    const scaled = amount * scale;
    if (scaled === 0.25) return "1/4";
    if (scaled === 0.5) return "1/2";
    if (scaled === 0.75) return "3/4";
    if (scaled === 0.33) return "1/3";
    if (scaled === 0.67) return "2/3";
    if (Number.isInteger(scaled)) return String(scaled);
    return scaled.toFixed(1).replace(/\.0$/, "");
  }

  const currentServings = Math.round(recipe.servings * scale);

  const groupedIngredients = useMemo(() => {
    const groups: { section: string | null; items: Ingredient[] }[] = [];
    let currentGroup: { section: string | null; items: Ingredient[] } | null = null;

    for (const ing of recipe.ingredients) {
      const sec = ing.section?.trim() || null;
      if (!currentGroup || currentGroup.section !== sec) {
        currentGroup = { section: sec, items: [ing] };
        groups.push(currentGroup);
      } else {
        currentGroup.items.push(ing);
      }
    }
    return groups;
  }, [recipe.ingredients]);

  return (
    <div className="fixed inset-0 z-50 bg-[#F1EFEA] flex flex-col overflow-hidden text-[#141312]">
      {/* Top Header */}
      <header className="bg-[#F1EFEA] border-b border-[#DFDAD0] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="text-xs text-[#5C5851] hover:text-[#141312] transition-colors flex items-center gap-1.5"
          >
            <span>← return</span>
          </button>
          <div className="h-4 w-px bg-[#E5E0D5]"></div>
          <div>
            <h2 className="font-editorial text-lg sm:text-xl font-normal text-[#141312] truncate max-w-xs sm:max-w-md">
              {recipe.title}
            </h2>
          </div>
        </div>

        {/* Portion Scaler */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center border border-[#D8D2C6]">
            {[0.5, 1, 2, 3].map((s) => (
              <button
                key={s}
                onClick={() => setScale(s)}
                className={`px-2.5 py-1 text-xs transition-colors ${
                  scale === s
                    ? "bg-[#141312] text-[#FBF9F5]"
                    : "text-[#5C5851] hover:text-[#141312]"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#8E877C] hidden sm:inline">
            ({currentServings} {currentServings === 1 ? "portion" : "portions"})
          </span>
        </div>
      </header>

      {/* Floating Active Timer Banner */}
      {timerRemaining !== null && (
        <div className="bg-[#141312] text-[#F6F3EC] px-4 sm:px-8 py-2.5 flex items-center justify-between transition-all">
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#8E877C] uppercase tracking-wider text-[10px]">{timerLabel || "Timer"}:</span>
            <span className="font-mono text-sm tracking-wider">
              {formatTime(timerRemaining)}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <button
              onClick={() => setTimerRunning(!timerRunning)}
              className="text-[#D8D2C6] hover:text-white underline underline-offset-2"
            >
              {timerRunning ? "pause" : "resume"}
            </button>
            <button
              onClick={() => {
                setTimerRemaining(null);
                setTimerRunning(false);
              }}
              className="text-[#8E877C] hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="sm:hidden flex border-b border-[#DFDAD0] bg-[#F1EFEA] text-xs">
        <button
          onClick={() => setMobileTab("method")}
          className={`flex-1 py-2.5 text-center border-b ${
            mobileTab === "method"
              ? "border-[#141312] font-medium text-[#141312]"
              : "border-transparent text-[#8E877C]"
          }`}
        >
          Method ({recipe.instructions.length})
        </button>
        <button
          onClick={() => setMobileTab("ingredients")}
          className={`flex-1 py-2.5 text-center border-b ${
            mobileTab === "ingredients"
              ? "border-[#141312] font-medium text-[#141312]"
              : "border-transparent text-[#8E877C]"
          }`}
        >
          Ingredients ({recipe.ingredients.length})
        </button>
      </div>

      {/* Main Dual-Column Content */}
      <div className="flex-1 overflow-hidden flex flex-col sm:flex-row">
        {/* Left Column: Ingredients */}
        <div
          className={`w-full sm:w-80 md:w-96 border-r border-[#DFDAD0] bg-[#FAF8F4] overflow-y-auto p-6 sm:p-8 ${
            mobileTab === "ingredients" ? "block flex-1" : "hidden sm:block"
          }`}
        >
          <div className="flex items-baseline justify-between mb-4 pb-2 border-b border-[#DFDAD0]">
            <h3 className="font-editorial text-lg font-normal text-[#141312]">
              Ingredients
            </h3>
            <span className="text-[11px] text-[#8E877C]">
              {Object.values(checkedIngredients).filter(Boolean).length} / {recipe.ingredients.length}
            </span>
          </div>

          <div className="space-y-4">
            {groupedIngredients.map((group, gIdx) => (
              <div key={gIdx}>
                {group.section && (
                  <h4 className="text-[10px] font-medium tracking-[0.15em] uppercase text-[#8E877C] mb-2 pt-1 border-b border-[#E5E0D5] pb-1">
                    {group.section}
                  </h4>
                )}
                <ul className="space-y-2.5">
                  {group.items.map((ing) => {
                    const checked = !!checkedIngredients[ing.id];
                    return (
                      <li
                        key={ing.id}
                        onClick={() => toggleIngredient(ing.id)}
                        className={`cursor-pointer group flex items-start gap-3 py-1 transition-opacity ${
                          checked ? "opacity-35" : "hover:opacity-80"
                        }`}
                      >
                        <span
                          className={`mt-1 w-3 h-3 border border-[#8E877C] flex items-center justify-center shrink-0 ${
                            checked ? "bg-[#141312] border-[#141312]" : ""
                          }`}
                        >
                          {checked && (
                            <span className="text-[9px] text-[#F6F3EC] leading-none">✓</span>
                          )}
                        </span>

                        <div className="text-xs leading-relaxed text-[#141312] flex-1">
                          {ing.amount ? (
                            <span className="font-medium mr-1.5">
                              {formatAmount(ing.amount)} {ing.unit || ""}
                            </span>
                          ) : null}
                          <span className={checked ? "line-through text-[#8E877C]" : ""}>
                            {ing.name}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {recipe.notes && (
            <div className="mt-8 pt-4 border-t border-[#DFDAD0]">
              <span className="text-[10px] tracking-widest uppercase text-[#8E877C]">
                Note
              </span>
              <p className="mt-1 text-xs text-[#5C5851] leading-relaxed italic font-editorial">
                {recipe.notes}
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Steps */}
        <div
          className={`flex-1 overflow-y-auto p-6 sm:p-12 ${
            mobileTab === "method" ? "block flex-1" : "hidden sm:block"
          }`}
        >
          <div className="max-w-2xl mx-auto space-y-8 pb-20">
            <div className="flex items-baseline justify-between pb-2 border-b border-[#DFDAD0]">
              <h3 className="font-editorial text-lg font-normal text-[#141312]">
                Method
              </h3>
              <span className="text-[11px] text-[#8E877C]">
                {Object.values(completedSteps).filter(Boolean).length} / {recipe.instructions.length} completed
              </span>
            </div>

            <ol className="space-y-8">
              {recipe.instructions.map((step, idx) => {
                const done = !!completedSteps[step.id];
                const isActive = activeStepIndex === idx;
                const isNewSection =
                  step.section &&
                  (idx === 0 || recipe.instructions[idx - 1]?.section !== step.section);

                return (
                  <React.Fragment key={step.id}>
                    {isNewSection && (
                      <div className="pt-4 pb-2 border-b border-[#E5E0D5]">
                        <span className="text-[10px] tracking-[0.2em] uppercase text-[#8E877C] font-medium">
                          {step.section}
                        </span>
                      </div>
                    )}
                    <li
                      onClick={() => setActiveStepIndex(idx)}
                      className={`pb-6 border-b border-[#DFDAD0] transition-opacity ${
                        done ? "opacity-35" : "opacity-100"
                      }`}
                    >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <span className="font-editorial text-base text-[#8E877C]">
                        {step.stepNumber}.
                      </span>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStep(step.id);
                        }}
                        className="text-[11px] text-[#5C5851] hover:text-[#141312] underline underline-offset-2"
                      >
                        {done ? "undo" : "mark done"}
                      </button>
                    </div>

                    <p className={`font-editorial text-lg sm:text-xl leading-relaxed text-[#141312] ${done ? "line-through" : ""}`}>
                      {step.instruction}
                    </p>

                    {step.timerMinutes && (
                      <div className="mt-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startTimer(step.timerMinutes!, `Step ${step.stepNumber}`);
                          }}
                          className="px-3 py-1 border border-[#141312] text-xs text-[#141312] hover:bg-[#141312] hover:text-[#F6F3EC] transition-colors inline-flex items-center gap-1.5"
                        >
                          <span>start {step.timerMinutes} min timer</span>
                        </button>
                      </div>
                    )}
                  </li>
                  </React.Fragment>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
