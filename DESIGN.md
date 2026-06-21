# Design

## Tokens

### Color Palette (OKLCH)
We use modern OKLCH color definitions to ensure uniform chroma, excellent contrast, and sleek appearance.

```css
:root {
  /* Brand Colors */
  --color-primary: oklch(58% 0.16 195);     /* Rich Teal (#0D9488) */
  --color-secondary: oklch(68% 0.16 195);   /* Vibrant Teal (#14B8A6) */
  --color-accent: oklch(64% 0.21 45);       /* Action Orange (#F97316) */
  
  /* Neutrals */
  --color-bg: oklch(98.5% 0.008 195);        /* Tinted Off-White / Minty Background */
  --color-surface: oklch(100% 0 0);          /* Pure White for cards and containers */
  --color-ink: oklch(22% 0.04 195);          /* High Contrast Dark Teal for Text */
  --color-ink-muted: oklch(45% 0.03 195);    /* Muted Text */
  --color-border: oklch(92% 0.01 195);       /* Light gray-teal for lines */
  --color-border-hover: oklch(80% 0.02 195); /* Hover border indicator */
  
  /* Collage Spec */
  --collage-bg-default: oklch(100% 0 0);     /* Collage Background / Gap Color (White as requested) */
}
```

### Typography
- **Heading Font:** Poppins
- **Body Font:** Open Sans
- **Font Imports:**
  ```css
  @import url('https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap');
  ```

### Spacing Scale
- `--space-xs`: `0.25rem` (4px)
- `--space-sm`: `0.5rem` (8px)
- `--space-md`: `1rem` (16px)
- `--space-lg`: `1.5rem` (24px)
- `--space-xl`: `2rem` (32px)

### Shadows
- `--shadow-sm`: `0 1px 2px oklch(0% 0 0 / 0.05)`
- `--shadow-md`: `0 4px 6px oklch(22% 0.04 195 / 0.08)`
- `--shadow-lg`: `0 10px 15px oklch(22% 0.04 195 / 0.12)`

---

## Component Styles

### Buttons
- **Primary:** Filled Accent Orange, text white, semi-bold.
- **Secondary:** Transparent with Rich Teal border and text.
- **Interaction:** Smooth 200ms background-color and transform transition on hover.

### Cards & Image Slots
- Rounded corners (`12px` / `0.75rem`).
- Subtle borders for interactive elements.
- Priority numbers are represented as badge indicators on top-left of loaded images (Level 1 = Large, Level 2 = Medium, Level 3 = Small).

---

## Motion & Transitions
- Transition duration: `200ms`.
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)` (ease-out-expo).
- Respect `prefers-reduced-motion: reduce` by setting transition to none or crossfade.
