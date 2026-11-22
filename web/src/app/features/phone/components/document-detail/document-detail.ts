import { Component, computed, inject, input } from '@angular/core';
import { I18n } from '../../../../core/i18n/i18n';
import { Clock } from '../../../../core/time/clock';
import { Icon } from '../../../../shared/icon/icon';
import { IconName } from '../../../../shared/icon/icons';
import { Assistant } from '../../assistant/assistant';
import { Persona } from '../../state/persona';
import { PhoneUi } from '../../state/phone-ui';
import { ZnakTransfer } from '../../znak/znak-transfer';
import { DocFace } from '../doc-face/doc-face';

type QuickAction = 'qr' | 'data' | 'pesel' | 'lost' | 'ask';

interface QuickButton {
  icon: IconName;
  label: string;
  action: QuickAction;
}

const IDENTITY_ACTIONS: readonly QuickButton[] = [
  { icon: 'scan', label: 'Potwierdź swoje dane', action: 'qr' },
  { icon: 'id', label: 'Dane dowodu', action: 'data' },
  { icon: 'shield', label: 'Zastrzeż PESEL', action: 'pesel' },
  { icon: 'dots', label: 'Zapytaj asystenta', action: 'ask' },
];

const DOCUMENT_ACTIONS: readonly QuickButton[] = [
  { icon: 'scan', label: 'Potwierdź dane', action: 'qr' },
  { icon: 'doc', label: 'Szczegóły', action: 'data' },
  { icon: 'shield', label: 'Zgubiony portfel', action: 'lost' },
  { icon: 'dots', label: 'Zapytaj asystenta', action: 'ask' },
];

@Component({
  selector: 'div[app-document-detail]',
  imports: [DocFace, Icon],
  templateUrl: './document-detail.html',
  host: { '[class.on]': 'ui.detailOpen()' },
})
export class DocumentDetail {
  protected readonly ui = inject(PhoneUi);
  protected readonly clock = inject(Clock);
  protected readonly i18n = inject(I18n);
  private readonly persona = inject(Persona);
  private readonly assistant = inject(Assistant);
  private readonly znak = inject(ZnakTransfer);

  readonly framed = input(false);

  protected readonly person = this.persona.person;
  protected readonly doc = computed(() => {
    const id = this.ui.detailDoc();
    return id ? this.persona.doc(id) : null;
  });
  protected readonly showScreen = computed(() => this.doc()?.id === 'dowod' && !!this.doc()?.screen);
  protected readonly actions = computed(() => (this.doc()?.id === 'dowod' ? IDENTITY_ACTIONS : DOCUMENT_ACTIONS));

  protected close(): void {
    this.ui.detailOpen.set(false);
  }

  protected run(action: QuickAction): void {
    const doc = this.doc();
    if (!doc) {
      return;
    }
    switch (action) {
      case 'qr':
        void this.znak.scan({ doc: doc.id });
        return;
      case 'data':
        this.ui.detailData.set(true);
        return;
      case 'pesel':
      case 'lost':
        this.close();
        this.assistant.startTopic(action === 'pesel' ? 'Zastrzeż mój PESEL' : this.persona.byGender('Zgubiłam portfel', 'Zgubiłem portfel'));
        return;
      case 'ask':
        this.close();
        this.assistant.startTopic(this.person.ask[doc.id] || 'Opowiedz mi o tym dokumencie');
        return;
    }
  }
}
