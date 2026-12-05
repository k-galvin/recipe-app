import React from 'react';

interface SpineProps {
  currentViewLabel: string;
}

export const Spine: React.FC<SpineProps> = ({ currentViewLabel }) => {
  return (
    <aside className="rec-spine" aria-label="Archival Recipes Spine">
      <div className="rec-spine-top">
        <div className="rec-spine-dot" />
        <span className="rec-spine-logo">ARCHIVAL</span>
        <span className="rec-spine-sub">RECIPES</span>
      </div>

      <div className="rec-spine-center">VOL. 04 // CULINARY ARCHIVE</div>

      <div className="rec-spine-bottom">
        <span className="rec-spine-view">{currentViewLabel}</span>
        <span className="rec-spine-code">ARC-REC</span>
      </div>
    </aside>
  );
};
