import { Service, computed, inject, signal } from '@angular/core';
import { plainText, stripTags } from '../../../core/text/normalize';
import {
  CardContent,
  CardItem,
  ChatItem,
  ChipOption,
  ChipsItem,
  ConfirmCardSpec,
  HistoryEntry,
  InfoCardSpec,
  MultiItem,
  PendingHandler,
} from '../models/chat.model';
import { PhoneUi } from '../state/phone-ui';
import { Conversation } from './conversation';
import { conversationTitle, topicIcon } from './topic-icon';

export interface ScrollRequest {
  conversation: number;
  smooth: boolean;
  serial: number;
}

@Service({ autoProvided: false })
export class ChatStore {
  private readonly ui = inject(PhoneUi);
  private conversationSerial = 0;
  private itemSerial = 0;
  private scrollSerial = 0;
  private idleQueue: (() => void)[] = [];

  readonly conversations = signal<readonly Conversation[]>([]);
  readonly visible = signal<Conversation>(this.create());
  readonly writer = signal<Conversation>(this.visible());
  readonly inflight = signal(0);
  readonly stage = signal<readonly CardItem[]>([]);
  readonly scroll = signal<ScrollRequest>({ conversation: 0, smooth: false, serial: 0 });
  pending: PendingHandler | null = null;

  readonly history = computed<HistoryEntry[]>(() => {
    const visible = this.visible();
    const writer = this.writer();
    const busy = this.inflight() > 0;
    return this.conversations()
      .filter((conversation) => conversation.title())
      .sort((a, b) => b.time() - a.time())
      .map((conversation) => ({
        id: conversation.id,
        title: conversation.title(),
        icon: conversation.icon(),
        last: conversation.last(),
        time: conversation.time(),
        unread: conversation.unread(),
        visible: conversation === visible,
        writing: busy && conversation === writer,
      }));
  });

  readonly hasUnread = computed(() => this.history().some((entry) => entry.unread));

  readonly pendingConfirm = computed(() =>
    this.stage().some((item) => item.actions() && (item.content.type === 'confirm' || item.content.type === 'doc')),
  );

  create(): Conversation {
    const conversation = new Conversation(++this.conversationSerial);
    this.conversations.update((list) => [...list, conversation]);
    return conversation;
  }

  sleep(ms: number): Promise<void> {
    this.inflight.update((value) => value + 1);
    return new Promise((resolve) =>
      setTimeout(
        () => {
          resolve();
          this.settle();
        },
        this.ui.fast ? 5 : ms,
      ),
    );
  }

  begin(): void {
    this.inflight.update((value) => value + 1);
  }

  settle(): void {
    setTimeout(() => {
      this.inflight.update((value) => value - 1);
      if (!this.inflight()) {
        this.onIdle();
      }
    }, 0);
  }

  idle(): Promise<void> {
    return this.inflight() ? new Promise((resolve) => this.idleQueue.push(resolve)) : Promise.resolve();
  }

  async act(fn: () => unknown): Promise<void> {
    if (this.inflight() && this.writer() !== this.visible()) {
      await this.idle();
    }
    fn();
  }

  switchTo(conversation: Conversation): void {
    if (conversation === this.visible()) {
      return;
    }
    this.visible.set(conversation);
    conversation.unread.set(false);
    if (!this.inflight()) {
      this.writer().pending = this.pending;
      this.pending = conversation.pending;
      this.writer.set(conversation);
    }
    this.emptyState(conversation);
    this.requestScroll(conversation, false);
  }

  newConversation(): Conversation | null {
    const visible = this.visible();
    if (!visible.title()) {
      this.emptyState(visible);
      return null;
    }
    const writer = this.writer();
    return this.conversations().find((conversation) => !conversation.title() && conversation !== writer) ?? this.create();
  }

  emptyState(conversation: Conversation = this.visible()): void {
    if (conversation.items().length) {
      return;
    }
    conversation.append({ kind: 'empty', id: ++this.itemSerial });
  }

  clearEmpty(): void {
    this.writer().removeWhere((item) => item.kind === 'empty');
  }

  addUser(text: string): void {
    this.clearEmpty();
    this.writer().append({ kind: 'user', id: ++this.itemSerial, text });
    this.end();
    this.touch('user', text);
  }

  async say(html: string): Promise<void> {
    this.clearEmpty();
    const typing = this.typing(this.writer());
    await this.sleep(Math.min(1100, 400 + stripTags(html).length * 6));
    typing();
    this.writer().append({ kind: 'bot', id: ++this.itemSerial, html, noTranslate: false });
    this.end();
    this.touch('bot', plainText(html));
  }

  botText(html: string, plain?: string): void {
    this.clearEmpty();
    this.writer().append({ kind: 'bot', id: ++this.itemSerial, html, noTranslate: true });
    this.end();
    this.touch('bot', plain || plainText(html));
  }

  typing(conversation: Conversation): () => void {
    const item: ChatItem = { kind: 'typing', id: ++this.itemSerial };
    conversation.append(item);
    this.end();
    return () => conversation.remove(item);
  }

  async card(content: CardContent): Promise<CardItem> {
    await this.sleep(160);
    const item: CardItem = {
      kind: 'card',
      id: ++this.itemSerial,
      content,
      actions: signal(true),
      done: signal(false),
      staged: signal(false),
    };
    this.writer().append(item);
    this.end();
    return item;
  }

  info(spec: InfoCardSpec): Promise<CardItem> {
    return this.card({ type: 'info', spec: { icon: 'doc', ...spec } });
  }

  result(spec: InfoCardSpec): Promise<CardItem> {
    return this.info({ icon: 'check', tone: 'ok', ...spec });
  }

  async confirmCard(spec: ConfirmCardSpec): Promise<void> {
    await this.card({ type: 'confirm', spec: { icon: 'doc', label: 'Potwierdź', ...spec } });
  }

  confirmChoice(item: CardItem, ok: boolean): void {
    if (item.content.type !== 'confirm') {
      return;
    }
    const spec = item.content.spec;
    if (ok) {
      void this.act(async () => {
        item.actions.set(false);
        await this.faceId();
        item.done.set(true);
        spec.then?.();
      });
    } else {
      void this.act(() => {
        item.actions.set(false);
        if (spec.onCancel) {
          spec.onCancel();
        } else {
          void this.say('Anulowałem. Nic nie zostało wysłane.');
        }
      });
    }
  }

  chips(options: readonly ChipOption[], noTranslate = false): void {
    this.writer().append({ kind: 'chips', id: ++this.itemSerial, options, noTranslate });
    this.end();
  }

  chooseChip(item: ChipsItem, option: ChipOption): void {
    void this.act(() => {
      this.discard(item);
      this.pending = null;
      this.addUser(option.say || option.label);
      option.go?.();
    });
  }

  multi(options: readonly string[], next: (selected: string[]) => unknown, noTranslate = false): void {
    this.writer().append({ kind: 'multi', id: ++this.itemSerial, options, selected: signal([]), next, noTranslate });
    this.end();
  }

  toggleMulti(item: MultiItem, option: string): void {
    item.selected.update((selected) =>
      selected.includes(option) ? selected.filter((value) => value !== option) : [...selected, option],
    );
  }

  confirmMulti(item: MultiItem): void {
    const selected = item.selected();
    if (!selected.length) {
      return;
    }
    void this.act(() => {
      this.discard(item);
      const chosen = item.options.filter((option) => selected.includes(option));
      this.addUser(chosen.join(', '));
      item.next(chosen);
    });
  }

  faceId(): Promise<void> {
    this.begin();
    const fast = this.ui.fast;
    return new Promise((resolve) => {
      this.ui.faceId.set('scan');
      setTimeout(() => this.ui.faceId.set('done'), fast ? 5 : 900);
      setTimeout(
        () => {
          this.ui.faceId.set('off');
          resolve();
          this.settle();
        },
        fast ? 10 : 1450,
      );
    });
  }

  lockOld(conversation: Conversation): void {
    for (const item of conversation.items()) {
      if (item.kind === 'card') {
        item.actions.set(false);
      }
    }
    conversation.removeWhere((item) => item.kind === 'chips' || item.kind === 'multi');
  }

  lastItemId(): number | null {
    const items = this.writer().items();
    return items.length ? items[items.length - 1].id : null;
  }

  stageSince(lastId: number | null): void {
    const items = this.writer().items();
    const start = lastId === null ? 0 : items.findIndex((item) => item.id === lastId) + 1;
    if (lastId !== null && start === 0) {
      return;
    }
    const cards = items.slice(start).filter((item): item is CardItem => item.kind === 'card' && !item.staged());
    cards.forEach((item) => item.staged.set(true));
    this.stage.update((stage) => [...stage, ...cards]);
  }

  clearStage(): void {
    this.stage().forEach((item) => item.staged.set(false));
    this.stage.set([]);
  }

  end(): void {
    this.requestScroll(this.writer(), !this.ui.fast);
  }

  scrollVisible(): void {
    this.requestScroll(this.visible(), false);
  }

  private requestScroll(conversation: Conversation, smooth: boolean): void {
    this.scroll.set({ conversation: conversation.id, smooth, serial: ++this.scrollSerial });
  }

  private discard(item: ChatItem): void {
    this.conversations().forEach((conversation) => conversation.remove(item));
  }

  private touch(kind: 'user' | 'bot', text: string): void {
    const conversation = this.writer();
    conversation.time.set(Date.now());
    if (kind === 'user' && !conversation.title()) {
      conversation.title.set(conversationTitle(text));
      conversation.icon.set(topicIcon(text));
    }
    if (kind === 'bot') {
      conversation.last.set(text);
    }
    if (conversation !== this.visible()) {
      conversation.unread.set(true);
    }
  }

  private onIdle(): void {
    const writer = this.writer();
    const visible = this.visible();
    if (writer !== visible) {
      writer.pending = this.pending;
      this.pending = visible.pending;
      this.writer.set(visible);
    }
    const queue = this.idleQueue;
    this.idleQueue = [];
    queue.forEach((resolve) => resolve());
  }
}
