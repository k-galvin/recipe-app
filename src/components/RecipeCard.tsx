import React, { useState } from 'react';
import { Clock, Heart } from 'lucide-react';
import type { Recipe } from '../types/recipe';

interface RecipeCardProps {
  recipe: Recipe;
  catalogCode: string;
  onSelect: (recipe: Recipe) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  catalogCode,
  onSelect,
  onToggleFavorite,
}) => {
  const [imageError, setImageError] = useState(false);
  const totalMinutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);

  return (
    <article className="rec-card" onClick={() => onSelect(recipe)}>
      <div className="rec-card-media">
        {recipe.imageUrl && !imageError ? (
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            onError={() => setImageError(true)}
            className="rec-card-img"
            loading="lazy"
          />
        ) : (
          <div className="rec-card-placeholder">
            <span className="rec-placeholder-code">{catalogCode}</span>
            <span className="rec-placeholder-word">recipes</span>
          </div>
        )}

        <span className="rec-card-code-badge">{catalogCode}</span>

        <button
          type="button"
          className={`rec-card-fav ${recipe.favorite ? 'is-fav' : ''}`}
          onClick={(e) => onToggleFavorite(recipe.id, e)}
          title={recipe.favorite ? 'Remove from favorites' : 'Favorite recipe'}
          aria-label={recipe.favorite ? 'Remove from favorites' : 'Favorite recipe'}
        >
          <Heart
            size={13}
            fill={recipe.favorite ? 'currentColor' : 'none'}
            strokeWidth={1.75}
          />
        </button>
      </div>

      <div className="rec-card-body">
        <div>
          <div className="rec-card-meta">
            <span>{recipe.source || 'ARCHIVAL KITCHEN'}</span>
            {totalMinutes > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <Clock size={10} />
                {totalMinutes}M
              </span>
            )}
          </div>

          <h3 className="rec-card-title">{recipe.title}</h3>

          {recipe.summary && <p className="rec-card-summary">{recipe.summary}</p>}
        </div>

        <div className="rec-card-footer">
          <span>
            {recipe.servings} {recipe.servings === 1 ? 'portion' : 'portions'}
          </span>
          <div className="rec-card-tags">
            {recipe.tags.slice(0, 2).map((tag, idx) => (
              <span key={tag}>
                {tag}
                {idx < Math.min(recipe.tags.length - 1, 1) ? ' /' : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
};
