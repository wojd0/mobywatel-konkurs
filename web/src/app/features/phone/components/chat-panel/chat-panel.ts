import { Component, ElementRef, afterRenderEffect, computed, inject, input, viewChild } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { Assistant } from '../../assistant/assistant';
import { ChatStore } from '../../chat/chat-store';
import { Persona } from '../../state/persona';
import { ChatCard } from '../chat-card/chat-card';

@Component({
  selector: 'section[app-chat-panel]',
  imports: [ChatCard, Icon],
  templateUrl: './chat-panel.html',
  host: {
    '[style.top.px]': 'top()',
    '[style.height.px]': 'height()',
  },
})
export class ChatPanel {
  protected readonly chat = inject(ChatStore);
  private readonly assistant = inject(Assistant);
  protected readonly person = inject(Persona).person;
  private readonly messages = viewChild.required<ElementRef<HTMLElement>>('messages');

  readonly top = input<number | null>(null);
  readonly height = input<number | null>(null);

  protected readonly items = computed(() => this.chat.visible().items());

  constructor() {
    afterRenderEffect({
      write: () => {
        const request = this.chat.scroll();
        const visible = this.chat.visible();
        const element = this.messages().nativeElement;
        if (request.conversation !== visible.id) {
          return;
        }
        requestAnimationFrame(() => element.scrollTo({ top: element.scrollHeight, behavior: request.smooth ? 'smooth' : 'auto' }));
      },
    });
  }

  protected suggest(text: string): void {
    this.assistant.send(text);
  }
}
