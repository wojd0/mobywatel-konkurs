import { Component, computed, inject, input } from '@angular/core';
import { Assistant } from '../../assistant/assistant';
import { WalletDocument } from '../../models/person.model';
import { Persona } from '../../state/persona';
import { PhoneGeometry } from '../../state/phone-geometry';
import { PhoneUi } from '../../state/phone-ui';
import { DocFace } from '../doc-face/doc-face';

@Component({
  selector: 'div[app-document-stack]',
  imports: [DocFace],
  templateUrl: './document-stack.html',
  host: {
    '[style.top.px]': 'geometry()?.stackWrapTop',
    '[style.height.px]': 'geometry()?.stackWrapHeight',
    '[style.overflow]': 'geometry()?.stackWrapOverflow',
  },
})
export class DocumentStack {
  private readonly ui = inject(PhoneUi);
  private readonly assistant = inject(Assistant);
  private readonly persona = inject(Persona);

  readonly geometry = input.required<PhoneGeometry | null>();

  protected readonly cards = computed(() => [...this.persona.docs].reverse());

  protected open(doc: WalletDocument): void {
    if (this.ui.chatting()) {
      this.assistant.exitChat();
      return;
    }
    this.ui.openDetail(doc.id);
  }
}
