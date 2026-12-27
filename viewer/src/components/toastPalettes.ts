// Full class strings per color — Tailwind's scanner only sees literal class
// names, so these cannot be built from string interpolation. Every color
// token used here must exist in brand/brand.json (Status group: amber-300
// warning, red-400 error, red-200 error body); Toast.test.ts enforces this.
export const TOAST_PALETTES = {
  red: {
    panel: 'bg-red-400/30 border-red-400/49',
    icon: 'text-red-400',
    text: 'text-red-200',
  },
  amber: {
    panel: 'bg-amber-300/30 border-amber-300/49',
    icon: 'text-amber-300',
    text: 'text-amber-300',
  },
} as const;

export type ToastColor = keyof typeof TOAST_PALETTES;
