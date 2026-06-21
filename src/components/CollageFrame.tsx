import React from 'react';
import type { CollageLayout, ImageItem } from '../utils/layoutEngine';
import { CollageItem } from './CollageItem';

interface CollageFrameProps {
  layout: CollageLayout;
  images: ImageItem[];
  aspectRatio: '9:16' | '16:9' | '1:1';
  gapInner: number;
  gapOuter: number;
  swapSelectedId: string | null;
  onSelectForSwap: (imageId: string) => void;
  showPriorities: boolean;
}

export const CollageFrame: React.FC<CollageFrameProps> = ({
  layout,
  images,
  aspectRatio,
  gapInner,
  gapOuter,
  swapSelectedId,
  onSelectForSwap,
  showPriorities,
}) => {
  // Map string ratios to container aspect ratio classes
  const getRatioClass = () => {
    switch (aspectRatio) {
      case '9:16':
        return 'ratio-9-16';
      case '16:9':
        return 'ratio-16-9';
      case '1:1':
      default:
        return 'ratio-1-1';
    }
  };

  // Quick lookup helper for images
  const imageMap = new Map(images.map((img) => [img.id, img]));

  return (
    <div className={`collage-wrapper ${getRatioClass()}`}>
      <div className="collage-inner">
        {layout.slots.map((slot, index) => {
          const img = imageMap.get(slot.imageId);
          if (!img) return null; // Safety fallback
          
          return (
            <CollageItem
              key={`${slot.imageId}-${index}`}
              slot={slot}
              image={img}
              gapInner={gapInner}
              gapOuter={gapOuter}
              isSelectedForSwap={swapSelectedId === img.id}
              onSelectForSwap={onSelectForSwap}
              showPriorities={showPriorities}
            />
          );
        })}
      </div>
    </div>
  );
};
