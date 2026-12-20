import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChefHat,
  MapPin,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { uploadRecipeImage } from '../lib/supabase';
import {
  DISH_COURSES,
  type DishCourse,
  type FieldGuideSpotSummary,
  type RestaurantDish,
} from '../types/dishLog';

interface DishLogViewProps {
  dishes: RestaurantDish[];
  fieldGuideSpots: FieldGuideSpotSummary[];
  onSaveDish: (dish: RestaurantDish) => void;
  onDeleteDish: (id: string) => void;
  onRecreateAsRecipe: (dish: RestaurantDish) => void;
}

export const DishLogView: React.FC<DishLogViewProps> = ({
  dishes,
  fieldGuideSpots,
  onSaveDish,
  onDeleteDish,
  onRecreateAsRecipe,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [mustReorderOnly, setMustReorderOnly] = useState(false);

  // Add / Edit Dish Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [spotQuery, setSpotQuery] = useState('');
  const [draftSpotId, setDraftSpotId] = useState<string | null>(null);
  const [draftCity, setDraftCity] = useState('');
  const [draftNeighborhood, setDraftNeighborhood] = useState('');
  const [draftDishName, setDraftDishName] = useState('');
  const [draftCourse, setDraftCourse] = useState<DishCourse>('main');
  const [draftMustReorder, setDraftMustReorder] = useState(true);
  const [draftRating, setDraftRating] = useState(5);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftImageUrl, setDraftImageUrl] = useState<string | null>(null);
  const [spotDropdownOpen, setSpotDropdownOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cities = useMemo(() => {
    const set = new Set<string>();
    dishes.forEach((d) => {
      if (d.city.trim()) set.add(d.city.trim());
    });
    return ['All', ...Array.from(set).sort()];
  }, [dishes]);

  const filteredDishes = useMemo(() => {
    return dishes.filter((d) => {
      if (mustReorderOnly && !d.mustReorder) return false;
      if (selectedCity !== 'All' && d.city.trim() !== selectedCity) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          d.dishName.toLowerCase().includes(q) ||
          d.spotName.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          d.neighborhood.toLowerCase().includes(q) ||
          d.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [dishes, mustReorderOnly, selectedCity, searchQuery]);

  // Group dishes by restaurant / spot
  const groupedBySpot = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        spotId?: string | null;
        spotName: string;
        city: string;
        neighborhood: string;
        items: RestaurantDish[];
      }
    >();

    filteredDishes.forEach((dish) => {
      const key = dish.spotId || dish.spotName.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          spotId: dish.spotId,
          spotName: dish.spotName,
          city: dish.city,
          neighborhood: dish.neighborhood,
          items: [],
        });
      }
      map.get(key)!.items.push(dish);
    });

    return Array.from(map.values());
  }, [filteredDishes]);

  // Matching Field Guide spots for the modal autocomplete
  const matchingSpots = useMemo(() => {
    const q = spotQuery.trim().toLowerCase();
    if (!q) return fieldGuideSpots.slice(0, 8);
    return fieldGuideSpots
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.neighborhood.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [fieldGuideSpots, spotQuery]);

  function openNewDishModal(prefillSpot?: {
    spotId?: string | null;
    spotName: string;
    city: string;
    neighborhood: string;
  }) {
    setEditingId(null);
    setSpotQuery(prefillSpot?.spotName || '');
    setDraftSpotId(prefillSpot?.spotId || null);
    setDraftCity(prefillSpot?.city || '');
    setDraftNeighborhood(prefillSpot?.neighborhood || '');
    setDraftDishName('');
    setDraftCourse('main');
    setDraftMustReorder(true);
    setDraftRating(5);
    setDraftNotes('');
    setDraftImageUrl(null);
    setUploadError(null);
    setSpotDropdownOpen(false);
    setIsModalOpen(true);
  }

  function openEditDishModal(dish: RestaurantDish) {
    setEditingId(dish.id);
    setSpotQuery(dish.spotName);
    setDraftSpotId(dish.spotId || null);
    setDraftCity(dish.city);
    setDraftNeighborhood(dish.neighborhood);
    setDraftDishName(dish.dishName);
    setDraftCourse(dish.course);
    setDraftMustReorder(dish.mustReorder);
    setDraftRating(dish.rating);
    setDraftNotes(dish.notes);
    setDraftImageUrl(dish.imageUrl || null);
    setUploadError(null);
    setSpotDropdownOpen(false);
    setIsModalOpen(true);
  }

  function handleSelectFieldGuideSpot(spot: FieldGuideSpotSummary) {
    setSpotQuery(spot.name);
    setDraftSpotId(spot.id);
    setDraftCity(spot.city);
    setDraftNeighborhood(spot.neighborhood);
    setSpotDropdownOpen(false);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    const { url, error } = await uploadRecipeImage(file, 'dishes');
    setUploading(false);
    if (error || !url) {
      setUploadError(error || 'Could not upload photo.');
      return;
    }
    setDraftImageUrl(url);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const spotName = spotQuery.trim();
    const dishName = draftDishName.trim();
    if (!spotName || !dishName) return;

    const existing = editingId ? dishes.find((d) => d.id === editingId) : null;
    const now = new Date().toISOString();

    onSaveDish({
      id: editingId || `dish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      spotId: draftSpotId,
      spotName,
      city: draftCity.trim(),
      neighborhood: draftNeighborhood.trim(),
      dishName,
      course: draftCourse,
      mustReorder: draftMustReorder,
      rating: draftRating,
      imageUrl: draftImageUrl,
      notes: draftNotes.trim(),
      recipeId: existing?.recipeId || null,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
    setIsModalOpen(false);
  }

  return (
    <div className="kit-dishes-view">
      {/* Top Search & Action Bar */}
      <div className="kit-dishes-toolbar">
        <div className="kit-dish-search-wrap">
          <Search size={13} className="rec-search-icon" />
          <input
            type="text"
            className="rec-input"
            style={{ paddingLeft: '2rem', width: '100%' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes, restaurants, bakeries, cities..."
            aria-label="Search dish log"
          />
        </div>

        <button
          type="button"
          className="rec-btn-primary"
          onClick={() => openNewDishModal()}
        >
          <Plus size={13} /> Log a Dish
        </button>
      </div>

      {/* City & Must-Reorder Filter Chips */}
      <div className="kit-filter-row">
        <div className="kit-chip-group">
          {cities.map((c) => (
            <button
              key={c}
              type="button"
              className={`kit-chip ${selectedCity === c ? 'active' : ''}`}
              onClick={() => setSelectedCity(c)}
            >
              <span>{c}</span>
              <span className="kit-chip-count">
                {c === 'All'
                  ? dishes.length
                  : dishes.filter((d) => d.city.trim() === c).length}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`kit-chip ${mustReorderOnly ? 'active' : ''}`}
          onClick={() => setMustReorderOnly((p) => !p)}
        >
          <Star size={10} fill={mustReorderOnly ? 'currentColor' : 'none'} />
          <span>Must Reorder</span>
        </button>
      </div>

      {/* Grouped Restaurant Cards */}
      {groupedBySpot.length > 0 ? (
        <div className="kit-spot-groups">
          {groupedBySpot.map((group) => (
            <section key={group.key} className="kit-spot-card">
              <div className="kit-spot-card-head">
                <div>
                  <div className="kit-spot-title-row">
                    <h2 className="kit-spot-name">{group.spotName}</h2>
                    {group.spotId && (
                      <span className="kit-fg-badge">FIELD GUIDE</span>
                    )}
                  </div>
                  {(group.city || group.neighborhood) && (
                    <div className="kit-spot-loc">
                      <MapPin size={11} />
                      <span>
                        {[group.neighborhood, group.city].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="rec-btn-secondary"
                  onClick={() =>
                    openNewDishModal({
                      spotId: group.spotId,
                      spotName: group.spotName,
                      city: group.city,
                      neighborhood: group.neighborhood,
                    })
                  }
                >
                  <Plus size={11} /> Add Dish Here
                </button>
              </div>

              <div className="kit-spot-dishes-grid">
                {group.items.map((dish) => {
                  const courseLabel =
                    DISH_COURSES.find((c) => c.key === dish.course)?.label || dish.course;

                  return (
                    <article key={dish.id} className="kit-dish-item">
                      {dish.imageUrl && (
                        <div className="kit-dish-thumb">
                          <img src={dish.imageUrl} alt={dish.dishName} />
                        </div>
                      )}

                      <div className="kit-dish-body">
                        <div className="kit-dish-top">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span className="kit-dish-course">{courseLabel}</span>
                            {dish.mustReorder && (
                              <span className="kit-reorder-stamp">MUST REORDER</span>
                            )}
                          </div>

                          <div className="kit-card-actions">
                            <button
                              type="button"
                              className="rec-btn-ghost"
                              onClick={() => openEditDishModal(dish)}
                              aria-label={`Edit ${dish.dishName}`}
                            >
                              <Pencil size={11} />
                            </button>
                            <button
                              type="button"
                              className="rec-btn-ghost"
                              onClick={() => onDeleteDish(dish.id)}
                              aria-label={`Delete ${dish.dishName}`}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>

                        <div className="kit-dish-name">{dish.dishName}</div>

                        <div className="kit-pour-stars" aria-label={`${dish.rating} out of 5`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              size={11}
                              fill={n <= dish.rating ? '#0047ab' : 'none'}
                              color={n <= dish.rating ? '#0047ab' : '#cbd5e1'}
                            />
                          ))}
                        </div>

                        {dish.notes && <p className="kit-dish-notes">{dish.notes}</p>}

                        <button
                          type="button"
                          className="kit-recreate-btn"
                          onClick={() => onRecreateAsRecipe(dish)}
                        >
                          <ChefHat size={11} /> Recreate at Home
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="kit-empty-larder">
          <Utensils size={24} strokeWidth={1.5} color="#0047ab" />
          <span className="rec-overline rec-accent">FIELD GUIDE DINING LOG</span>
          <h2 className="kit-empty-title">remember what to order next time</h2>
          <p>
            Log your favorite dishes, pastries, and drinks from your{' '}
            <strong>{fieldGuideSpots.length} Field Guide</strong> food &amp; coffee spots — and
            turn any unforgettable meal into a home recipe draft with one click.
          </p>
          <button
            type="button"
            className="rec-btn-primary"
            onClick={() => openNewDishModal()}
          >
            <Plus size={13} /> Log Your First Dish
          </button>
        </div>
      )}

      {/* ── LOG / EDIT DISH MODAL ── */}
      {isModalOpen && (
        <div
          className="kit-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <form
            className="kit-modal-card kit-slot-modal"
            role="dialog"
            aria-modal="true"
            onSubmit={handleSubmit}
          >
            <div className="kit-modal-header">
              <div>
                <span className="rec-overline rec-accent">FIELD GUIDE DISH LOG</span>
                <h3 style={{ margin: '0.15rem 0 0', fontSize: '1.1rem', fontWeight: 800 }}>
                  {editingId ? 'Edit Dish' : 'Log a Restaurant Dish'}
                </h3>
              </div>
              <button
                type="button"
                className="rec-icon-btn"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="kit-item-modal-body">
              {/* Field Guide Spot Autocomplete */}
              <div className="kit-field" style={{ position: 'relative' }}>
                <span className="rec-overline">
                  Restaurant, Bakery or Café {draftSpotId ? '· Linked to Field Guide' : ''}
                </span>
                <input
                  type="text"
                  className="rec-input"
                  value={spotQuery}
                  onFocus={() => setSpotDropdownOpen(true)}
                  onChange={(e) => {
                    setSpotQuery(e.target.value);
                    setDraftSpotId(null);
                    setSpotDropdownOpen(true);
                  }}
                  placeholder="Search your Field Guide spots or type any place..."
                  required
                />
                {spotDropdownOpen && matchingSpots.length > 0 && (
                  <div className="kit-spot-autocomplete">
                    {matchingSpots.map((spot) => (
                      <button
                        key={spot.id}
                        type="button"
                        className="kit-spot-ac-item"
                        onClick={() => handleSelectFieldGuideSpot(spot)}
                      >
                        <div>
                          <strong>{spot.name}</strong>
                          <span>
                            {[spot.neighborhood, spot.city].filter(Boolean).join(' · ')}
                          </span>
                        </div>
                        {spot.status === 'visited' && (
                          <span className="kit-fg-badge">VISITED</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="kit-field-row">
                <label className="kit-field">
                  <span className="rec-overline">City</span>
                  <input
                    type="text"
                    className="rec-input"
                    value={draftCity}
                    onChange={(e) => setDraftCity(e.target.value)}
                    placeholder="e.g. Los Angeles, London"
                  />
                </label>
                <label className="kit-field">
                  <span className="rec-overline">Neighborhood</span>
                  <input
                    type="text"
                    className="rec-input"
                    value={draftNeighborhood}
                    onChange={(e) => setDraftNeighborhood(e.target.value)}
                    placeholder="e.g. Venice, Shoreditch"
                  />
                </label>
              </div>

              <label className="kit-field">
                <span className="rec-overline">Dish / Order Name</span>
                <input
                  type="text"
                  className="rec-input"
                  value={draftDishName}
                  onChange={(e) => setDraftDishName(e.target.value)}
                  placeholder="e.g. Rose Pistachio Croissant, House Black Daal, Dry-Fried Wings"
                  required
                />
              </label>

              <div className="kit-field">
                <span className="rec-overline">Course</span>
                <div className="kit-chip-group">
                  {DISH_COURSES.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      className={`kit-chip ${draftCourse === c.key ? 'active' : ''}`}
                      onClick={() => setDraftCourse(c.key)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="kit-field-row" style={{ alignItems: 'center' }}>
                <div className="kit-field">
                  <span className="rec-overline">Rating</span>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="rec-icon-btn"
                        onClick={() => setDraftRating(n)}
                        aria-label={`Rate ${n} stars`}
                      >
                        <Star
                          size={15}
                          fill={n <= draftRating ? '#0047ab' : 'none'}
                          color={n <= draftRating ? '#0047ab' : '#94a3b8'}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="kit-field">
                  <span className="rec-overline">Order Again?</span>
                  <button
                    type="button"
                    className={`kit-chip ${draftMustReorder ? 'active' : ''}`}
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setDraftMustReorder((p) => !p)}
                  >
                    <Check size={11} /> Must Reorder
                  </button>
                </div>
              </div>

              <label className="kit-field">
                <span className="rec-overline">Tasting Notes</span>
                <input
                  type="text"
                  className="rec-input"
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="e.g. ask for it warmed up, split with the garlic naan"
                />
              </label>

              {/* Dish Photo Upload */}
              <div className="kit-field">
                <span className="rec-overline">Dish Photo (optional)</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePhotoUpload}
                />
                {draftImageUrl ? (
                  <div className="kit-upload-preview">
                    <img src={draftImageUrl} alt="Dish preview" />
                    <button
                      type="button"
                      className="rec-btn-secondary"
                      onClick={() => setDraftImageUrl(null)}
                    >
                      Remove Photo
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="kit-upload-drop"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    <Camera size={15} />
                    <span>{uploading ? 'Uploading photo...' : 'Upload dish photo'}</span>
                  </button>
                )}
                {uploadError && (
                  <span style={{ fontSize: '11px', color: '#ef4444' }}>{uploadError}</span>
                )}
              </div>
            </div>

            <div className="kit-item-modal-footer">
              <button
                type="button"
                className="rec-btn-ghost"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rec-btn-primary"
                disabled={uploading || !spotQuery.trim() || !draftDishName.trim()}
              >
                <Check size={12} /> {editingId ? 'Save Changes' : 'Save Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
