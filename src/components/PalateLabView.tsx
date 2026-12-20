import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Flame,
  Heart,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Sprout,
  Trash2,
} from 'lucide-react';
import {
  CURATED_OBSESSION_IDEAS,
  LEARNING_STAGES,
  inferGatewayIdea,
  type LearningStage,
  type ObsessionSuggestion,
  type PalateItem,
  type PalateKind,
  type TastingNote,
} from '../types/palateAndLatte';

interface PalateLabViewProps {
  items: PalateItem[];
  onSaveItem: (item: PalateItem) => void;
  onDeleteItem: (id: string) => void;
}

export const PalateLabView: React.FC<PalateLabViewProps> = ({
  items,
  onSaveItem,
  onDeleteItem,
}) => {
  // Quick-add form
  const [newKind, setNewKind] = useState<PalateKind>('obsession');
  const [newName, setNewName] = useState('');
  const [newNote, setNewNote] = useState('');

  // Obsessions UI
  const [showPastEras, setShowPastEras] = useState(false);
  const [suggestionSeed, setSuggestionSeed] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Learning-to-love tasting log & gateway edit inline state
  const [loggingItemId, setLoggingItemId] = useState<string | null>(null);
  const [tryNote, setTryNote] = useState('');
  const [tryVibe, setTryVibe] = useState<TastingNote['vibe']>('okay');
  const [editingGatewayId, setEditingGatewayId] = useState<string | null>(null);
  const [gatewayDraft, setGatewayDraft] = useState('');

  const activeObsessions = useMemo(
    () => items.filter((i) => i.kind === 'obsession' && i.status !== 'past'),
    [items]
  );
  const pastObsessions = useMemo(
    () => items.filter((i) => i.kind === 'obsession' && i.status === 'past'),
    [items]
  );
  const favorites = useMemo(
    () => items.filter((i) => i.kind === 'favorite'),
    [items]
  );
  const learningItems = useMemo(
    () => items.filter((i) => i.kind === 'learning'),
    [items]
  );

  // Personalized obsession suggestions (excluding anything already logged)
  const nextObsessions: ObsessionSuggestion[] = useMemo(() => {
    const existing = new Set(items.map((i) => i.name.toLowerCase().trim()));
    const pool = CURATED_OBSESSION_IDEAS.filter(
      (idea) => !existing.has(idea.name.toLowerCase())
    );
    if (pool.length <= 3) return pool;
    const start = (suggestionSeed * 3) % pool.length;
    return [
      pool[start % pool.length],
      pool[(start + 1) % pool.length],
      pool[(start + 2) % pool.length],
    ];
  }, [items, suggestionSeed]);

  function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const defaultStatus =
      newKind === 'obsession'
        ? 'active'
        : newKind === 'learning'
        ? 'avoiding'
        : 'staple';

    onSaveItem({
      id: `palate-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      kind: newKind,
      status: defaultStatus,
      gatewayIdeas: newKind === 'learning' ? inferGatewayIdea(trimmed) : '',
      notes: newNote.trim(),
      tastingLog: [],
      createdAt: now,
      updatedAt: now,
    });
    setNewName('');
    setNewNote('');
  }

  function handleAdoptSuggestion(sug: ObsessionSuggestion) {
    const now = new Date().toISOString();
    onSaveItem({
      id: `palate-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: sug.name,
      kind: 'obsession',
      status: 'active',
      gatewayIdeas: '',
      notes: `Try with: ${sug.tryWith}`,
      tastingLog: [],
      createdAt: now,
      updatedAt: now,
    });
  }

  function handleStageChange(item: PalateItem, stage: LearningStage) {
    onSaveItem({
      ...item,
      status: stage,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleAddTastingTry(item: PalateItem, e: React.FormEvent) {
    e.preventDefault();
    const note = tryNote.trim();
    if (!note) return;
    const entry: TastingNote = {
      id: `try-${Date.now()}`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      note,
      vibe: tryVibe,
    };

    // Gently advance status if they were still on avoiding/curious
    let nextStatus = item.status as LearningStage;
    if (nextStatus === 'avoiding' || nextStatus === 'curious') {
      nextStatus = tryVibe === 'liked' ? 'growing' : 'tried';
    } else if (nextStatus === 'tried' && tryVibe === 'liked') {
      nextStatus = 'growing';
    }

    onSaveItem({
      ...item,
      status: nextStatus,
      tastingLog: [entry, ...item.tastingLog],
      updatedAt: new Date().toISOString(),
    });
    setTryNote('');
    setTryVibe('okay');
    setLoggingItemId(null);
  }

  return (
    <div className="kit-palate-view">
      {/* Quick-Add Bar */}
      <form className="kit-quick-add" onSubmit={handleQuickAdd}>
        <div className="kit-quick-add-row">
          <div className="kit-chip-group">
            <button
              type="button"
              className={`kit-chip ${newKind === 'obsession' ? 'active' : ''}`}
              onClick={() => setNewKind('obsession')}
            >
              <Flame size={11} /> Obsession
            </button>
            <button
              type="button"
              className={`kit-chip ${newKind === 'favorite' ? 'active' : ''}`}
              onClick={() => setNewKind('favorite')}
            >
              <Heart size={11} /> Favorite
            </button>
            <button
              type="button"
              className={`kit-chip ${newKind === 'learning' ? 'active' : ''}`}
              onClick={() => setNewKind('learning')}
            >
              <Sprout size={11} /> Learning to Love
            </button>
          </div>

          <input
            type="text"
            className="rec-input kit-quick-name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={
              newKind === 'obsession'
                ? 'Current food obsession... e.g. cardamom buns, chili crisp'
                : newKind === 'favorite'
                ? 'Favorite ingredient... e.g. comté, flaky salt, vanilla skyr'
                : 'Ingredient to warm up to... e.g. olives, mushrooms, cilantro'
            }
            aria-label="Ingredient or obsession name"
          />

          <input
            type="text"
            className="rec-input kit-quick-qty"
            style={{ flex: '0 1 190px' }}
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Quick note (optional)"
            aria-label="Quick note"
          />

          <button type="submit" className="rec-btn-primary" disabled={!newName.trim()}>
            <Plus size={13} /> Add
          </button>
        </div>
      </form>

      {/* ── SECTION 1: CURRENT FOOD OBSESSIONS ── */}
      <section className="kit-palate-section">
        <div className="kit-section-head">
          <div>
            <span className="rec-overline rec-accent">CURRENT HYPERFIXATIONS</span>
            <h2 className="kit-section-title">Food Obsessions</h2>
          </div>

          <div className="kit-chip-group">
            {pastObsessions.length > 0 && (
              <button
                type="button"
                className={`kit-chip ${showPastEras ? 'active' : ''}`}
                onClick={() => setShowPastEras((p) => !p)}
              >
                <Archive size={11} /> Past Eras ({pastObsessions.length})
              </button>
            )}
            <button
              type="button"
              className="rec-btn-outline-accent"
              onClick={() => {
                setShowSuggestions(true);
                setSuggestionSeed((s) => s + 1);
              }}
            >
              <Sparkles size={12} /> Suggest Next Obsession
            </button>
          </div>
        </div>

        {/* Next Obsession Recommender Strip */}
        {showSuggestions && nextObsessions.length > 0 && (
          <div className="kit-obs-recs">
            <div className="kit-obs-recs-head">
              <span className="rec-overline rec-accent">NEXT OBSESSION IDEAS</span>
              <button
                type="button"
                className="rec-btn-ghost"
                onClick={() => setSuggestionSeed((s) => s + 1)}
              >
                <RefreshCw size={11} /> Shuffle
              </button>
            </div>
            <div className="kit-obs-recs-grid">
              {nextObsessions.map((sug) => (
                <div key={sug.name} className="kit-obs-rec-card">
                  <div className="kit-obs-rec-name">{sug.name}</div>
                  <p className="kit-obs-rec-why">{sug.why}</p>
                  <span className="kit-obs-rec-try">Try with: {sug.tryWith}</span>
                  <button
                    type="button"
                    className="rec-btn-secondary"
                    style={{ alignSelf: 'flex-start', marginTop: '0.45rem' }}
                    onClick={() => handleAdoptSuggestion(sug)}
                  >
                    <Plus size={11} /> Add to Obsessions
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeObsessions.length > 0 ? (
          <div className="kit-obs-grid">
            {activeObsessions.map((item) => (
              <div key={item.id} className="kit-obs-card">
                <div className="kit-obs-card-top">
                  <span className="kit-era-stamp">CURRENT ERA</span>
                  <div className="kit-card-actions">
                    <button
                      type="button"
                      className="rec-btn-ghost"
                      title="Move to Past Eras"
                      onClick={() =>
                        onSaveItem({
                          ...item,
                          status: 'past',
                          updatedAt: new Date().toISOString(),
                        })
                      }
                    >
                      <Archive size={12} />
                    </button>
                    <button
                      type="button"
                      className="rec-btn-ghost"
                      title="Delete"
                      onClick={() => onDeleteItem(item.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div className="kit-obs-title">{item.name}</div>
                {item.notes && <p className="kit-obs-note">{item.notes}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="kit-soft-empty">
            No active obsessions logged yet — add what you’re currently craving above, or tap <strong>Suggest Next Obsession</strong>.
          </div>
        )}

        {showPastEras && pastObsessions.length > 0 && (
          <div className="kit-past-eras">
            <span className="rec-overline">PAST OBSESSION ERAS</span>
            <div className="kit-fav-cloud">
              {pastObsessions.map((item) => (
                <div key={item.id} className="kit-fav-pill is-past">
                  <span>{item.name}</span>
                  <button
                    type="button"
                    className="kit-mini-btn"
                    title="Bring back to Current Era"
                    onClick={() =>
                      onSaveItem({
                        ...item,
                        status: 'active',
                        updatedAt: new Date().toISOString(),
                      })
                    }
                  >
                    revive
                  </button>
                  <button
                    type="button"
                    className="kit-mini-btn"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ── SECTION 2: FAVORITE INGREDIENTS ── */}
      <section className="kit-palate-section">
        <div className="kit-section-head">
          <div>
            <span className="rec-overline rec-accent">ALWAYS YES</span>
            <h2 className="kit-section-title">Favorite Ingredients</h2>
          </div>
          <span className="kit-appliance-count">{favorites.length}</span>
        </div>

        {favorites.length > 0 ? (
          <div className="kit-fav-cloud">
            {favorites.map((item) => (
              <div key={item.id} className="kit-fav-pill">
                <Heart size={11} className="kit-fav-heart" fill="currentColor" />
                <span className="kit-fav-name">{item.name}</span>
                {item.notes && <span className="kit-fav-note">· {item.notes}</span>}
                <button
                  type="button"
                  className="kit-mini-btn"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Remove ${item.name}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="kit-soft-empty">
            Log your ride-or-die ingredients (e.g. Comté, cardamom, cultured butter, flaky salt).
          </div>
        )}
      </section>

      {/* ── SECTION 3: LEARNING TO LOVE (ANTI-PICKY LAB) ── */}
      <section className="kit-palate-section">
        <div className="kit-section-head">
          <div>
            <span className="rec-overline rec-accent">PALATE EXPANSION QUESTS</span>
            <h2 className="kit-section-title">Learning to Love</h2>
          </div>
          <span className="kit-appliance-count">
            {learningItems.filter((i) => i.status === 'converted').length}/{learningItems.length} converted
          </span>
        </div>

        {learningItems.length > 0 ? (
          <div className="kit-learning-grid">
            {learningItems.map((item) => {
              const currentIdx = Math.max(
                0,
                LEARNING_STAGES.findIndex((s) => s.key === item.status)
              );
              const isConverted = item.status === 'converted';

              return (
                <div
                  key={item.id}
                  className={`kit-learning-card ${isConverted ? 'is-converted' : ''}`}
                >
                  <div className="kit-learning-top">
                    <div>
                      <div className="kit-learning-name">
                        {item.name}
                        {isConverted && (
                          <span className="kit-converted-badge">
                            <Check size={10} /> CONVERTED!
                          </span>
                        )}
                      </div>
                      {item.notes && <p className="kit-learning-note">{item.notes}</p>}
                    </div>
                    <button
                      type="button"
                      className="rec-btn-ghost"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {/* Interactive 5-Step Progress Meter */}
                  <div className="kit-stage-meter" role="group" aria-label="Progress">
                    {LEARNING_STAGES.map((stage, idx) => (
                      <button
                        key={stage.key}
                        type="button"
                        className={`kit-stage-step ${
                          idx <= currentIdx ? 'is-reached' : ''
                        } ${idx === currentIdx ? 'is-current' : ''}`}
                        onClick={() => handleStageChange(item, stage.key)}
                      >
                        {stage.label}
                      </button>
                    ))}
                  </div>

                  {/* Gateway Prep Idea (Editable) */}
                  <div className="kit-gateway-box">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span className="rec-overline">GATEWAY WAY TO TRY IT</span>
                      {editingGatewayId !== item.id && (
                        <button
                          type="button"
                          className="kit-mini-btn"
                          onClick={() => {
                            setEditingGatewayId(item.id);
                            setGatewayDraft(item.gatewayIdeas || '');
                          }}
                          title="Edit gateway idea"
                        >
                          <Pencil size={10} />
                        </button>
                      )}
                    </div>
                    {editingGatewayId === item.id ? (
                      <form
                        style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.35rem' }}
                        onSubmit={(e) => {
                          e.preventDefault();
                          onSaveItem({
                            ...item,
                            gatewayIdeas: gatewayDraft.trim(),
                            updatedAt: new Date().toISOString(),
                          });
                          setEditingGatewayId(null);
                        }}
                      >
                        <input
                          type="text"
                          className="rec-input"
                          value={gatewayDraft}
                          onChange={(e) => setGatewayDraft(e.target.value)}
                          placeholder="Write your own gateway prep idea..."
                          autoFocus
                        />
                        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="rec-btn-ghost"
                            onClick={() => setEditingGatewayId(null)}
                          >
                            Cancel
                          </button>
                          <button type="submit" className="rec-btn-primary">
                            Save
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p>{item.gatewayIdeas || 'Click the pencil to jot down a gateway way to try it.'}</p>
                    )}
                  </div>

                  {/* Tasting Log & + Log a Try */}
                  <div className="kit-tasting-area">
                    {item.tastingLog.length > 0 && (
                      <ul className="kit-tasting-list">
                        {item.tastingLog.slice(0, 3).map((t) => (
                          <li key={t.id}>
                            <span className="kit-tasting-date">{t.date}</span>
                            <span className={`kit-vibe-dot vibe-${t.vibe}`}>
                              {t.vibe === 'liked' ? 'liked it' : t.vibe === 'okay' ? 'okay' : 'not yet'}
                            </span>
                            <span className="kit-tasting-text">{t.note}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {loggingItemId === item.id ? (
                      <form
                        className="kit-try-form"
                        onSubmit={(e) => handleAddTastingTry(item, e)}
                      >
                        <input
                          type="text"
                          className="rec-input"
                          value={tryNote}
                          onChange={(e) => setTryNote(e.target.value)}
                          placeholder="How did you try it & how was it?"
                          autoFocus
                        />
                        <div className="kit-try-form-row">
                          <div className="kit-chip-group">
                            {(
                              [
                                ['nope', 'Not yet'],
                                ['okay', 'Actually okay'],
                                ['liked', 'Liked it!'],
                              ] as const
                            ).map(([v, label]) => (
                              <button
                                key={v}
                                type="button"
                                className={`kit-chip ${tryVibe === v ? 'active' : ''}`}
                                onClick={() => setTryVibe(v)}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="rec-btn-ghost"
                              onClick={() => setLoggingItemId(null)}
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="rec-btn-primary"
                              disabled={!tryNote.trim()}
                            >
                              Save Try
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className="rec-btn-secondary"
                        style={{ alignSelf: 'flex-start' }}
                        onClick={() => {
                          setLoggingItemId(item.id);
                          setTryNote('');
                          setTryVibe('okay');
                        }}
                      >
                        <Plus size={11} /> Log a Try
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="kit-soft-empty">
            Add any least-favorite ingredient you want to stop being picky about (like olives, mushrooms, or cilantro) — we’ll suggest a gateway way to try it and track your progress.
          </div>
        )}
      </section>
    </div>
  );
};
