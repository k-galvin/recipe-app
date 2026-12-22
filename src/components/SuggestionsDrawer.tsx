import React, { useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { getStoredSettings } from '../lib/storage';
import { getSupabaseSession } from '../lib/supabase';
import { generateLocalSuggestion } from '../lib/parser';

interface SuggestionsDrawerProps {
  recipes: Recipe[];
  onClose: () => void;
}

const SUGGESTED_PROMPTS = [
  'What can I cook with rye bread, butter, and eggs?',
  'Suggest a simple seasonal salad or side to pair with pasta.',
  'Give me a bright morning idea using citrus and yogurt.',
  'What sweet afternoon bake should I try this week?',
];

export const SuggestionsDrawer: React.FC<SuggestionsDrawerProps> = ({
  recipes,
  onClose,
}) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<string | null>(null);
  const [poweredBy, setPoweredBy] = useState<'gemini' | 'local' | null>(null);

  async function handleSend(queryText?: string) {
    const q = (queryText ?? prompt).trim();
    if (!q) return;
    setLoading(true);
    setResponse(null);
    setPoweredBy(null);

    const settings = getStoredSettings();

    try {
      const session = await getSupabaseSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: q,
          recipes,
          apiKey: settings.geminiApiKey,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.suggestion) {
          setResponse(data.suggestion);
          setPoweredBy(data.poweredBy === 'gemini' ? 'gemini' : 'local');
          return;
        }
      }
      throw new Error('Serverless suggestions unavailable');
    } catch {
      // Fallback: direct Gemini API if key is set locally, else local ingredient/tag matcher
      if (settings.geminiApiKey) {
        try {
          const summaries = recipes.map((r) => ({
            title: r.title,
            tags: r.tags,
            ingredients: r.ingredients.map((i) => i.name),
          }));
          const gemRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${settings.geminiApiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        text: `You are a concise culinary editor. Saved recipes: ${JSON.stringify(
                          summaries
                        )}. Request: "${q}". Reply briefly with pairings or archive matches.`,
                      },
                    ],
                  },
                ],
                generationConfig: { temperature: 0.7, maxOutputTokens: 450 },
              }),
            }
          );
          if (gemRes.ok) {
            const gemData = await gemRes.json();
            const reply = gemData.candidates?.[0]?.content?.parts?.[0]?.text;
            if (reply) {
              setResponse(reply);
              setPoweredBy('gemini');
              return;
            }
          }
        } catch (err) {
          console.warn('Direct Gemini suggestion failed, using local matcher:', err);
        }
      }

      setResponse(generateLocalSuggestion(q, recipes));
      setPoweredBy('local');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="rec-drawer-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="rec-drawer" role="dialog" aria-modal="true" aria-label="Culinary Suggestions">
        <div className="rec-modal-header">
          <div>
            <span className="rec-overline rec-accent">CULINARY JOURNAL</span>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.15rem', fontWeight: 800 }}>
              Pantry Notes &amp; Variations
            </h2>
          </div>
          <button type="button" className="rec-icon-btn" onClick={onClose} aria-label="Close drawer">
            <X size={15} />
          </button>
        </div>

        <div className="rec-drawer-body">
          <p style={{ margin: 0, fontSize: '13px', color: '#666666', lineHeight: 1.55 }}>
            Ask about pairings, ingredient substitutions, or matches drawn from your saved archive.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span className="rec-overline">Prompt Ideas</span>
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                className="rec-prompt-btn"
                onClick={() => {
                  setPrompt(p);
                  handleSend(p);
                }}
              >
                &ldquo;{p}&rdquo;
              </button>
            ))}
          </div>

          {loading && (
            <div style={{ padding: '1rem', border: '1px solid rgba(0,0,0,0.08)', background: '#fafafa' }}>
              <span className="rec-editorial" style={{ fontSize: '1.05rem', color: '#666666' }}>
                Consulting pantry notes...
              </span>
            </div>
          )}

          {response && (
            <div className="rec-suggestion-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="rec-overline rec-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Sparkles size={10} /> Kitchen Note
                </span>
                {poweredBy && (
                  <span className="rec-overline">
                    {poweredBy === 'gemini' ? 'GEMINI' : 'LOCAL INDEX'}
                  </span>
                )}
              </div>
              <div className="rec-suggestion-text">{response}</div>
            </div>
          )}
        </div>

        <div className="rec-drawer-footer">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Sourdough, ricotta, and lemons..."
              className="rec-input"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="rec-btn-primary"
              style={{ flexShrink: 0 }}
            >
              <Send size={12} /> Ask
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
};
