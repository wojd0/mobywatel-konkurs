import { Component, computed, inject } from '@angular/core';
import { I18n } from '../../../../core/i18n/i18n';
import { hourMinute } from '../../../../core/time/format';
import { Icon } from '../../../../shared/icon/icon';
import { Assistant } from '../../assistant/assistant';
import { ChatStore } from '../../chat/chat-store';
import { HistoryEntry } from '../../models/chat.model';

@Component({
  selector: 'app-history-menu',
  imports: [Icon],
  templateUrl: './history-menu.html',
})
export class HistoryMenu {
  protected readonly i18n = inject(I18n);
  private readonly chat = inject(ChatStore);
  private readonly assistant = inject(Assistant);

  protected readonly entries = computed(() =>
    this.chat.history().map((entry) => ({ ...entry, clock: hourMinute(new Date(entry.time)) })),
  );

  protected close(): void {
    this.assistant.closeHistory();
  }

  protected startNew(): void {
    this.assistant.startNewConversation();
  }

  protected open(entry: HistoryEntry): void {
    const conversation = this.chat.conversations().find((candidate) => candidate.id === entry.id);
    if (conversation) {
      this.assistant.switchTo(conversation);
    }
    this.close();
  }
}
