import { Component, computed, inject, input } from '@angular/core';
import { TrustedHtml } from '../../../../shared/html/trusted-html';
import { silhouetteSvg } from '../../../../shared/sylwetki/sylwetki';
import { WalletDocument } from '../../models/person.model';
import { Persona } from '../../state/persona';
import { PhoneUi } from '../../state/phone-ui';
import { ZnakTransfer } from '../../znak/znak-transfer';

@Component({
  selector: 'span[app-doc-face]',
  imports: [TrustedHtml],
  templateUrl: './doc-face.html',
  host: { class: 'face', '[class.hdk-face]': 'isHdk()' },
})
export class DocFace {
  private readonly ui = inject(PhoneUi);
  protected readonly znak = inject(ZnakTransfer);
  private readonly person = inject(Persona).person;
  protected readonly photoLabel = 'Zdjęcie: ' + this.person.imie + ' ' + this.person.nazwisko;

  readonly doc = input.required<WalletDocument>();

  protected readonly isIdentity = computed(() => this.doc().id === 'dowod');
  protected readonly isHdk = computed(() => this.doc().id === 'hdk');
  protected readonly shortName = computed(() => {
    const parts = this.doc().holder.split(' ');
    return parts.length > 1 ? parts.slice(0, -1).join(' ') : this.doc().holder;
  });
  protected readonly second = computed(() => this.doc().more?.[0] ?? null);
  protected readonly mainSilhouette = computed(() => {
    const doc = this.doc();
    return doc.model ? silhouetteSvg(doc.model, doc.kolor ?? '') : '';
  });
  protected readonly secondSilhouette = computed(() => {
    const second = this.second();
    return second ? silhouetteSvg(second.model, second.kolor, { shadow: false }) : '';
  });

  protected receive(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    void this.znak.receive({});
  }

  protected reveal(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.ui.dataHidden.set(false);
  }
}
