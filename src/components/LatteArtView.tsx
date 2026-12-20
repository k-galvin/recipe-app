import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Coffee,
  HelpCircle,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { uploadRecipeImage } from '../lib/supabase';
import {
  DAILY_DRINK_RATIOS,
  LATTE_STAGES,
  LATTE_TROUBLESHOOTING,
  type LattePattern,
  type LattePour,
} from '../types/palateAndLatte';

interface LatteArtViewProps {
  pours: LattePour[];
  onSavePour: (pour: LattePour) => void;
  onDeletePour: (id: string) => void;
}

const MILK_OPTIONS = ['Whole Milk', 'Oat Milk', '2% Milk', 'Almond Milk'];

export const LatteArtView: React.FC<LatteArtViewProps> = ({
  pours,
  onSavePour,
  onDeletePour,
}) => {
  const [selectedStage, setSelectedStage] = useState<LattePattern>('heart');
  const [activeTroubleId, setActiveTroubleId] = useState<string>(LATTE_TROUBLESHOOTING[0].id);
  const [journalFilter, setJournalFilter] = useState<'all' | LattePattern>('all');

  // Log / Edit Pour Modal
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [editingPour, setEditingPour] = useState<LattePour | null>(null);
  const [draftPattern, setDraftPattern] = useState<LattePattern>('heart');
  const [draftMilk, setDraftMilk] = useState('Whole Milk');
  const [draftRating, setDraftRating] = useState(3);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftImageUrl, setDraftImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stageGuide = useMemo(
    () => LATTE_STAGES.find((s) => s.key === selectedStage) || LATTE_STAGES[0],
    [selectedStage]
  );

  const activeTrouble = useMemo(
    () => LATTE_TROUBLESHOOTING.find((t) => t.id === activeTroubleId) || LATTE_TROUBLESHOOTING[0],
    [activeTroubleId]
  );

  const pourCountsByPattern = useMemo(() => {
    const map = new Map<LattePattern, number>();
    pours.forEach((p) => map.set(p.pattern, (map.get(p.pattern) || 0) + 1));
    return map;
  }, [pours]);

  const filteredPours = useMemo(() => {
    if (journalFilter === 'all') return pours;
    return pours.filter((p) => p.pattern === journalFilter);
  }, [pours, journalFilter]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    const { url, error } = await uploadRecipeImage(file, 'latte');
    setUploading(false);
    if (error || !url) {
      setUploadError(error || 'Could not upload photo.');
      return;
    }
    setDraftImageUrl(url);
  }

  function openLogModal(pattern?: LattePattern) {
    setEditingPour(null);
    setDraftPattern(pattern || selectedStage);
    setDraftMilk('Whole Milk');
    setDraftRating(3);
    setDraftNotes('');
    setDraftImageUrl(null);
    setUploadError(null);
    setIsLogOpen(true);
  }

  function openEditModal(pour: LattePour) {
    setEditingPour(pour);
    setDraftPattern(pour.pattern);
    setDraftMilk(pour.milkType || 'Whole Milk');
    setDraftRating(pour.rating || 3);
    setDraftNotes(pour.notes || '');
    setDraftImageUrl(pour.imageUrl || null);
    setUploadError(null);
    setIsLogOpen(true);
  }

  function handleSavePour(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();
    onSavePour({
      id: editingPour?.id || `pour-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pattern: draftPattern,
      milkType: draftMilk,
      rating: draftRating,
      imageUrl: draftImageUrl,
      notes: draftNotes.trim(),
      createdAt: editingPour?.createdAt || now,
      updatedAt: now,
    });
    setEditingPour(null);
    setIsLogOpen(false);
  }

  return (
    <div className="kit-latte-view">
      {/* ── SECTION 1: 6-STAGE WATERCOLOR SKILL LADDER ── */}
      <section className="kit-latte-section">
        <div className="kit-section-head">
          <div>
            <span className="rec-overline rec-accent">SKILL PROGRESSION</span>
            <h2 className="kit-section-title">Latte Art Ladder</h2>
          </div>
          <button
            type="button"
            className="rec-btn-primary"
            onClick={() => openLogModal(selectedStage)}
          >
            <Plus size={13} /> Log a Pour
          </button>
        </div>

        <div className="kit-latte-ladder">
          {LATTE_STAGES.map((stage) => {
            const count = pourCountsByPattern.get(stage.key) || 0;
            const isSelected = selectedStage === stage.key;
            return (
              <button
                key={stage.key}
                type="button"
                className={`kit-latte-step-card ${isSelected ? 'active' : ''}`}
                onClick={() => setSelectedStage(stage.key)}
              >
                <span className="kit-latte-step-num">{stage.step}</span>
                <img
                  src={stage.imageUrl}
                  alt={stage.name}
                  className="kit-latte-cup-img"
                  draggable={false}
                />
                <span className="kit-latte-step-name">{stage.name}</span>
                {count > 0 && (
                  <span className="kit-latte-step-count">
                    {count} {count === 1 ? 'pour' : 'pours'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Stage Pour Guide */}
        <div className="kit-pour-guide">
          <div className="kit-pour-guide-visual">
            <img src={stageGuide.imageUrl} alt={stageGuide.name} />
            <span className="rec-overline rec-accent">STAGE {stageGuide.step}</span>
            <h3>{stageGuide.name}</h3>
            <p>{stageGuide.goal}</p>
          </div>

          <div className="kit-pour-guide-details">
            <div className="kit-pour-specs">
              <div className="kit-pour-spec">
                <span className="rec-overline">CUP TILT</span>
                <span>{stageGuide.cupTilt}</span>
              </div>
              <div className="kit-pour-spec">
                <span className="rec-overline">PITCHER HEIGHT</span>
                <span>{stageGuide.pitcherHeight}</span>
              </div>
              <div className="kit-pour-spec">
                <span className="rec-overline">FLOW RATE</span>
                <span>{stageGuide.flowRate}</span>
              </div>
            </div>

            <ol className="kit-pour-cues">
              {stageGuide.cues.map((cue, idx) => (
                <li key={idx}>
                  <span className="kit-cue-num">{idx + 1}</span>
                  <span>{cue}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── SECTION 2: QUICK TROUBLESHOOTER ── */}
      <section className="kit-latte-section kit-trouble-box">
        <div className="kit-section-head" style={{ marginBottom: '0.65rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <HelpCircle size={14} className="rec-accent" />
            <span className="rec-overline rec-accent">QUICK TROUBLESHOOTER — WHY DID MY POUR DO THAT?</span>
          </div>
        </div>

        <div className="kit-chip-group">
          {LATTE_TROUBLESHOOTING.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`kit-chip ${activeTroubleId === t.id ? 'active' : ''}`}
              onClick={() => setActiveTroubleId(t.id)}
            >
              {t.symptom}
            </button>
          ))}
        </div>

        <div className="kit-trouble-answer">
          <div>
            <span className="rec-overline">LIKELY CAUSE</span>
            <p>{activeTrouble.cause}</p>
          </div>
          <div>
            <span className="rec-overline rec-accent">NEXT POUR FIX</span>
            <p>{activeTrouble.fix}</p>
          </div>
        </div>
      </section>

      {/* ── SECTION 3: POUR JOURNAL (PHOTO TIMELINE) ── */}
      <section className="kit-latte-section">
        <div className="kit-section-head">
          <div>
            <span className="rec-overline rec-accent">PROGRESS CONTACT SHEET</span>
            <h2 className="kit-section-title">Pour Journal</h2>
          </div>

          <div className="kit-chip-group">
            <button
              type="button"
              className={`kit-chip ${journalFilter === 'all' ? 'active' : ''}`}
              onClick={() => setJournalFilter('all')}
            >
              All ({pours.length})
            </button>
            {LATTE_STAGES.filter((s) => (pourCountsByPattern.get(s.key) || 0) > 0).map(
              (s) => (
                <button
                  key={s.key}
                  type="button"
                  className={`kit-chip ${journalFilter === s.key ? 'active' : ''}`}
                  onClick={() => setJournalFilter(s.key)}
                >
                  {s.name} ({pourCountsByPattern.get(s.key)})
                </button>
              )
            )}
          </div>
        </div>

        {filteredPours.length > 0 ? (
          <div className="kit-pour-grid">
            {filteredPours.map((pour) => {
              const stageMeta = LATTE_STAGES.find((s) => s.key === pour.pattern);
              const dateStr = new Date(pour.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              });

              return (
                <article key={pour.id} className="kit-pour-card">
                  <div className="kit-pour-photo-wrap">
                    {pour.imageUrl ? (
                      <img src={pour.imageUrl} alt={stageMeta?.name || pour.pattern} />
                    ) : (
                      <div className="kit-pour-placeholder">
                        <img
                          src={stageMeta?.imageUrl || LATTE_STAGES[2].imageUrl}
                          alt=""
                        />
                      </div>
                    )}
                    <div className="kit-pour-card-actions">
                      <button
                        type="button"
                        className="kit-pour-action-btn"
                        onClick={() => openEditModal(pour)}
                        aria-label="Edit pour"
                        title="Edit pour"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        className="kit-pour-action-btn is-del"
                        onClick={() => onDeletePour(pour.id)}
                        aria-label="Delete pour"
                        title="Delete pour"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="kit-pour-card-body">
                    <div className="kit-pour-card-meta">
                      <span className="rec-overline rec-accent">
                        {stageMeta?.name || pour.pattern}
                      </span>
                      <span className="kit-pour-date">{dateStr}</span>
                    </div>

                    <div className="kit-pour-rating-row">
                      <span className="kit-pour-milk">{pour.milkType}</span>
                      <span className="kit-pour-stars" aria-label={`${pour.rating} out of 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={11}
                            fill={n <= pour.rating ? '#0047ab' : 'none'}
                            color={n <= pour.rating ? '#0047ab' : '#cbd5e1'}
                          />
                        ))}
                      </span>
                    </div>

                    {pour.notes && <p className="kit-pour-notes">{pour.notes}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="kit-soft-empty">
            Snap a quick photo of your morning cup to start tracking your progress from microfoam to rosettas!
          </div>
        )}
      </section>

      {/* ── SECTION 4: SIMPLE DAILY RATIOS (NO SYRUPS / NO COCKTAILS) ── */}
      <section className="kit-latte-section">
        <div className="kit-section-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Coffee size={13} className="rec-accent" />
            <span className="rec-overline rec-accent">SIMPLE DAILY RATIOS</span>
          </div>
        </div>
        <div className="kit-ratios-grid">
          {DAILY_DRINK_RATIOS.map((d) => (
            <div key={d.name} className="kit-ratio-card">
              <div className="kit-ratio-name">{d.name}</div>
              <div className="kit-ratio-spec">{d.ratio}</div>
              <p className="kit-ratio-note">{d.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── LOG A POUR MODAL ── */}
      {isLogOpen && (
        <div
          className="kit-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsLogOpen(false);
          }}
        >
          <form
            className="kit-modal-card kit-slot-modal"
            role="dialog"
            aria-modal="true"
            onSubmit={handleSavePour}
          >
            <div className="kit-modal-header">
              <div>
                <span className="rec-overline rec-accent">POUR JOURNAL</span>
                <h3 style={{ margin: '0.15rem 0 0', fontSize: '1.1rem', fontWeight: 800 }}>
                  {editingPour ? 'Edit Pour' : 'Log a Pour'}
                </h3>
              </div>
              <button
                type="button"
                className="rec-icon-btn"
                onClick={() => setIsLogOpen(false)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <div className="kit-item-modal-body">
              {/* Photo Upload */}
              <div className="kit-field">
                <span className="rec-overline">Cup Photo (optional)</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePhotoUpload}
                />
                {draftImageUrl ? (
                  <div className="kit-upload-preview">
                    <img src={draftImageUrl} alt="Latte pour preview" />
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
                    <Camera size={16} />
                    <span>{uploading ? 'Uploading photo...' : 'Upload photo of your cup'}</span>
                  </button>
                )}
                {uploadError && (
                  <span style={{ fontSize: '11px', color: '#ef4444' }}>{uploadError}</span>
                )}
              </div>

              {/* Pattern */}
              <div className="kit-field">
                <span className="rec-overline">Pattern Attempted</span>
                <div className="kit-chip-group">
                  {LATTE_STAGES.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      className={`kit-chip ${draftPattern === s.key ? 'active' : ''}`}
                      onClick={() => setDraftPattern(s.key)}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Milk Type */}
              <div className="kit-field">
                <span className="rec-overline">Milk</span>
                <div className="kit-chip-group">
                  {MILK_OPTIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`kit-chip ${draftMilk === m ? 'active' : ''}`}
                      onClick={() => setDraftMilk(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rating */}
              <div className="kit-field">
                <span className="rec-overline">How did it turn out?</span>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="rec-icon-btn"
                      onClick={() => setDraftRating(n)}
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        size={16}
                        fill={n <= draftRating ? '#0047ab' : 'none'}
                        color={n <= draftRating ? '#0047ab' : '#94a3b8'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <label className="kit-field">
                <span className="rec-overline">Barista Notes</span>
                <input
                  type="text"
                  className="rec-input"
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="e.g. microfoam was super glossy, lifted a hair too early on the cut"
                />
              </label>
            </div>

            <div className="kit-item-modal-footer">
              <button
                type="button"
                className="rec-btn-ghost"
                onClick={() => setIsLogOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="rec-btn-primary" disabled={uploading}>
                <Check size={12} /> Save Pour
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
