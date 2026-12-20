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
  type Freshness,
  type PantryItem,
  type PantryLocation,
  type PantryShelf,
  type PantrySprite,
} from '../types/kitchen';

interface PantryViewProps {
  items: PantryItem[];
  recipes: Recipe[];
  onSaveItem: (item: PantryItem) => void;
  onBulkAddItems: (items: PantryItem[]) => void;
  onDeleteItem: (id: string) => void;
  onAddToGrocery: (name: string, quantity?: string) => void;
  onOpenRecipe: (recipe: Recipe) => void;
}

const FRESHNESS_OPTIONS: { key: Freshness; label: string }[] = [
  { key: 'fresh', label: 'Fresh' },
  { key: 'use_soon', label: 'Use Soon' },
  { key: 'low', label: 'Running Low' },
];

export const PantryView: React.FC<PantryViewProps> = ({
  items,
  recipes,
  onSaveItem,
  onBulkAddItems,
  onDeleteItem,
  onAddToGrocery,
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

  // Filter / mobile cabinet switcher
  const [cabinetFilter, setCabinetFilter] = useState<'both' | 'fridge' | 'cupboard'>('both');
  const [freshnessFilter, setFreshnessFilter] = useState<'all' | 'use_soon' | 'low'>('all');

  // Edit modal
  const [editingItem, setEditingItem] = useState<PantryItem | null>(null);
  const [groceryToast, setGroceryToast] = useState<string | null>(null);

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
          .filter((w) => w.length >= 3 && !['and', 'the', 'with', 'fresh', 'organic', 'extra', 'virgin'].includes(w))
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

  function renderCabinet(
    title: string,
    subtitle: string,
    location: 'fridge' | 'cupboard',
    shelves: { key: PantryShelf; label: string; hint: string }[]
  ) {
    const locItems = visibleItems.filter((i) => i.location === location);

    return (
      <section className={`kit-cabinet kit-cabinet--${location}`}>
        <div className="kit-cabinet-header">
          <div>
            <span className="rec-overline rec-accent">
              {location === 'fridge' ? 'CHILLED // 38°F' : 'DRY GOODS // LARDER'}
            </span>
            <h2 className="kit-cabinet-title">{title}</h2>
            <p className="kit-cabinet-sub">{subtitle}</p>
          </div>
          <div className="kit-cabinet-meta">
            <span className="kit-cabinet-count">
              {locItems.length} {locItems.length === 1 ? 'item' : 'items'}
            </span>
            <span className={`kit-cabinet-handle kit-cabinet-handle--${location}`} aria-hidden="true" />
          </div>
        </div>

        <div className="kit-shelves">
          {shelves.map((shelf) => {
            const shelfItems = locItems.filter((i) => i.shelf === shelf.key);
            return (
              <div key={shelf.key} className="kit-shelf">
                <div className="kit-shelf-label-row">
                  <span className="kit-shelf-name">{shelf.label}</span>
                  <span className="kit-shelf-hint">{shelf.hint}</span>
                </div>

                <div className="kit-shelf-stage">
                  {shelfItems.length > 0 ? (
                    <div className="kit-shelf-items">
                      {shelfItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`kit-item-card is-${item.freshness}`}
                          onClick={() => setEditingItem({ ...item })}
                          title={item.notes || `${item.name} — click to edit`}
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
                          <span className="kit-item-name">{item.name}</span>
                          {item.quantity && (
                            <span className="kit-item-qty">{item.quantity}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="kit-shelf-empty">
                      <span>shelf clear</span>
                    </div>
                  )}
                  <div className="kit-shelf-ledge" aria-hidden="true" />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="kit-pantry-view">
      {/* Toast */}
      {groceryToast && (
        <div className="kit-toast" role="status">
          <Check size={13} /> {groceryToast}
        </div>
      )}

      {/* Quick-Add Shelf Bar */}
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
            placeholder="Stock your shelves... e.g. oat milk, avocados, chili crisp, sourdough"
            aria-label="Item name"
          />

          <input
            type="text"
            className="rec-input kit-quick-qty"
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            placeholder="Qty (e.g. 1 jar)"
            aria-label="Quantity"
          />

          <select
            className="rec-input kit-quick-select"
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
            className="rec-input kit-quick-select"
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

          <button type="submit" className="rec-btn-primary" disabled={!newName.trim()}>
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

      {/* Filter & Status Bar */}
      <div className="kit-pantry-toolbar">
        <div className="rec-pills">
          <button
            type="button"
            className={`rec-pill ${cabinetFilter === 'both' ? 'active' : ''}`}
            onClick={() => setCabinetFilter('both')}
          >
            <span>All Shelves</span>
            <span className="rec-pill-count">{items.length}</span>
          </button>
          <button
            type="button"
            className={`rec-pill ${cabinetFilter === 'fridge' ? 'active' : ''}`}
            onClick={() => setCabinetFilter('fridge')}
          >
            <span>Fridge</span>
            <span className="rec-pill-count">
              {items.filter((i) => i.location === 'fridge').length}
            </span>
          </button>
          <button
            type="button"
            className={`rec-pill ${cabinetFilter === 'cupboard' ? 'active' : ''}`}
            onClick={() => setCabinetFilter('cupboard')}
          >
            <span>Cupboard</span>
            <span className="rec-pill-count">
              {items.filter((i) => i.location === 'cupboard').length}
            </span>
          </button>
        </div>

        <div className="rec-quick-toggles">
          <button
            type="button"
            className={`rec-pill ${freshnessFilter === 'use_soon' ? 'active' : ''}`}
            onClick={() =>
              setFreshnessFilter((prev) => (prev === 'use_soon' ? 'all' : 'use_soon'))
            }
          >
            <span>Use Soon</span>
            <span className="rec-pill-count">{useSoonCount}</span>
          </button>
          <button
            type="button"
            className={`rec-pill ${freshnessFilter === 'low' ? 'active' : ''}`}
            onClick={() =>
              setFreshnessFilter((prev) => (prev === 'low' ? 'all' : 'low'))
            }
          >
            <span>Running Low</span>
            <span className="rec-pill-count">{lowCount}</span>
          </button>
        </div>
      </div>

      {/* Empty Welcome State */}
      {items.length === 0 ? (
        <div className="kit-empty-larder">
          <div className="kit-empty-sprites">
            <img src={SPRITE_MAP.eggs} alt="" />
            <img src={SPRITE_MAP.butter} alt="" />
            <img src={SPRITE_MAP.bread} alt="" />
            <img src={SPRITE_MAP.citrus} alt="" />
            <img src={SPRITE_MAP.tea_tin} alt="" />
          </div>
          <span className="rec-overline rec-accent">YOUR ILLUSTRATED LARDER</span>
          <h2 className="kit-empty-title">your shelves are ready to stock</h2>
          <p>
            Add what&rsquo;s currently in your fridge &amp; cupboards above, or start with a
            curated set of everyday staples you can customize right away.
          </p>
          <button type="button" className="rec-btn-primary" onClick={handleStockBasics}>
            <Sparkles size={13} /> Stock with Everyday Staples
          </button>
        </div>
      ) : (
        <>
          {/* The Two Illustrated Cabinets */}
          <div
            className={`kit-cabinets-grid ${
              cabinetFilter !== 'both' ? 'is-single' : ''
            }`}
          >
            {(cabinetFilter === 'both' || cabinetFilter === 'fridge') &&
              renderCabinet(
                'The Fridge',
                'fresh produce, dairy, sauces & cold drinks',
                'fridge',
                FRIDGE_SHELVES
              )}

            {(cabinetFilter === 'both' || cabinetFilter === 'cupboard') &&
              renderCabinet(
                'The Cupboard',
                'bread, grains, spices, oils & cozy treats',
                'cupboard',
                CUPBOARD_SHELVES
              )}
          </div>

          {/* Cook from my Fridge */}
          {fridgeMatches.length > 0 && (
            <section className="kit-cook-from-fridge">
              <div className="kit-cff-header">
                <div>
                  <span className="rec-overline rec-accent">
                    <ChefHat size={10} style={{ display: 'inline', marginRight: 5 }} />
                    COOK FROM YOUR SHELVES
                  </span>
                  <h3 className="kit-cff-title">Recipes matching what you have right now</h3>
                </div>
              </div>
              <div className="kit-cff-grid">
                {fridgeMatches.map(({ recipe, matchedCount, totalCount, matchedNames }) => (
                  <button
                    key={recipe.id}
                    type="button"
                    className="kit-cff-card"
                    onClick={() => onOpenRecipe(recipe)}
                  >
                    <div className="kit-cff-card-top">
                      <span className="kit-cff-match-badge">
                        {matchedCount}/{totalCount} on hand
                      </span>
                    </div>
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

      {/* Item Inspector / Editor Modal */}
      {editingItem && (
        <div
          className="rec-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingItem(null);
          }}
        >
          <div className="rec-modal kit-item-modal" role="dialog" aria-modal="true">
            <div className="rec-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <img
                  src={SPRITE_MAP[editingItem.sprite]}
                  alt=""
                  className="kit-modal-sprite"
                />
                <div>
                  <span className="rec-overline rec-accent">SHELF ITEM</span>
                  <h3 style={{ margin: '0.15rem 0 0', fontSize: '1.15rem', fontWeight: 800 }}>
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
                <div className="kit-freshness-pills">
                  {FRESHNESS_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`rec-pill ${editingItem.freshness === opt.key ? 'active' : ''}`}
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
                  <ShoppingBasket size={12} /> + Grocery List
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
