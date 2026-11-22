import { Component, computed, inject, input } from '@angular/core';
import { I18n } from '../../../../core/i18n/i18n';
import { escapeHtml } from '../../../../core/text/normalize';
import { TrustedHtml } from '../../../../shared/html/trusted-html';
import { Icon } from '../../../../shared/icon/icon';
import { silhouetteSvg } from '../../../../shared/sylwetki/sylwetki';
import { pseudoQrSvg } from '../../../../shared/znak/pseudo-qr';
import { ChatStore } from '../../chat/chat-store';
import { CardItem, ConfirmCardSpec, InfoCardSpec, TodoEntry } from '../../models/chat.model';
import { Persona } from '../../state/persona';
import { DocFace } from '../doc-face/doc-face';

@Component({
  selector: 'div[app-chat-card]',
  imports: [DocFace, Icon, TrustedHtml],
  templateUrl: './chat-card.html',
  host: {
    '[class]': 'hostClass()',
    '[attr.data-t]': 'translatable() ? null : "0"',
  },
})
export class ChatCard {
  protected readonly i18n = inject(I18n);
  private readonly chat = inject(ChatStore);
  private readonly persona = inject(Persona);

  readonly item = input.required<CardItem>();

  protected readonly content = computed(() => this.item().content);
  protected readonly spec = computed<InfoCardSpec | ConfirmCardSpec | null>(() => {
    const content = this.content();
    return content.type === 'info' || content.type === 'confirm' ? content.spec : null;
  });
  protected readonly confirm = computed(() => this.content().type === 'confirm');
  protected readonly label = computed(() => {
    const content = this.content();
    return content.type === 'confirm' ? content.spec.label || 'Potwierdź' : '';
  });
  protected readonly todo = computed(() => {
    const content = this.content();
    return content.type === 'todo' ? content : null;
  });
  protected readonly qr = computed(() => {
    const content = this.content();
    return content.type === 'qr' ? content : null;
  });
  protected readonly doc = computed(() => {
    const content = this.content();
    return content.type === 'doc' ? this.persona.doc(content.docId) : null;
  });
  protected readonly qrMarkup = computed(() => pseudoQrSvg(11) + `<div class="code">${escapeHtml(this.qr()?.code ?? '')}</div>`);
  protected readonly banner = computed(() => {
    const vehicle = this.spec()?.pojazd;
    if (!vehicle?.model) {
      return null;
    }
    const plate = vehicle.nr ? `<span class="sylnr"><span class="plate"><i>PL</i><b>${escapeHtml(vehicle.nr)}</b></span></span>` : '';
    return silhouetteSvg(vehicle.model, vehicle.kolor ?? '', { label: vehicle.model }) + plate;
  });
  protected readonly translatable = computed(() => !this.spec()?.tl);
  protected readonly hostClass = computed(() => {
    const classes = ['ui'];
    const tone = this.spec()?.tone;
    if (tone) {
      classes.push(tone);
    }
    if (this.todo()) {
      classes.push('list');
    }
    if (this.item().done()) {
      classes.push('done');
    }
    return classes.join(' ');
  });

  protected choose(ok: boolean): void {
    this.chat.confirmChoice(this.item(), ok);
  }

  protected confirmDocument(): void {
    const content = this.content();
    if (content.type === 'doc') {
      void content.confirm();
    }
  }

  protected openEntry(entry: TodoEntry): void {
    void this.chat.act(() => {
      this.chat.addUser(entry.title);
      void entry.open();
    });
  }
}
