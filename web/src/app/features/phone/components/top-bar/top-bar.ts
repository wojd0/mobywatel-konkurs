import { Component, computed, inject } from '@angular/core';
import { Assistant } from '../../assistant/assistant';
import { ChatStore } from '../../chat/chat-store';
import { PhoneUi } from '../../state/phone-ui';
import { ZnakTransfer } from '../../znak/znak-transfer';

@Component({
  selector: 'header[app-top-bar]',
  templateUrl: './top-bar.html',
})
export class TopBar {
  protected readonly ui = inject(PhoneUi);
  private readonly chat = inject(ChatStore);
  private readonly assistant = inject(Assistant);
  private readonly znak = inject(ZnakTransfer);

  protected readonly count = computed(() => this.chat.history().length);
  protected readonly hasUnread = this.chat.hasUnread;

  protected home(): void {
    this.assistant.home();
  }

  protected toggleHistory(): void {
    this.assistant.toggleHistory();
  }

  protected newConversation(): void {
    this.assistant.startNewConversation();
  }

  protected scan(): void {
    void this.znak.scan({});
  }

  protected mailbox(): void {
    this.assistant.closeHistory();
    this.assistant.startTopic('Co mam w skrzynce?');
  }

  protected notifications(): void {
    this.assistant.closeHistory();
    this.assistant.startTopic('Co mam do załatwienia?');
  }
}
