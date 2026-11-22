import { WritableSignal } from '@angular/core';
import { IconName } from '../../../shared/icon/icons';
import { DocumentId, Row } from './person.model';

export interface VehicleBanner {
  model?: string;
  kolor?: string;
  nr?: string;
}

export interface InfoCardSpec {
  icon?: string;
  title?: string;
  source?: string;
  rows?: readonly Row[];
  body?: string;
  flag?: string;
  note?: string;
  tone?: string;
  pojazd?: VehicleBanner | null;
  tl?: boolean | number;
}

export interface ConfirmCardSpec extends InfoCardSpec {
  rows: readonly Row[];
  label?: string;
  then?: () => unknown;
  onCancel?: () => unknown;
}

export type CardContent =
  | { type: 'info'; spec: InfoCardSpec }
  | { type: 'confirm'; spec: ConfirmCardSpec }
  | { type: 'qr'; title: string; code: string }
  | { type: 'doc'; docId: DocumentId; confirm: () => unknown }
  | { type: 'todo'; title: string; entries: readonly TodoEntry[]; source: string };

export interface TodoEntry {
  title: string;
  detail: string;
  action: string;
  open: () => unknown;
}

export interface ChipOption {
  label: string;
  say?: string;
  go?: () => unknown;
}

export interface UserItem {
  kind: 'user';
  id: number;
  text: string;
}

export interface BotItem {
  kind: 'bot';
  id: number;
  html: string;
  noTranslate: boolean;
}

export interface TypingItem {
  kind: 'typing';
  id: number;
}

export interface EmptyItem {
  kind: 'empty';
  id: number;
}

export interface CardItem {
  kind: 'card';
  id: number;
  content: CardContent;
  actions: WritableSignal<boolean>;
  done: WritableSignal<boolean>;
  staged: WritableSignal<boolean>;
}

export interface ChipsItem {
  kind: 'chips';
  id: number;
  options: readonly ChipOption[];
  noTranslate: boolean;
}

export interface MultiItem {
  kind: 'multi';
  id: number;
  options: readonly string[];
  selected: WritableSignal<readonly string[]>;
  next: (selected: string[]) => unknown;
  noTranslate: boolean;
}

export type ChatItem = UserItem | BotItem | TypingItem | EmptyItem | CardItem | ChipsItem | MultiItem;

export type PendingHandler = (text: string) => unknown;

export interface HistoryEntry {
  id: number;
  title: string;
  icon: IconName;
  last: string;
  time: number;
  unread: boolean;
  visible: boolean;
  writing: boolean;
}
