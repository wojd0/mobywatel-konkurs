import { signal } from '@angular/core';
import { IconName } from '../../../shared/icon/icons';
import { ChatItem, PendingHandler } from '../models/chat.model';

export class Conversation {
  readonly items = signal<readonly ChatItem[]>([]);
  readonly title = signal('');
  readonly icon = signal<IconName>('doc');
  readonly last = signal('');
  readonly time = signal(Date.now());
  readonly unread = signal(false);
  pending: PendingHandler | null = null;
  api: unknown[] = [];
  stan: unknown = null;
  voiceMode = false;

  constructor(readonly id: number) {}

  append(item: ChatItem): void {
    this.items.update((items) => [...items, item]);
  }

  remove(item: ChatItem): void {
    this.items.update((items) => items.filter((current) => current !== item));
  }

  removeWhere(predicate: (item: ChatItem) => boolean): void {
    this.items.update((items) => items.filter((item) => !predicate(item)));
  }
}
