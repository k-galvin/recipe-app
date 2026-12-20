import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  PackagePlus,
  Plus,
  RefreshCw,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import {
  DAYS_OF_WEEK,
  GROCERY_AISLES,
  MEAL_SLOTS,
  MEAL_TAG_META,
  formatWeekRange,
  inferPantryDefaults,
  type DayKey,
  type GroceryAisle,
  type GroceryItem,
  type MealPlanEntry,
  type MealSlot,
  type MealTag,
  type PantryItem,
} from '../types/kitchen';

interface MealPlanViewProps {
  weekStart: string;
  weekOffset: number;
  onChangeWeekOffset: (delta: number) => void;
  onResetWeek: () => void;
  entries: MealPlanEntry[];
  recipes: Recipe[];
  pantryItems: PantryItem[];
  groceryItems: GroceryItem[];
  onSaveEntry: (entry: MealPlanEntry) => void;
  onDeleteEntry: (id: string) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onSaveGroceryItem: (item: GroceryItem) => void;
  onBulkAddGrocery: (items: GroceryItem[]) => void;
  onDeleteGroceryItem: (id: string) => void;
  onPutAwayChecked: (checkedItems: GroceryItem[]) => void;
}

export const MealPlanView: React.FC<MealPlanViewProps> = ({
  weekStart,
  weekOffset,
  onChangeWeekOffset,
  onResetWeek,
  entries,
  recipes,
  pantryItems,
  groceryItems,
  onSaveEntry,
  onDeleteEntry,
  onOpenRecipe,
  onSaveGroceryItem,
  onBulkAddGrocery,
  onDeleteGroceryItem,
  onPutAwayChecked,
}) => {
  // Slot editor modal state
  const [editingSlot, setEditingSlot] = useState<{
    dayKey: DayKey;
    slot: MealSlot;
    entry: MealPlanEntry | null;
  } | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftRecipeId, setDraftRecipeId] = useState<string>('');
  const [draftTag, setDraftTag] = useState<MealTag>('');
  const [draftNotes, setDraftNotes] = useState('');

  // Grocery quick-add state
  const [newGroceryName, setNewGroceryName] = useState('');
  const [newGroceryQty, setNewGroceryQty] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const weekEntries = useMemo(
    () => entries.filter((e) => e.weekStart === weekStart),
    [entries, weekStart]
  );

  const entryLookup = useMemo(() => {
    const map = new Map<string, MealPlanEntry>();
    weekEntries.forEach((e) => map.set(`${e.dayKey}:${e.slot}`, e));
    return map;
  }, [weekEntries]);

  const recipeLookup = useMemo(() => {
    const map = new Map<string, Recipe>();
    recipes.forEach((r) => map.set(r.id, r));
    return map;
  }, [recipes]);

  function openSlotEditor(dayKey: DayKey, slot: MealSlot) {
    const existing = entryLookup.get(`${dayKey}:${slot}`) || null;
    setEditingSlot({ dayKey, slot, entry: existing });
    setDraftTitle(existing?.title || '');
    setDraftRecipeId(existing?.recipeId || '');
    setDraftTag(existing?.tag || '');
    setDraftNotes(existing?.notes || '');
  }

  function handleSaveSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSlot) return;
    const title = draftTitle.trim();
    if (!title && !draftTag) {
      if (editingSlot.entry) {
        onDeleteEntry(editingSlot.entry.id);
      }
      setEditingSlot(null);
      return;
    }

    const entryId =
      editingSlot.entry?.id ||
      `${weekStart}_${editingSlot.dayKey}_${editingSlot.slot}`;

    onSaveEntry({
      id: entryId,
      weekStart,
      dayKey: editingSlot.dayKey,
      slot: editingSlot.slot,
      title: title || MEAL_TAG_META[draftTag].label,
      recipeId: draftRecipeId || null,
      tag: draftTag,
      notes: draftNotes.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditingSlot(null);
  }

  function handleAddGrocery(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newGroceryName.trim();
    if (!trimmed) return;
    const inferred = inferPantryDefaults(trimmed);
    const now = new Date().toISOString();
    onSaveGroceryItem({
      id: `groc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      quantity: newGroceryQty.trim(),
      aisle: inferred.aisle,
      checked: false,
      source: 'manual',
      createdAt: now,
      updatedAt: now,
    });
    setNewGroceryName('');
    setNewGroceryQty('');
  }

  function handleSyncGroceries() {
    const existingNames = new Set(
      groceryItems.map((g) => g.name.trim().toLowerCase())
    );
    const freshPantryNames = pantryItems
      .filter((p) => p.freshness === 'fresh')
      .map((p) => p.name.trim().toLowerCase());

    const toAdd: GroceryItem[] = [];
    const now = new Date().toISOString();

    // 1. Running Low pantry items
    pantryItems
      .filter((p) => p.freshness === 'low')
      .forEach((p) => {
        const key = p.name.trim().toLowerCase();
        if (!existingNames.has(key)) {
          existingNames.add(key);
          const inferred = inferPantryDefaults(p.name);
          toAdd.push({
            id: `groc-low-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: p.name,
            quantity: p.quantity || '',
            aisle: inferred.aisle,
            checked: false,
            source: 'pantry_low',
            createdAt: now,
            updatedAt: now,
          });
        }
      });

    // 2. Ingredients from recipes planned this week
    weekEntries.forEach((entry) => {
      if (!entry.recipeId) return;
      const recipe = recipeLookup.get(entry.recipeId);
      if (!recipe) return;

      recipe.ingredients.forEach((ing) => {
        const cleanName = (ing.name || ing.originalText || '').trim();
        if (!cleanName) return;
        const lower = cleanName.toLowerCase();
        if (existingNames.has(lower)) return;
        // Skip basic water/ice or things already fresh in pantry
        if (lower === 'water' || lower === 'ice') return;
        const alreadyHaveFresh = freshPantryNames.some(
          (pn) => pn.includes(lower) || lower.includes(pn)
        );
        if (alreadyHaveFresh) return;

        existingNames.add(lower);
        const inferred = inferPantryDefaults(cleanName);
        const qtyStr =
          ing.amount != null
            ? `${ing.amount}${ing.unit ? ` ${ing.unit}` : ''}`
            : '';

        toAdd.push({
          id: `groc-plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          quantity: qtyStr,
          aisle: inferred.aisle,
          checked: false,
          source: 'meal_plan',
          createdAt: now,
          updatedAt: now,
        });
      });
    });

    if (toAdd.length > 0) {
      onBulkAddGrocery(toAdd);
      setSyncMessage(`Added ${toAdd.length} item${toAdd.length === 1 ? '' : 's'} from your plan & low shelves`);
    } else {
      setSyncMessage('All planned ingredients & staples are already covered!');
    }
    window.setTimeout(() => setSyncMessage(null), 3000);
  }

  const checkedItems = useMemo(
    () => groceryItems.filter((g) => g.checked),
    [groceryItems]
  );

  const groupedGroceries = useMemo(() => {
    const groups = new Map<GroceryAisle, GroceryItem[]>();
    GROCERY_AISLES.forEach((a) => groups.set(a.key, []));
    groceryItems.forEach((item) => {
      const list = groups.get(item.aisle) || groups.get('other')!;
      list.push(item);
    });
    return GROCERY_AISLES.map((a) => ({
      ...a,
      items: groups.get(a.key) || [],
    })).filter((g) => g.items.length > 0);
  }, [groceryItems]);

  const todayDayKey: DayKey = useMemo(() => {
    const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    return map[new Date().getDay()];
  }, []);

  return (
    <div className="kit-planner-layout">
      {/* Left / Main: Weekly Meal Pad */}
      <section className="kit-week-pad">
        <div className="kit-week-header">
          <div>
            <span className="rec-overline rec-accent">WEEKLY DESK PAD</span>
            <h2 className="kit-week-title">{formatWeekRange(weekStart)}</h2>
          </div>

          <div className="kit-week-nav">
            <button
              type="button"
              className="rec-icon-btn"
              onClick={() => onChangeWeekOffset(-1)}
              aria-label="Previous week"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              className={`kit-chip ${weekOffset === 0 ? 'active' : ''}`}
              onClick={onResetWeek}
            >
              This Week
            </button>
            <button
              type="button"
              className="rec-icon-btn"
              onClick={() => onChangeWeekOffset(1)}
              aria-label="Next week"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="kit-days-grid">
          {DAYS_OF_WEEK.map((day) => {
            const isToday = weekOffset === 0 && day.key === todayDayKey;
            return (
              <div
                key={day.key}
                className={`kit-day-card ${isToday ? 'is-today' : ''}`}
              >
                <div className="kit-day-head">
                  <span className="kit-day-short">{day.short}</span>
                  <span className="kit-day-full">{day.full}</span>
                  {isToday && <span className="kit-today-dot">TODAY</span>}
                </div>

                <div className="kit-day-slots">
                  {MEAL_SLOTS.map((slot) => {
                    const entry = entryLookup.get(`${day.key}:${slot.key}`);
                    const linkedRecipe = entry?.recipeId
                      ? recipeLookup.get(entry.recipeId)
                      : null;

                    return (
                      <div
                        key={slot.key}
                        className={`kit-meal-slot ${entry ? 'is-filled' : 'is-empty'}`}
                        onClick={() => openSlotEditor(day.key, slot.key)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openSlotEditor(day.key, slot.key);
                          }
                        }}
                      >
                        <div className="kit-meal-slot-top">
                          <span className="kit-slot-label">{slot.label}</span>
                          {entry?.tag && (
                            <span
                              className={`kit-meal-tag ${MEAL_TAG_META[entry.tag].badgeClass}`}
                            >
                              {MEAL_TAG_META[entry.tag].label}
                            </span>
                          )}
                        </div>

                        {entry ? (
                          <div className="kit-meal-content">
                            <span className="kit-meal-title">{entry.title}</span>
                            {entry.notes && (
                              <span className="kit-meal-notes">{entry.notes}</span>
                            )}
                            {linkedRecipe && (
                              <button
                                type="button"
                                className="kit-meal-recipe-link"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenRecipe(linkedRecipe);
                                }}
                              >
                                Open recipe <ArrowUpRight size={10} />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="kit-meal-placeholder">+ plan</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Right Column: Smart Grocery Tear-Off Pad */}
      <aside className="kit-grocery-pad">
        <div className="kit-grocery-head">
          <div>
            <span className="rec-overline rec-accent">MARKET LIST</span>
            <h2 className="kit-grocery-title">Grocery Pad</h2>
          </div>
          <span className="kit-grocery-count">
            {groceryItems.filter((g) => !g.checked).length} left
          </span>
        </div>

        <button
          type="button"
          className="rec-btn-outline-accent kit-sync-btn"
          onClick={handleSyncGroceries}
        >
          <RefreshCw size={12} /> Sync from Meal Plan &amp; Low Pantry
        </button>

        {syncMessage && <div className="kit-sync-banner">{syncMessage}</div>}

        <form className="kit-grocery-form" onSubmit={handleAddGrocery}>
          <input
            type="text"
            className="rec-input"
            value={newGroceryName}
            onChange={(e) => setNewGroceryName(e.target.value)}
            placeholder="Add item... e.g. lemons, ricotta"
            aria-label="Grocery item name"
          />
          <input
            type="text"
            className="rec-input kit-grocery-qty-input"
            value={newGroceryQty}
            onChange={(e) => setNewGroceryQty(e.target.value)}
            placeholder="Qty"
            aria-label="Grocery item quantity"
          />
          <button
            type="submit"
            className="rec-btn-primary"
            disabled={!newGroceryName.trim()}
            aria-label="Add grocery item"
          >
            <Plus size={13} />
          </button>
        </form>

        <div className="kit-grocery-list">
          {groupedGroceries.length === 0 ? (
            <div className="kit-grocery-empty">
              <ShoppingBasket size={20} strokeWidth={1.5} />
              <p>Your market list is clear.</p>
              <span>Add items above or sync from your weekly plan.</span>
            </div>
          ) : (
            groupedGroceries.map((group) => (
              <div key={group.key} className="kit-grocery-group">
                <span className="kit-aisle-label">{group.label}</span>
                <ul>
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className={`kit-grocery-row ${item.checked ? 'is-checked' : ''}`}
                    >
                      <button
                        type="button"
                        className="kit-grocery-check"
                        onClick={() =>
                          onSaveGroceryItem({
                            ...item,
                            checked: !item.checked,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        aria-label={`Mark ${item.name} ${item.checked ? 'unchecked' : 'checked'}`}
                      >
                        <span className={`kit-checkbox ${item.checked ? 'checked' : ''}`}>
                          {item.checked && <Check size={10} />}
                        </span>
                        <span className="kit-grocery-name">{item.name}</span>
                        {item.quantity && (
                          <span className="kit-grocery-qty">{item.quantity}</span>
                        )}
                      </button>

                      <div className="kit-grocery-row-right">
                        {item.source === 'pantry_low' && (
                          <span className="kit-source-pill">low</span>
                        )}
                        {item.source === 'meal_plan' && (
                          <span className="kit-source-pill">plan</span>
                        )}
                        <button
                          type="button"
                          className="kit-grocery-del"
                          onClick={() => onDeleteGroceryItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        {checkedItems.length > 0 && (
          <div className="kit-grocery-footer">
            <button
              type="button"
              className="rec-btn-primary"
              style={{ width: '100%' }}
              onClick={() => onPutAwayChecked(checkedItems)}
            >
              <PackagePlus size={13} /> Put {checkedItems.length} Checked Away → Shelves
            </button>
          </div>
        )}
      </aside>

      {/* Meal Slot Editor Modal */}
      {editingSlot && (
        <div
          className="kit-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingSlot(null);
          }}
        >
          <form
            className="kit-modal-card kit-slot-modal"
            role="dialog"
            aria-modal="true"
            onSubmit={handleSaveSlot}
          >
            <div className="kit-modal-header">
              <div>
                <span className="rec-overline rec-accent">
                  {DAYS_OF_WEEK.find((d) => d.key === editingSlot.dayKey)?.full} //{' '}
                  {MEAL_SLOTS.find((s) => s.key === editingSlot.slot)?.label}
                </span>
                <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.1rem', fontWeight: 800 }}>
                  Plan Meal
                </h3>
              </div>
              <button
                type="button"
                className="rec-icon-btn"
                onClick={() => setEditingSlot(null)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="kit-item-modal-body">
              {recipes.length > 0 && (
                <label className="kit-field">
                  <span className="rec-overline">Pick from Saved Recipes (optional)</span>
                  <select
                    className="rec-input"
                    value={draftRecipeId}
                    onChange={(e) => {
                      const rid = e.target.value;
                      setDraftRecipeId(rid);
                      const rec = recipeLookup.get(rid);
                      if (rec) setDraftTitle(rec.title);
                    }}
                  >
                    <option value="">— Freeform meal —</option>
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="kit-field">
                <span className="rec-overline">Meal / Idea</span>
                <input
                  type="text"
                  className="rec-input"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="e.g. Whipped ricotta toast, Chili crisp eggs..."
                  autoFocus
                />
              </label>

              <div className="kit-field">
                <span className="rec-overline">Vibe Stamp</span>
                <div className="kit-chip-group">
                  {(['', 'leftovers', 'cleanout', 'dining_out', 'prep'] as MealTag[]).map(
                    (t) => (
                      <button
                        key={t || 'none'}
                        type="button"
                        className={`kit-chip ${draftTag === t ? 'active' : ''}`}
                        onClick={() => setDraftTag(t)}
                      >
                        {MEAL_TAG_META[t].label}
                      </button>
                    )
                  )}
                </div>
              </div>

              <label className="kit-field">
                <span className="rec-overline">Note</span>
                <input
                  type="text"
                  className="rec-input"
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="e.g. use up the spinach, make extra for Tuesday lunch"
                />
              </label>
            </div>

            <div className="kit-item-modal-footer">
              {editingSlot.entry ? (
                <button
                  type="button"
                  className="rec-btn-danger"
                  onClick={() => {
                    onDeleteEntry(editingSlot.entry!.id);
                    setEditingSlot(null);
                  }}
                >
                  <Trash2 size={12} /> Clear Slot
                </button>
              ) : (
                <span />
              )}
              <button type="submit" className="rec-btn-primary">
                <Check size={12} /> Save to Plan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
