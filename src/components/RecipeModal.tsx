import React, { useState, useMemo } from 'react';
import { Check, ChefHat, Clock, ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import type { Recipe, Ingredient } from '../types/recipe';

interface RecipeModalProps {
  recipe: Recipe;
  catalogCode: string;
  onClose: () => void;
  onStartCooking: (initialScale: number) => void;
  onDeleteRecipe: (id: string) => void;
  onEditRecipe: (recipe: Recipe) => void;
  onToggleTag?: (recipe: Recipe, tag: string) => void;
}

function formatScaledAmount(amount: number | null | undefined, scale: number): string {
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

export const RecipeModal: React.FC<RecipeModalProps> = ({
  recipe,
  catalogCode,
  onClose,
  onStartCooking,
  onDeleteRecipe,
  onEditRecipe,
  onToggleTag,
}) => {
  const [scale, setScale] = useState<number>(1);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const totalMinutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);
  const scaledServings = Math.max(1, Math.round(recipe.servings * scale));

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

  const groupedInstructions = useMemo(() => {
    const groups: { section: string | null; steps: typeof recipe.instructions }[] = [];
    let currentGroup: { section: string | null; steps: typeof recipe.instructions } | null = null;

    for (const step of recipe.instructions) {
      const sec = step.section?.trim() || null;
      if (!currentGroup || currentGroup.section !== sec) {
        currentGroup = { section: sec, steps: [step] };
        groups.push(currentGroup);
      } else {
        currentGroup.steps.push(step);
      }
    }
    return groups;
  }, [recipe.instructions]);

  function toggleIngredient(id: string) {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div
      className="rec-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rec-modal" role="dialog" aria-modal="true" aria-label={recipe.title}>
        {/* Header Bar */}
        <div className="rec-modal-header">
          <div className="rec-modal-header-left">
            <span className="rec-overline rec-accent rec-catalog-code">{catalogCode}</span>
            <span className="rec-overline rec-source-label">{recipe.source || 'ARCHIVAL KITCHEN'}</span>
            {recipe.sourceUrl && (
              <a
                href={recipe.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rec-btn-ghost rec-source-link"
                style={{ textDecoration: 'none' }}
              >
                <span className="rec-btn-label">Source</span> <ExternalLink size={11} />
              </a>
            )}
          </div>

          <div className="rec-modal-header-actions">
            <button
              type="button"
              className="rec-btn-ghost"
              onClick={() => onEditRecipe(recipe)}
              aria-label="Edit recipe"
            >
              <Pencil size={13} /> <span className="rec-btn-label">Edit</span>
            </button>
            <button
              type="button"
              className="rec-btn-ghost danger"
              onClick={() => setShowConfirmDelete(true)}
              aria-label="Delete recipe"
            >
              <Trash2 size={13} /> <span className="rec-btn-label">Delete</span>
            </button>
            <button
              type="button"
              className="rec-icon-btn"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="rec-modal-body">
          <div>
            <div className="rec-modal-tags-bar">
              {recipe.tags.length > 0 && (
                <span className="rec-overline">
                  {recipe.tags.join('  /  ')}
                </span>
              )}
              {onToggleTag && (
                <div className="rec-modal-quick-tags">
                  {(['Feel-Good', 'Quick Assembly'] as const).map((qTag) => {
                    const active = recipe.tags.includes(qTag);
                    return (
                      <button
                        key={qTag}
                        type="button"
                        className={`rec-modal-qtag ${active ? 'is-active' : ''}`}
                        onClick={() => onToggleTag(recipe, qTag)}
                        aria-pressed={active}
                      >
                        {active ? '✓ ' : '+ '}
                        {qTag}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <h1 className="rec-detail-title">{recipe.title}</h1>

            {recipe.summary && <p className="rec-detail-summary">{recipe.summary}</p>}

            {/* Metrics & Serving Scaler */}
            <div className="rec-detail-metrics">
              <div className="rec-metrics-list">
                {recipe.prepTimeMinutes ? (
                  <span>
                    <strong>{recipe.prepTimeMinutes}m</strong> prep
                  </span>
                ) : null}
                {recipe.cookTimeMinutes ? (
                  <span>
                    <strong>{recipe.cookTimeMinutes}m</strong> cook
                  </span>
                ) : null}
                {totalMinutes > 0 ? (
                  <span>
                    <strong>{totalMinutes}m</strong> total
                  </span>
                ) : null}
                <span>
                  <strong>{scaledServings}</strong> {scaledServings === 1 ? 'portion' : 'portions'}
                </span>
              </div>

              <div className="rec-scaler" aria-label="Scale servings">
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
            </div>
          </div>

          {/* Cook Mode CTA */}
          <div className="rec-cook-banner">
            <span>Distraction-free step view with screen stay-awake, scaling, and built-in timers.</span>
            <button
              type="button"
              className="rec-btn-primary"
              onClick={() => onStartCooking(scale)}
            >
              <ChefHat size={13} />
              Enter Cook Mode
            </button>
          </div>

          {/* Hero Image */}
          {recipe.imageUrl && (
            <div className="rec-detail-hero">
              <img src={recipe.imageUrl} alt={recipe.title} />
            </div>
          )}

          {/* Ingredients & Method */}
          <div className="rec-detail-columns">
            <div>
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
                                  {formatScaledAmount(ing.amount, scale)} {ing.unit || ''}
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
            </div>

            <div>
              <div className="rec-col-heading">
                <h3>Method</h3>
                <span>{recipe.instructions.length} steps</span>
              </div>

              {groupedInstructions.map((group, gIdx) => (
                <div key={gIdx} style={{ marginBottom: '1.25rem' }}>
                  {group.section && <div className="rec-section-label">{group.section}</div>}
                  <ol className="rec-step-list">
                    {group.steps.map((step) => (
                      <li key={step.id} className="rec-step-item">
                        <span className="rec-step-num">
                          {String(step.stepNumber).padStart(2, '0')}
                        </span>
                        <div style={{ flex: 1 }}>
                          <p className="rec-step-text">{step.instruction}</p>
                          {step.timerMinutes && (
                            <span className="rec-timer-chip">
                              <Clock size={10} />
                              {step.timerMinutes} min timer
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Delete Confirmation */}
        {showConfirmDelete && (
          <div className="rec-delete-confirm">
            <span>Remove &ldquo;{recipe.title}&rdquo; from the archive?</span>
            <div className="rec-delete-actions">
              <button
                type="button"
                className="rec-btn-secondary"
                onClick={() => setShowConfirmDelete(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rec-btn-danger"
                onClick={() => onDeleteRecipe(recipe.id)}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
