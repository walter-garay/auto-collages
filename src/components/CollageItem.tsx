import React from 'react';
import type { ImageItem, LayoutSlot } from '../utils/layoutEngine';

interface CollageItemProps {
  slot: LayoutSlot;
  image: ImageItem;
  gapInner: number; // in pixels
  gapOuter: number; // in pixels
  isSelectedForSwap: boolean;
  onSelectForSwap: (imageId: string) => void;
  showPriorities: boolean;
}

export const CollageItem: React.FC<CollageItemProps> = ({
  slot,
  image,
  gapInner,
  gapOuter,
  isSelectedForSwap,
  onSelectForSwap,
  showPriorities,
}) => {
  const { x, y, w, h } = slot;

  // Use tolerance threshold to determine if slot is at an outer edge (to handle float rounding)
  const isLeftEdge = x < 0.01;
  const isRightEdge = (x + w) > 0.99;
  const isTopEdge = y < 0.01;
  const isBottomEdge = (y + h) > 0.99;

  // Compute padding to expose container's white background as the gap/border
  const paddingStyle = {
    paddingLeft: `${isLeftEdge ? gapOuter : gapInner / 2}px`,
    paddingRight: `${isRightEdge ? gapOuter : gapInner / 2}px`,
    paddingTop: `${isTopEdge ? gapOuter : gapInner / 2}px`,
    paddingBottom: `${isBottomEdge ? gapOuter : gapInner / 2}px`,
  };

  const positionStyle = {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    width: `${w * 100}%`,
    height: `${h * 100}%`,
  };

  return (
    <div
      className={`collage-item-slot ${isSelectedForSwap ? 'selected' : ''}`}
      style={{
        ...positionStyle,
        ...paddingStyle,
      }}
      onClick={() => onSelectForSwap(image.id)}
    >
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: '4px' }}>
        <img
          src={image.url}
          alt={image.name}
          className="collage-item-img"
        />
        
        {/* Floating priority and details badge */}
        {showPriorities && (
          <div className="item-badge-group">
            <span className="item-badge">L{image.priority}</span>
          </div>
        )}
      </div>
    </div>
  );
};
