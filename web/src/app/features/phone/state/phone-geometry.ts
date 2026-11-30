import { LayoutVariant } from '../data/layouts';

export interface PhoneMeasure {
  height: number;
  width: number;
  framed: boolean;
  safeTop: number;
  composer: number;
  reminders: number;
}

export interface CardPlacement {
  zIndex: number;
  top: number;
  transform: string;
  transformOrigin: string | null;
}

export interface CarouselGeometry {
  kind: 'karuzela';
  compact: boolean;
  cardWidth: number;
  cardHeight: number;
  padding: number;
}

export interface VerticalGeometry {
  kind: 'pion';
  compact: boolean;
  viewport: number;
  cardWidth: number;
  cardHeight: number;
  padding: number;
}

export interface ListGeometry {
  kind: 'lista';
  rowHeight: number;
  avatar: number;
  paddingLeft: number;
  tight: boolean;
  extraTight: boolean;
}

export interface GridGeometry {
  kind: 'siatka';
  itemWidth: number;
  miniWidth: number;
  miniHeight: number;
  tight: boolean;
}

export type VariantGeometry = CarouselGeometry | VerticalGeometry | ListGeometry | GridGeometry;

export interface AltGeometry {
  top: number;
  height: number;
  variant: VariantGeometry | null;
}

export interface PhoneGeometry {
  top: number;
  titleTop: number;
  historyTop: number;
  voiceTop: number;
  overlayTopPadding: number;
  menuTop: number;
  stackWidth: number;
  stackWrapTop: number;
  stackWrapHeight: number;
  stackWrapOverflow: 'hidden' | 'visible';
  cards: CardPlacement[];
  chatTop: number;
  chatHeight: number;
  remindersTop: number;
  alt: AltGeometry;
}

export function computeGeometry(measure: PhoneMeasure, chatting: boolean, variant: LayoutVariant, count: number): PhoneGeometry {
  const { height: H, width: W } = measure;
  const T = measure.framed ? 50 : Math.max(measure.safeTop || 0, 6);
  const comp = measure.composer;
  let cardW = W - 32;
  let cardH = cardW / 1.5;
  const remTop = H - comp - measure.reminders - 6;
  const restTop = T + 62;
  const stackTop = chatting ? T + 54 : restTop;
  const avail = remTop - 14 - stackTop;
  const restAvail = remTop - 14 - restTop;
  const k = 1 + (count - 1) * 0.25;
  if (!chatting && cardH * k > avail) {
    cardH = Math.max(120, avail / k);
    cardW = cardH * 1.5;
  }
  const off = Math.max(cardH * 0.25, Math.min(76, (avail - cardH) / (count - 1)));
  const cards: CardPlacement[] = [];
  for (let i = 0; i < count; i++) {
    if (chatting) {
      const j = count - 1 - i;
      cards.push({ zIndex: i + 1, top: j * 7, transform: `scale(${0.975 - j * 0.025})`, transformOrigin: '50% 0' });
    } else {
      cards.push({ zIndex: i + 1, top: i * off, transform: 'none', transformOrigin: null });
    }
  }
  const chatTop = chatting ? T + 52 : T + 54 + 80;
  return {
    top: T,
    titleTop: T + 6,
    historyTop: T + 52,
    voiceTop: T + 52,
    overlayTopPadding: T + 6,
    menuTop: T + 56,
    stackWidth: cardW,
    stackWrapTop: stackTop,
    stackWrapHeight: chatting ? 78 : (count - 1) * off + cardH,
    stackWrapOverflow: chatting ? 'hidden' : 'visible',
    cards,
    chatTop,
    chatHeight: H - chatTop - comp + 14,
    remindersTop: remTop,
    alt: computeAltGeometry(variant, restTop, restAvail, W, count),
  };
}

export function computeAltGeometry(variant: LayoutVariant, top: number, h: number, W: number, count = 4): AltGeometry {
  switch (variant) {
    case 'karuzela': {
      const cardWidth = Math.min(W - 40, (h - 10 - 54) * 1.5);
      const cardHeight = cardWidth / 1.5;
      return { top, height: h, variant: { kind: 'karuzela', compact: h < 330, cardWidth, cardHeight, padding: (W - cardWidth) / 2 } };
    }
    case 'pion': {
      const compact = h < 360;
      const viewport = Math.max(120, h - 20 - 22);
      const cardWidth = Math.min(W - 48, (viewport - (compact ? 36 : 56)) * 1.5);
      const cardHeight = cardWidth / 1.5;
      return { top, height: h, variant: { kind: 'pion', compact, viewport, cardWidth, cardHeight, padding: (viewport - cardHeight) / 2 } };
    }
    case 'lista': {
      const rowW = W - 32;
      const rows = Math.max(1, count);
      const rowHeight = Math.max(40, Math.min(104, (h - (rows - 1) * 8) / rows));
      const s = Math.max(rowW / 400, rowHeight / 100);
      const avatar = Math.round(Math.min(52 * s + 4, rowHeight - 6));
      const paddingLeft = Math.round(24 * s + (52 * s - avatar) / 2);
      return { top, height: rows * rowHeight + (rows - 1) * 8, variant: { kind: 'lista', rowHeight, avatar, paddingLeft, tight: rowHeight < 70, extraTight: rowHeight < 52 } };
    }
    case 'siatka': {
      const itemWidth = (W - 32 - 12) / 2;
      const gridRows = Math.max(1, Math.ceil(count / 2));
      let miniWidth = itemWidth;
      let captionHeight = 40;
      if (gridRows * (miniWidth / 1.5 + captionHeight) + (gridRows - 1) * 12 > h) {
        captionHeight = 34;
        miniWidth = Math.max(72, ((h - (gridRows - 1) * 12) / gridRows - captionHeight) * 1.5);
      }
      return {
        top,
        height: gridRows * (miniWidth / 1.5 + captionHeight) + (gridRows - 1) * 12,
        variant: { kind: 'siatka', itemWidth, miniWidth, miniHeight: miniWidth / 1.5, tight: captionHeight < 40 },
      };
    }
    case 'stos':
      return { top, height: 0, variant: null };
  }
}
