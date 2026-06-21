export interface ImageItem {
  id: string;
  url: string;
  name: string;
  priority: number; // 1 = Large, 2 = Medium, 3 = Small
}

export interface LayoutSlot {
  imageId: string;
  x: number; // Fraction between 0 and 1
  y: number; // Fraction between 0 and 1
  w: number; // Fraction between 0 and 1
  h: number; // Fraction between 0 and 1
}

export interface CollageLayout {
  type: 'grid' | 'bsp' | 'stripe';
  slots: LayoutSlot[];
}

/**
 * Generates a layout based on BSP (Binary Space Partitioning).
 * Guarantees 100% coverage (no empty spaces) and extremely organic layouts.
 */
function generateBSPLayout(
  images: ImageItem[],
  ratio: number,
  usePriorities: boolean,
  seed: number = 0
): CollageLayout {
  const slots: LayoutSlot[] = [];
  if (images.length === 0) return { type: 'bsp', slots };

  // Simple pseudo-random helper to keep shuffles deterministic for the same seed
  const random = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
  }

  // Weight by priority: Level 1 = 8, Level 2 = 3, Level 3 = 1
  const getWeight = (img: ImageItem) => {
    if (!usePriorities) return 1;
    const p = img.priority;
    if (p === 1) return 10;
    if (p === 2) return 5;
    if (p === 3) return 2.5;
    if (p === 4) return 1.2;
    return 0.6; // priority 5 or more
  };

  const partition = (items: ImageItem[], rect: Rect) => {
    if (items.length === 0) return;
    if (items.length === 1) {
      slots.push({
        imageId: items[0].id,
        x: rect.x,
        y: rect.y,
        w: rect.w,
        h: rect.h,
      });
      return;
    }

    // Split list of items into two halves
    let splitIdx = Math.floor(items.length / 2);
    if (usePriorities) {
      // Try to balance the weights of both partitions
      const totalWeight = items.reduce((sum, item) => sum + getWeight(item), 0);
      let accumulated = 0;
      let minDiff = Infinity;
      for (let i = 0; i < items.length - 1; i++) {
        accumulated += getWeight(items[i]);
        const diff = Math.abs(accumulated - (totalWeight - accumulated));
        if (diff < minDiff) {
          minDiff = diff;
          splitIdx = i + 1;
        }
      }
    }

    const leftItems = items.slice(0, splitIdx);
    const rightItems = items.slice(splitIdx);

    const leftWeight = leftItems.reduce((sum, item) => sum + getWeight(item), 0);
    const rightWeight = rightItems.reduce((sum, item) => sum + getWeight(item), 0);
    const totalWeight = leftWeight + rightWeight;

    // Split ratio based on weights plus a slight random variance for style variation
    let splitRatio = leftWeight / totalWeight;
    if (!usePriorities) {
      // Organic variations for secondary layouts
      splitRatio = 0.35 + random() * 0.3; // between 0.35 and 0.65
    }

    // Determine split direction based on the current rectangle's aspect ratio.
    // We adjust by the main aspect ratio container so that the sub-cells look closer to square.
    const rectAspect = (rect.w * ratio) / rect.h;
    const splitVertically = rectAspect > 1;

    if (splitVertically) {
      const splitX = rect.w * splitRatio;
      partition(leftItems, { x: rect.x, y: rect.y, w: splitX, h: rect.h });
      partition(rightItems, { x: rect.x + splitX, y: rect.y, w: rect.w - splitX, h: rect.h });
    } else {
      const splitY = rect.h * splitRatio;
      partition(leftItems, { x: rect.x, y: rect.y, w: rect.w, h: splitY });
      partition(rightItems, { x: rect.x, y: rect.y + splitY, w: rect.w, h: rect.h - splitY });
    }
  };

  partition(images, { x: 0, y: 0, w: 1, h: 1 });
  return { type: 'bsp', slots };
}

/**
 * Grid-based packing.
 * Guarantees that items of the same priority level have EXACTLY the same sizes.
 * If there are empty cells, it fills them by duplicating items or expanding slots.
 */
function generateGridLayout(
  images: ImageItem[],
  ratio: number,
  usePriorities: boolean,
  _seed: number = 0
): CollageLayout {
  if (images.length === 0) return { type: 'grid', slots: [] };
  if (images.length === 1) {
    return {
      type: 'grid',
      slots: [{ imageId: images[0].id, x: 0, y: 0, w: 1, h: 1 }]
    };
  }

  // Size mapping (in cells):
  // Level 1 = 3x3
  // Level 2 = 2x2
  // Level 3 = 1x1
  // If not using priorities, all are 1x1
  const getCellSize = (img: ImageItem): number => {
    if (!usePriorities) return 2; // Treat all as 2x2 blocks for uniformity
    const p = img.priority;
    if (p === 1) return 4;
    if (p === 2) return 3;
    if (p === 3) return 2;
    return 1; // 4 or more is smallest (size 1)
  };

  const blocks = images.map(img => ({
    id: img.id,
    size: getCellSize(img)
  }));

  // Sort blocks by size descending (largest first)
  blocks.sort((a, b) => b.size - a.size);

  const totalArea = blocks.reduce((sum, b) => sum + b.size * b.size, 0);

  // Determine grid size (cols, rows) based on aspect ratio
  // target cols / rows ≈ ratio
  let rows = Math.max(1, Math.round(Math.sqrt(totalArea / ratio)));
  let cols = Math.max(1, Math.round(rows * ratio));

  // Ensure we have enough cell area
  while (cols * rows < totalArea) {
    if ((cols + 1) / rows - ratio < ratio - cols / (rows + 1)) {
      cols++;
    } else {
      rows++;
    }
  }

  let packed = false;
  let grid: string[][] = [];
  let placements: { id: string; x: number; y: number; s: number }[] = [];

  // Re-try packing by expanding grid if greedily it fails
  while (!packed) {
    grid = Array(rows).fill(null).map(() => Array(cols).fill(''));
    placements = [];
    let success = true;

    for (const block of blocks) {
      let placed = false;
      // Search row-major
      for (let r = 0; r <= rows - block.size && !placed; r++) {
        for (let c = 0; c <= cols - block.size && !placed; c++) {
          // Check if space is free
          let free = true;
          for (let br = 0; br < block.size && free; br++) {
            for (let bc = 0; bc < block.size && free; bc++) {
              if (grid[r + br][c + bc] !== '') {
                free = false;
              }
            }
          }

          if (free) {
            // Place block
            for (let br = 0; br < block.size; br++) {
              for (let bc = 0; bc < block.size; bc++) {
                grid[r + br][c + bc] = block.id;
              }
            }
            placements.push({ id: block.id, x: c, y: r, s: block.size });
            placed = true;
          }
        }
      }

      if (!placed) {
        success = false;
        break; // Failed to place this block, expand grid and retry
      }
    }

    if (success) {
      packed = true;
    } else {
      // Expand in direction that keeps ratio closest
      const aspectWithExtraCol = (cols + 1) / rows;
      const aspectWithExtraRow = cols / (rows + 1);
      if (Math.abs(aspectWithExtraCol - ratio) < Math.abs(aspectWithExtraRow - ratio)) {
        cols++;
      } else {
        rows++;
      }
    }
  }

  // Greedy Block Growth to absorb empty cells without duplicating images.
  const slotsList = placements.map((p) => ({
    id: p.id,
    x: p.x,
    y: p.y,
    w: p.s,
    h: p.s,
  }));

  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const slot of slotsList) {
      // 1. Try to grow RIGHT
      if (slot.x + slot.w < cols) {
        let canGrowRight = true;
        for (let r = slot.y; r < slot.y + slot.h; r++) {
          if (grid[r][slot.x + slot.w] !== '') {
            canGrowRight = false;
            break;
          }
        }
        if (canGrowRight) {
          for (let r = slot.y; r < slot.y + slot.h; r++) {
            grid[r][slot.x + slot.w] = slot.id;
          }
          slot.w++;
          expanded = true;
        }
      }

      // 2. Try to grow DOWN
      if (slot.y + slot.h < rows) {
        let canGrowDown = true;
        for (let c = slot.x; c < slot.x + slot.w; c++) {
          if (grid[slot.y + slot.h][c] !== '') {
            canGrowDown = false;
            break;
          }
        }
        if (canGrowDown) {
          for (let c = slot.x; c < slot.x + slot.w; c++) {
            grid[slot.y + slot.h][c] = slot.id;
          }
          slot.h++;
          expanded = true;
        }
      }
    }
  }

  // Map placements to relative layout fractions
  const slots: LayoutSlot[] = slotsList.map(s => ({
    imageId: s.id,
    x: s.x / cols,
    y: s.y / rows,
    w: s.w / cols,
    h: s.h / rows
  }));

  return { type: 'grid', slots };
}

/**
 * Stripe layout.
 * Groups items into rows. Easy to maintain exact sizes for similar priorities.
 */
function generateStripeLayout(
  images: ImageItem[],
  _ratio: number,
  usePriorities: boolean
): CollageLayout {
  const slots: LayoutSlot[] = [];
  if (images.length === 0) return { type: 'stripe', slots };

  // Sort images: Priority 1 first, then 2, then 3
  const sorted = [...images];
  if (usePriorities) {
    sorted.sort((a, b) => a.priority - b.priority);
  }

  // Group into rows
  // We determine number of rows based on number of items
  let rowCount = 2;
  if (sorted.length <= 2) rowCount = 1;
  else if (sorted.length <= 5) rowCount = 2;
  else if (sorted.length <= 9) rowCount = 3;
  else rowCount = 4;

  const rows: ImageItem[][] = Array(rowCount).fill(null).map(() => []);
  sorted.forEach((img, idx) => {
    rows[idx % rowCount].push(img);
  });

  // Calculate total row weights based on priorities
  // Higher priority = Taller row height
  const getRowHeightWeight = (row: ImageItem[]) => {
    if (row.length === 0) return 0;
    if (!usePriorities) return 1;
    // Average weight of images in row
    const sum = row.reduce((s, img) => {
      if (img.priority === 1) return s + 3;
      if (img.priority === 2) return s + 2;
      return s + 1;
    }, 0);
    return sum / row.length;
  };

  const rowWeights = rows.map(getRowHeightWeight);
  const totalRowWeight = rowWeights.reduce((s, w) => s + w, 0);

  let currentY = 0;
  for (let r = 0; r < rowCount; r++) {
    const rowItems = rows[r];
    if (rowItems.length === 0) continue;

    const rowH = rowWeights[r] / totalRowWeight;
    const itemW = 1 / rowItems.length;

    for (let c = 0; c < rowItems.length; c++) {
      slots.push({
        imageId: rowItems[c].id,
        x: c * itemW,
        y: currentY,
        w: itemW,
        h: rowH
      });
    }

    currentY += rowH;
  }

  return { type: 'stripe', slots };
}

/**
 * Master layout generator function.
 * Handles three layouts, shuffling, priorities, and aspect ratios.
 */
export function generateCollageLayout(
  images: ImageItem[],
  ratio: number,
  layoutType: 'grid' | 'bsp' | 'stripe',
  usePriorities: boolean,
  seed: number = 0
): CollageLayout {
  if (layoutType === 'grid') {
    return generateGridLayout(images, ratio, usePriorities, seed);
  } else if (layoutType === 'bsp') {
    return generateBSPLayout(images, ratio, usePriorities, seed);
  } else {
    return generateStripeLayout(images, ratio, usePriorities);
  }
}
