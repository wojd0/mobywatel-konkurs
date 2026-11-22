export const LAYOUT_VARIANTS = ['stos', 'karuzela', 'pion', 'lista', 'siatka'] as const;

export type LayoutVariant = (typeof LAYOUT_VARIANTS)[number];

export interface LayoutOption {
  key: LayoutVariant;
  title: string;
  subtitle: string;
}

export const LAYOUT_OPTIONS: readonly LayoutOption[] = [
  { key: 'stos', title: 'Stos', subtitle: 'Jak dziś w mObywatelu i Apple Wallet' },
  { key: 'karuzela', title: 'Karuzela', subtitle: 'Duża karta przewijana w bok, akcje pod spodem' },
  { key: 'pion', title: 'Pionowa karuzela', subtitle: 'Karta na środku, przewijanie w górę i w dół' },
  { key: 'lista', title: 'Lista ze statusem', subtitle: 'Zdjęcie, dane i alerty w jednym wierszu' },
  { key: 'siatka', title: 'Siatka 2×2', subtitle: 'Wszystkie dokumenty naraz' },
];

export function isLayoutVariant(value: string | null | undefined): value is LayoutVariant {
  return !!value && (LAYOUT_VARIANTS as readonly string[]).includes(value);
}
