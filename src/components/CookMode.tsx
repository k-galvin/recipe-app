import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ArrowLeft, Check, Clock, Pause, Play, X } from 'lucide-react';
import type { Recipe, Ingredient } from '../types/recipe';

interface CookModeProps {
  recipe: Recipe;
  initialScale?: number;
  onClose: () => void;
}

export const CookMode: React.FC<CookModeProps> = ({
  recipe,
  initialScale = 1,
  onClose,
}) => {
  const [scale, setScale] = useState<number>(initialScale);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [mobileTab, setMobileTab] = useState<'method' | 'ingredients'>('method');

  // Timer state
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerLabel, setTimerLabel] = useState<string>('');

  // Screen Wake Lock
  const [wakeLockActive, setWakeLockActive] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wakeLockRef = useRef<any>(null);

  useEffect(() => {
    async function requestWakeLock() {
      try {
        if ('wakeLock' in navigator) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
          setWakeLockActive(true);
          wakeLockRef.current.addEventListener('release', () => {
            setWakeLockActive(false);
          });
        }
      } catch (err) {
        console.warn('Screen Wake Lock not supported or denied:', err);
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
    let interval: ReturnType<typeof setInterval> | null = null;
    if (timerRunning && timerRemaining !== null && timerRemaining > 0) {
      interval = setInterval(() => {
        setTimerRemaining((prev) => {
          if (prev === null || prev <= 1) {
            if (interval) clearInterval(interval);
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

  function playTimerChime() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 1.3);
    } catch (e) {
      console.warn('Could not play audio chime', e);
    }
  }

  function startTimer(minutes: number, label: string) {
    const totalSecs = Math.round(minutes * 60);
    setTimerRemaining(totalSecs);
    setTimerRunning(true);
    setTimerLabel(label);
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function toggleIngredient(id: string) {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleStep(id: string) {
    setCompletedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function formatAmount(amount?: number | null): string {
    if (amount === undefined || amount === null) return '';
    const scaled = amount * scale;
    if (Math.abs(scaled - 0.25) < 0.01) return '1/4';
    if (Math.abs(scaled - 0.5) < 0.01) return '1/2';
    if (Math.abs(scaled - 0.75) < 0.01) return '3/4';
    if (Math.abs(scaled - 0.33) < 0.02) return '1/3';
    if (Math.abs(scaled - 0.67) < 0.02) return '2/3';
    if (Number.isInteger(scaled)) return String(scaled);
    return scaled.toFixed(1).replace(/\.0$/, '');
  }

  const currentServings = Math.max(1, Math.round(recipe.servings * scale));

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
    <div className="rec-cookmode" role="dialog" aria-modal="true" aria-label="Cook Mode">
      {/* Header */}
      <header className="rec-cook-header">
        <div className="rec-cook-header-left">
          <button type="button" className="rec-btn-ghost" onClick={onClose}>
            <ArrowLeft size={14} /> Exit Cook Mode
          </button>
          <div className="rec-cook-divider" />
          <h2 className="rec-cook-title">{recipe.title}</h2>
        </div>

        <div className="rec-cook-controls">
          {wakeLockActive && <span className="rec-wake-pill">Screen Awake</span>}
          <div className="rec-scaler" aria-label="Portion scaler">
            {[0.5, 1, 2, 3].map((s) => (
              <button
                key={s}
                type="button"
                className={scale === s ? 'active' : ''}
                onClick={() => setScale(s)}
              >
                {s}x
              </button>
            ))}
          </div>
          <span className="rec-overline" style={{ display: 'inline' }}>
            {currentServings} {currentServings === 1 ? 'portion' : 'portions'}
          </span>
        </div>
      </header>

      {/* Active Timer Banner */}
      {timerRemaining !== null && (
        <div className="rec-timer-banner">
          <div className="rec-timer-left">
            <Clock size={15} />
            <span className="rec-timer-label">{timerLabel || 'Timer'}</span>
            <span className="rec-timer-clock">
              {timerRemaining === 0 ? 'DONE' : formatTime(timerRemaining)}
            </span>
          </div>

          <div className="rec-timer-actions">
            {timerRemaining > 0 && (
              <button type="button" onClick={() => setTimerRunning(!timerRunning)}>
                {timerRunning ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Pause size={11} /> Pause
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Play size={11} /> Resume
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTimerRemaining(null);
                setTimerRunning(false);
              }}
              aria-label="Dismiss timer"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="rec-cook-mobile-tabs">
        <button
          type="button"
          className={mobileTab === 'method' ? 'active' : ''}
          onClick={() => setMobileTab('method')}
        >
          Method ({recipe.instructions.length})
        </button>
        <button
          type="button"
          className={mobileTab === 'ingredients' ? 'active' : ''}
          onClick={() => setMobileTab('ingredients')}
        >
          Ingredients ({recipe.ingredients.length})
        </button>
      </div>

      {/* Main Content */}
      <div className="rec-cook-body">
        {/* Ingredients Sidebar */}
        <aside className={`rec-cook-sidebar ${mobileTab === 'ingredients' ? 'mobile-visible' : ''}`}>
          <div className="rec-col-heading">
            <h3>Ingredients</h3>
            <span>
              {Object.values(checkedIngredients).filter(Boolean).length} / {recipe.ingredients.length}
            </span>
          </div>

          {groupedIngredients.map((group, gIdx) => (
            <div key={gIdx}>
              {group.section && <div className="rec-section-label">{group.section}</div>}
              <ul className="rec-ing-list">
                {group.items.map((ing) => {
                  const checked = !!checkedIngredients[ing.id];
                  return (
                    <li
                      key={ing.id}
                      className={`rec-ing-item ${checked ? 'checked' : ''}`}
                      onClick={() => toggleIngredient(ing.id)}
                    >
                      <span className={`rec-checkbox ${checked ? 'checked' : ''}`}>
                        {checked && <Check size={10} strokeWidth={3} />}
                      </span>
                      <span>
                        {ing.amount ? (
                          <>
                            <span className="rec-ing-amount">
                              {formatAmount(ing.amount)} {ing.unit || ''}
                            </span>
                            {ing.name}
                          </>
                        ) : (
                          ing.originalText || ing.name
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {recipe.notes && (
            <div className="rec-notes-box">
              <span className="rec-overline rec-accent">Kitchen Note</span>
              <p>{recipe.notes}</p>
            </div>
          )}
        </aside>

        {/* Steps Pane */}
        <section className={`rec-cook-steps-pane ${mobileTab === 'method' ? 'mobile-visible' : ''}`}>
          <div className="rec-cook-steps-inner">
            <div className="rec-col-heading">
              <h3>Method</h3>
              <span>
                {Object.values(completedSteps).filter(Boolean).length} / {recipe.instructions.length} done
              </span>
            </div>

            {recipe.instructions.map((step, idx) => {
              const done = !!completedSteps[step.id];
              const isActive = activeStepIndex === idx;
              const isNewSection =
                step.section &&
                (idx === 0 || recipe.instructions[idx - 1]?.section !== step.section);

              return (
                <React.Fragment key={step.id}>
                  {isNewSection && (
                    <div className="rec-section-label" style={{ marginTop: idx === 0 ? 0 : '1.5rem' }}>
                      {step.section}
                    </div>
                  )}
                  <div
                    className={`rec-cook-step-card ${isActive ? 'active' : ''} ${done ? 'done' : ''}`}
                    onClick={() => setActiveStepIndex(idx)}
                  >
                    <div className="rec-cook-step-head">
                      <span className="rec-cook-step-num">
                        Step {String(step.stepNumber).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        className="rec-btn-ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStep(step.id);
                        }}
                      >
                        {done ? 'Undo' : 'Mark Done'}
                      </button>
                    </div>

                    <p className="rec-cook-step-text">{step.instruction}</p>

                    {step.timerMinutes && (
                      <div className="rec-cook-step-timer">
                        <button
                          type="button"
                          className="rec-btn-outline-accent"
                          onClick={(e) => {
                            e.stopPropagation();
                            startTimer(step.timerMinutes!, `Step ${step.stepNumber}`);
                          }}
                        >
                          <Clock size={12} />
                          Start {step.timerMinutes} min timer
                        </button>
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
