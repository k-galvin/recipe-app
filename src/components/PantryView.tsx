import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import {
  CUPBOARD_SHELVES,
  FRIDGE_SHELVES,
  PANTRY_SPRITES,
  SPRITE_MAP,
  STARTER_PANTRY_ITEMS,
  inferPantryDefaults,
  type CoreStaple,
  type Freshness,
  type PantryItem,
  type PantryLocation,
  type PantryShelf,
  type PantrySprite,
} from '../types/kitchen';

interface PantryViewProps {
  items: PantryItem[];
  recipes: Recipe[];
  coreStaples: CoreStaple[];
  onSaveItem: (item: PantryItem) => void;
  onBulkAddItems: (items: PantryItem[]) => void;
  onDeleteItem: (id: string) => void;
  onAddToGrocery: (name: string, quantity?: string) => void;
  onBulkRestockStaples: (staples: CoreStaple[]) => number;
  onSaveCoreStaple: (staple: CoreStaple) => void;
  onDeleteCoreStaple: (id: string) => void;
  onOpenRecipe: (recipe: Recipe) => void;
}

const FRESHNESS_OPTIONS: { key: Freshness; label: string }[] = [
  { key: 'fresh', label: 'Fresh' },
  { key: 'use_soon', label: 'Use Soon' },
  { key: 'low', label: 'Running Low' },
];

// Order fridge shelves like a real fridge: Dairy/Eggs top, Sauces middle, Drinks lower, Produce in the bottom Crisper Drawer!
const REAL_FRIDGE_UPPER: { key: PantryShelf; shortLabel: string }[] = [
  { key: 'dairy', shortLabel: 'Dairy & Eggs' },
  { key: 'condiments', shortLabel: 'Sauces & Jars' },
  { key: 'drinks', shortLabel: 'Drinks & Prep' },
];

const REAL_CUPBOARD_SHELVES: { key: PantryShelf; shortLabel: string }[] = [
  { key: 'snacks', shortLabel: 'Tea, Coffee & Treats' },
  { key: 'grains', shortLabel: 'Grains & Breakfast' },
  { key: 'baking', shortLabel: 'Baking & Spices' },
  { key: 'jars', shortLabel: 'Oils & Jars' },
];

export const PantryView: React.FC<PantryViewProps> = ({
  items,
  recipes,
  coreStaples,
  onSaveItem,
  onBulkAddItems,
  onDeleteItem,
  onAddToGrocery,
  onBulkRestockStaples,
  onSaveCoreStaple,
  onDeleteCoreStaple,
  onOpenRecipe,
}) => {
  // Quick-add state
  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newLocation, setNewLocation] = useState<PantryLocation>('fridge');
  const [newShelf, setNewShelf] = useState<PantryShelf>('produce');
  const [newSprite, setNewSprite] = useState<PantrySprite>('greens');
  const [customSpriteChosen, setCustomSpriteChosen] = useState(false);
  const [spritePickerOpen, setSpritePickerOpen] = useState(false);

  // Filter state
  const [cabinetFilter, setCabinetFilter] = useState<'both' | 'fridge' | 'cupboard'>('both');
  const [freshnessFilter, setFreshnessFilter] = useState<'all' | 'use_soon' | 'low'>('all');

  // Edit modal
  const [editingItem, setEditingItem] = useState<PantryItem | null>(null);
  const [groceryToast, setGroceryToast] = useState<string | null>(null);
  const [newStapleName, setNewStapleName] = useState('');
  const [newStapleQty, setNewStapleQty] = useState('');

  // Evaluate each Feel-Good Core Staple against current Larder items
  const stapleStatuses = useMemo(() => {
    return coreStaples.map((staple) => {
      const keywords = [
        staple.name.toLowerCase(),
        ...staple.matchKeywords.map((k) => k.toLowerCase()),
      ].filter(Boolean);
      const excludes = (staple.excludeKeywords || []).map((k) => k.toLowerCase());

      const matched = items.find((p) => {
        const pLower = p.name.toLowerCase();
        if (excludes.some((ex) => pLower.includes(ex))) return false;
        return keywords.some((kw) => {
          const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return new RegExp(`\\b${escaped}`, 'i').test(pLower);
        });
      });

      const status: 'stocked' | 'low' | 'missing' = !matched
        ? 'missing'
        : matched.freshness === 'low'
        ? 'low'
        : 'stocked';

      return { staple, status, matched };
    });
  }, [coreStaples, items]);

  const stockedStapleCount = useMemo(
    () => stapleStatuses.filter((s) => s.status === 'stocked').length,
    [stapleStatuses]
  );

  const missingOrLowStaples = useMemo(
    () => stapleStatuses.filter((s) => s.status !== 'stocked').map((s) => s.staple),
    [stapleStatuses]
  );

  function handleRestockAllMissing() {
    if (missingOrLowStaples.length === 0) return;
    const added = onBulkRestockStaples(missingOrLowStaples);
    setGroceryToast(
      added > 0
        ? `Added ${added} missing staple${added === 1 ? '' : 's'} to Grocery List`
        : 'All missing staples are already on your Grocery List'
    );
    window.setTimeout(() => setGroceryToast(null), 2600);
  }

  function handleAddCustomStaple(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newStapleName.trim();
    if (!trimmed) return;
    const staple: CoreStaple = {
      id: `staple-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      defaultQuantity: newStapleQty.trim(),
      matchKeywords: [trimmed.toLowerCase()],
      sortOrder: coreStaples.length,
    };
    onSaveCoreStaple(staple);
    setNewStapleName('');
    setNewStapleQty('');
  }

  function handleNameChange(val: string) {
    setNewName(val);
    if (!customSpriteChosen && val.trim().length > 1) {
      const inferred = inferPantryDefaults(val);
      setNewLocation(inferred.location);
      setNewShelf(inferred.shelf);
      setNewSprite(inferred.sprite);
    }
  }

  function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const item: PantryItem = {
      id: `pantry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      location: newLocation,
      shelf: newShelf,
      sprite: newSprite,
      quantity: newQty.trim(),
      freshness: 'fresh',
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    onSaveItem(item);
    setNewName('');
    setNewQty('');
    setCustomSpriteChosen(false);
    setSpritePickerOpen(false);
  }

  function handleStockBasics() {
    const now = new Date().toISOString();
    const seeded: PantryItem[] = STARTER_PANTRY_ITEMS.map((s, idx) => ({
      ...s,
      id: `pantry-seed-${Date.now()}-${idx}`,
      createdAt: now,
      updatedAt: now,
    }));
    onBulkAddItems(seeded);
  }

  function triggerAddToGrocery(item: PantryItem) {
    onAddToGrocery(item.name, item.quantity);
    setGroceryToast(`Added "${item.name}" to Grocery List`);
    window.setTimeout(() => setGroceryToast(null), 2200);
  }

  const visibleItems = useMemo(() => {
    if (freshnessFilter === 'all') return items;
    return items.filter((i) => i.freshness === freshnessFilter);
  }, [items, freshnessFilter]);

  const useSoonCount = useMemo(
    () => items.filter((i) => i.freshness === 'use_soon').length,
    [items]
  );
  const lowCount = useMemo(
    () => items.filter((i) => i.freshness === 'low').length,
    [items]
  );

  // "Cook from my Fridge" recipe matcher
  const fridgeMatches = useMemo(() => {
    if (items.length === 0 || recipes.length === 0) return [];
    const pantryTokens = items
      .filter((i) => i.freshness !== 'low')
      .flatMap((i) =>
        i.name
          .toLowerCase()
          .replace(/[^a-z\s]/g, ' ')
          .split(/\s+/)
          .filter(
            (w) =>
              w.length >= 3 &&
              !['and', 'the', 'with', 'fresh', 'organic', 'extra', 'virgin'].includes(w)
          )
      );
    const uniqueTokens = Array.from(new Set(pantryTokens));
    if (uniqueTokens.length === 0) return [];

    return recipes
      .map((recipe) => {
        const matched: string[] = [];
        for (const ing of recipe.ingredients) {
          const ingLower = `${ing.name} ${ing.originalText}`.toLowerCase();
          if (uniqueTokens.some((tok) => ingLower.includes(tok))) {
            matched.push(ing.name || ing.originalText);
          }
        }
        return {
          recipe,
          matchedCount: matched.length,
          totalCount: Math.max(1, recipe.ingredients.length),
          matchedNames: matched.slice(0, 4),
        };
      })
      .filter((m) => m.matchedCount >= 2)
      .sort((a, b) => b.matchedCount - a.matchedCount)
      .slice(0, 4);
  }, [items, recipes]);

  const activeShelvesForLocation =
    newLocation === 'fridge' ? FRIDGE_SHELVES : CUPBOARD_SHELVES;

  function renderShelfItem(item: PantryItem) {
    return (
      <button
        key={item.id}
        type="button"
        className={`kit-item-card is-${item.freshness}`}
        onClick={() => setEditingItem({ ...item })}
        title={`${item.name}${item.quantity ? ` (${item.quantity})` : ''}${
          item.notes ? ` — ${item.notes}` : ''
        }`}
      >
        {item.freshness !== 'fresh' && (
          <span className={`kit-fresh-stamp stamp-${item.freshness}`}>
            {item.freshness === 'use_soon' ? 'use soon' : 'low'}
          </span>
        )}
        <div className="kit-item-sprite-wrap">
          <img
            src={SPRITE_MAP[item.sprite] || SPRITE_MAP.greens}
            alt={item.name}
            className="kit-item-sprite"
            draggable={false}
          />
        </div>
        <span className="kit-item-tag" aria-hidden="true">
          {item.name}
          {item.quantity ? <span className="kit-item-tag-qty"> · {item.quantity}</span> : null}
        </span>
      </button>
    );
  }

  const fridgeItems = visibleItems.filter((i) => i.location === 'fridge');
  const cupboardItems = visibleItems.filter((i) => i.location === 'cupboard');
  const crisperItems = fridgeItems.filter((i) => i.shelf === 'produce');

  return (
    <div className="kit-pantry-view">
      {/* Toast */}
      {groceryToast && (
        <div className="kit-toast" role="status">
          <Check size={13} /> {groceryToast}
        </div>
      )}

      {/* Sleek Quick-Add Bar + Filter Row */}
      <div className="kit-top-controls">
        <form className="kit-quick-add" onSubmit={handleQuickAdd}>
          <div className="kit-quick-add-row">
            <button
              type="button"
              className="kit-sprite-trigger"
              onClick={() => setSpritePickerOpen((p) => !p)}
              title="Choose illustration"
              aria-label="Choose watercolor illustration"
            >
              <img src={SPRITE_MAP[newSprite]} alt="" />
            </button>

            <input
              type="text"
              className="rec-input kit-quick-name"
              value={newName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Add item (e.g. comté, matcha, skyr)..."
              aria-label="Item name"
            />

            <input
              type="text"
              className="rec-input kit-quick-qty"
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              placeholder="Qty"
              aria-label="Quantity"
            />

            <select
              className="rec-input kit-quick-select kit-quick-select--location"
              value={newLocation}
              onChange={(e) => {
                const loc = e.target.value as PantryLocation;
                setNewLocation(loc);
                setNewShelf(loc === 'fridge' ? 'produce' : 'grains');
              }}
              aria-label="Cabinet"
            >
              <option value="fridge">Fridge</option>
              <option value="cupboard">Cupboard</option>
            </select>

            <select
              className="rec-input kit-quick-select kit-quick-select--shelf"
              value={newShelf}
              onChange={(e) => setNewShelf(e.target.value as PantryShelf)}
              aria-label="Shelf"
            >
              {activeShelvesForLocation.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>

            <button type="submit" className="rec-btn-primary kit-quick-submit" disabled={!newName.trim()}>
              <Plus size={13} /> Stock
            </button>
          </div>

          {spritePickerOpen && (
            <div className="kit-sprite-picker">
              <div className="kit-sprite-picker-head">
                <span className="rec-overline rec-accent">PICK AN ILLUSTRATION</span>
                <button
                  type="button"
                  className="rec-btn-ghost"
                  onClick={() => setSpritePickerOpen(false)}
                >
                  <X size={13} /> Close
                </button>
              </div>
              <div className="kit-sprite-grid">
                {PANTRY_SPRITES.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`kit-sprite-opt ${newSprite === opt.key ? 'active' : ''}`}
                    onClick={() => {
                      setNewSprite(opt.key);
                      setCustomSpriteChosen(true);
                      setSpritePickerOpen(false);
                    }}
                  >
                    <img src={opt.imageUrl} alt={opt.label} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        <div className="kit-filter-row">
          <div className="kit-chip-group">
            <button
              type="button"
              className={`kit-chip ${cabinetFilter === 'both' ? 'active' : ''}`}
              onClick={() => setCabinetFilter('both')}
            >
              <span>All</span>
              <span className="kit-chip-count">{items.length}</span>
            </button>
            <button
              type="button"
              className={`kit-chip ${cabinetFilter === 'fridge' ? 'active' : ''}`}
              onClick={() => setCabinetFilter('fridge')}
            >
              <span>Fridge</span>
              <span className="kit-chip-count">
                {items.filter((i) => i.location === 'fridge').length}
              </span>
            </button>
            <button
              type="button"
              className={`kit-chip ${cabinetFilter === 'cupboard' ? 'active' : ''}`}
              onClick={() => setCabinetFilter('cupboard')}
            >
              <span>Cupboard</span>
              <span className="kit-chip-count">
                {items.filter((i) => i.location === 'cupboard').length}
              </span>
            </button>
          </div>

          <div className="kit-chip-group">
            <button
              type="button"
              className={`kit-chip ${freshnessFilter === 'use_soon' ? 'active' : ''}`}
              onClick={() =>
                setFreshnessFilter((prev) => (prev === 'use_soon' ? 'all' : 'use_soon'))
              }
            >
              <span>Use Soon</span>
              <span className="kit-chip-count">{useSoonCount}</span>
            </button>
            <button
              type="button"
              className={`kit-chip ${freshnessFilter === 'low' ? 'active' : ''}`}
              onClick={() =>
                setFreshnessFilter((prev) => (prev === 'low' ? 'all' : 'low'))
              }
            >
              <span>Low</span>
              <span className="kit-chip-count">{lowCount}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty Welcome State */}
      {items.length === 0 ? (
        <div className="kit-empty-larder">
          <div className="kit-empty-sprites">
            <img src={SPRITE_MAP.eggs} alt="" />
            <img src={SPRITE_MAP.butter} alt="" />
            <img src={SPRITE_MAP.bread} alt="" />
            <img src={SPRITE_MAP.matcha} alt="" />
            <img src={SPRITE_MAP.chai} alt="" />
          </div>
          <span className="rec-overline rec-accent">YOUR ILLUSTRATED LARDER</span>
          <h2 className="kit-empty-title">your shelves are ready to stock</h2>
          <p>
            Add what&rsquo;s in your fridge &amp; cupboard above, or start with everyday staples.
          </p>
          <button type="button" className="rec-btn-primary" onClick={handleStockBasics}>
            <Sparkles size={13} /> Stock with Everyday Staples
          </button>
        </div>
      ) : (
        <>
          {/* REALISTIC ILLUSTRATED FRIDGE & WOODEN CUPBOARD */}
          <div
            className={`kit-cabinets-grid ${
              cabinetFilter !== 'both' ? 'is-single' : ''
            }`}
          >
            {/* ── THE FRIDGE ── */}
            {(cabinetFilter === 'both' || cabinetFilter === 'fridge') && (
              <section className="kit-fridge-appliance" aria-label="The Fridge">
                {/* Outer enamel bezel + top bar */}
                <div className="kit-fridge-top-bar">
                  <div className="kit-appliance-badge">
                    <span className="kit-fridge-temp-dot" />
                    <span className="kit-appliance-name">FRIDGE</span>
                    <span className="kit-appliance-meta">38°F</span>
                  </div>
                  <div className="kit-fridge-light-bar" aria-hidden="true" />
                  <span className="kit-appliance-count">{fridgeItems.length}</span>
                </div>

                {/* Recessed illuminated interior cavity */}
                <div className="kit-fridge-cavity">
                  <div className="kit-fridge-glow" aria-hidden="true" />

                  {/* 3 Frosted Glass Shelves */}
                  {REAL_FRIDGE_UPPER.map((shelf) => {
                    const shelfItems = fridgeItems.filter((i) => i.shelf === shelf.key);
                    return (
                      <div key={shelf.key} className="kit-fridge-shelf">
                        <span className="kit-etched-tag">{shelf.shortLabel}</span>
                        <div className="kit-shelf-items">
                          {shelfItems.length > 0 ? (
                            shelfItems.map(renderShelfItem)
                          ) : (
                            <span className="kit-shelf-empty-dot">·</span>
                          )}
                        </div>
                        <div className="kit-glass-ledge" aria-hidden="true" />
                      </div>
                    );
                  })}

                  {/* Bottom Frosted Crisper Drawer (Produce & Herbs) */}
                  <div className="kit-crisper-drawer">
                    <div className="kit-crisper-top-lip">
                      <span className="kit-etched-tag">Crisper · Produce</span>
                      <span className="kit-crisper-handle" aria-hidden="true" />
                    </div>
                    <div className="kit-crisper-bin">
                      <div className="kit-shelf-items">
                        {crisperItems.length > 0 ? (
                          crisperItems.map(renderShelfItem)
                        ) : (
                          <span className="kit-shelf-empty-dot">·</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ── THE WOODEN CUPBOARD ── */}
            {(cabinetFilter === 'both' || cabinetFilter === 'cupboard') && (
              <section className="kit-cupboard-appliance" aria-label="The Cupboard">
                {/* Crown molding header */}
                <div className="kit-cupboard-crown">
                  <div className="kit-appliance-badge">
                    <span className="kit-brass-knob" aria-hidden="true" />
                    <span className="kit-appliance-name">CUPBOARD</span>
                  </div>
                  <span className="kit-appliance-count">{cupboardItems.length}</span>
                </div>

                {/* Recessed wood-framed pantry cavity */}
                <div className="kit-cupboard-cavity">
                  {REAL_CUPBOARD_SHELVES.map((shelf) => {
                    const shelfItems = cupboardItems.filter((i) => i.shelf === shelf.key);
                    return (
                      <div key={shelf.key} className="kit-wood-shelf-bay">
                        <span className="kit-brass-tag">{shelf.shortLabel}</span>
                        <div className="kit-shelf-items">
                          {shelfItems.length > 0 ? (
                            shelfItems.map(renderShelfItem)
                          ) : (
                            <span className="kit-shelf-empty-dot">·</span>
                          )}
                        </div>
                        <div className="kit-oak-plank" aria-hidden="true" />
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Feel-Good Core Staples Blueprint */}
          <section className="kit-core-staples" aria-label="Feel-Good Core Staples">
            <div className="kit-core-staples__header">
              <div className="kit-core-staples__title-group">
                <span className="rec-overline rec-accent">
                  <Sparkles size={10} style={{ display: 'inline', marginRight: 5 }} />
                  FEEL-GOOD CORE STAPLES
                </span>
                <span className="kit-core-staples__ratio">
                  {stockedStapleCount}/{coreStaples.length} stocked
                </span>
              </div>

              {missingOrLowStaples.length > 0 && (
                <button
                  type="button"
                  className="rec-btn-primary kit-core-staples__restock"
                  onClick={handleRestockAllMissing}
                >
                  <ShoppingBasket size={12} />
                  <span>Restock Missing ({missingOrLowStaples.length}) → Grocery List</span>
                </button>
              )}
            </div>

            <div className="kit-core-staples__grid">
              {stapleStatuses.map(({ staple, status }) => (
                <div
                  key={staple.id}
                  className={`kit-staple-chip is-${status}`}
                >
                  <button
                    type="button"
                    className="kit-staple-chip__main"
                    onClick={() => {
                      if (status !== 'stocked') {
                        onAddToGrocery(staple.name, staple.defaultQuantity);
                        setGroceryToast(`Added "${staple.name}" to Grocery List`);
                        window.setTimeout(() => setGroceryToast(null), 2200);
                      }
                    }}
                    title={
                      status === 'stocked'
                        ? `${staple.name} is stocked`
                        : `Click to add ${staple.name} to Grocery List`
                    }
                  >
                    <span className={`kit-staple-dot is-${status}`} aria-hidden="true">
                      {status === 'stocked' ? <Check size={9} strokeWidth={2.5} /> : null}
                    </span>
                    <span className="kit-staple-name">{staple.name}</span>
                    {status === 'low' && <span className="kit-staple-meta">low</span>}
                    {status === 'missing' && <span className="kit-staple-meta">+ list</span>}
                  </button>
                  <button
                    type="button"
                    className="kit-staple-chip__del"
                    onClick={() => onDeleteCoreStaple(staple.id)}
                    aria-label={`Remove ${staple.name} from core staples`}
                    title="Remove staple"
                  >
                    <X size={9} />
                  </button>
                </div>
              ))}

              <form className="kit-staple-add-form" onSubmit={handleAddCustomStaple}>
                <input
                  type="text"
                  className="kit-staple-add-input"
                  value={newStapleName}
                  onChange={(e) => setNewStapleName(e.target.value)}
                  placeholder="+ Add staple..."
                  aria-label="Add feel-good core staple"
                />
                {newStapleName.trim() && (
                  <>
                    <input
                      type="text"
                      className="kit-staple-add-qty"
                      value={newStapleQty}
                      onChange={(e) => setNewStapleQty(e.target.value)}
                      placeholder="Qty"
                      aria-label="Default quantity"
                    />
                    <button type="submit" className="kit-staple-add-btn">
                      Add
                    </button>
                  </>
                )}
              </form>
            </div>
          </section>

          {/* Cook from my Fridge */}
          {fridgeMatches.length > 0 && (
            <section className="kit-cook-from-fridge">
              <div className="kit-cff-header">
                <span className="rec-overline rec-accent">
                  <ChefHat size={10} style={{ display: 'inline', marginRight: 5 }} />
                  COOK FROM YOUR SHELVES
                </span>
              </div>
              <div className="kit-cff-grid">
                {fridgeMatches.map(({ recipe, matchedCount, totalCount, matchedNames }) => (
                  <button
                    key={recipe.id}
                    type="button"
                    className="kit-cff-card"
                    onClick={() => onOpenRecipe(recipe)}
                  >
                    <span className="kit-cff-match-badge">
                      {matchedCount}/{totalCount} on hand
                    </span>
                    <div className="kit-cff-recipe-title">{recipe.title}</div>
                    <div className="kit-cff-ingredients">
                      {matchedNames.join(' · ')}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Fixed Centered Item Editor Modal */}
      {editingItem && (
        <div
          className="kit-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingItem(null);
          }}
        >
          <div className="kit-modal-card kit-item-modal" role="dialog" aria-modal="true">
            <div className="kit-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <img
                  src={SPRITE_MAP[editingItem.sprite] || SPRITE_MAP.greens}
                  alt=""
                  className="kit-modal-sprite"
                />
                <div>
                  <span className="rec-overline rec-accent">SHELF ITEM</span>
                  <h3 style={{ margin: '0.15rem 0 0', fontSize: '1.1rem', fontWeight: 800 }}>
                    {editingItem.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                className="rec-icon-btn"
                onClick={() => setEditingItem(null)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="kit-item-modal-body">
              <div className="kit-field-row">
                <label className="kit-field">
                  <span className="rec-overline">Name</span>
                  <input
                    type="text"
                    className="rec-input"
                    value={editingItem.name}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, name: e.target.value })
                    }
                  />
                </label>
                <label className="kit-field">
                  <span className="rec-overline">Quantity</span>
                  <input
                    type="text"
                    className="rec-input"
                    value={editingItem.quantity}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, quantity: e.target.value })
                    }
                    placeholder="e.g. ½ carton"
                  />
                </label>
              </div>

              <div className="kit-field">
                <span className="rec-overline">Freshness</span>
                <div className="kit-chip-group">
                  {FRESHNESS_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`kit-chip ${editingItem.freshness === opt.key ? 'active' : ''}`}
                      onClick={() =>
                        setEditingItem({ ...editingItem, freshness: opt.key })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="kit-field-row">
                <label className="kit-field">
                  <span className="rec-overline">Cabinet</span>
                  <select
                    className="rec-input"
                    value={editingItem.location}
                    onChange={(e) => {
                      const loc = e.target.value as PantryLocation;
                      setEditingItem({
                        ...editingItem,
                        location: loc,
                        shelf: loc === 'fridge' ? 'produce' : 'grains',
                      });
                    }}
                  >
                    <option value="fridge">Fridge</option>
                    <option value="cupboard">Cupboard</option>
                  </select>
                </label>

                <label className="kit-field">
                  <span className="rec-overline">Shelf</span>
                  <select
                    className="rec-input"
                    value={editingItem.shelf}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        shelf: e.target.value as PantryShelf,
                      })
                    }
                  >
                    {(editingItem.location === 'fridge'
                      ? FRIDGE_SHELVES
                      : CUPBOARD_SHELVES
                    ).map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="kit-field">
                <span className="rec-overline">Notes</span>
                <input
                  type="text"
                  className="rec-input"
                  value={editingItem.notes}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, notes: e.target.value })
                  }
                  placeholder="e.g. best toasted, use in Friday's pasta..."
                />
              </label>

              <div className="kit-field">
                <span className="rec-overline">Illustration</span>
                <div className="kit-sprite-grid kit-sprite-grid--compact">
                  {PANTRY_SPRITES.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`kit-sprite-opt ${
                        editingItem.sprite === opt.key ? 'active' : ''
                      }`}
                      onClick={() =>
                        setEditingItem({ ...editingItem, sprite: opt.key })
                      }
                      title={opt.label}
                    >
                      <img src={opt.imageUrl} alt={opt.label} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="kit-item-modal-footer">
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="rec-btn-danger"
                  onClick={() => {
                    onDeleteItem(editingItem.id);
                    setEditingItem(null);
                  }}
                >
                  <Trash2 size={12} /> Used Up
                </button>
                <button
                  type="button"
                  className="rec-btn-secondary"
                  onClick={() => {
                    triggerAddToGrocery(editingItem);
                  }}
                >
                  <ShoppingBasket size={12} /> + Grocery
                </button>
              </div>
              <button
                type="button"
                className="rec-btn-primary"
                onClick={() => {
                  if (editingItem.name.trim()) {
                    onSaveItem({
                      ...editingItem,
                      name: editingItem.name.trim(),
                      updatedAt: new Date().toISOString(),
                    });
                    setEditingItem(null);
                  }
                }}
              >
                <Check size={12} /> Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
