import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, afterRenderEffect, computed, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { IconName } from '../../../../shared/icon/icons';
import { Assistant } from '../../assistant/assistant';
import { WalletDocument } from '../../models/person.model';
import { Persona } from '../../state/persona';
import { AltGeometry } from '../../state/phone-geometry';
import { PhoneUi } from '../../state/phone-ui';
import { ZnakTransfer } from '../../znak/znak-transfer';
import { DocFace } from '../doc-face/doc-face';

interface DocAction {
  icon: IconName;
  label: string;
  run: () => unknown;
}

@Component({
  selector: 'div[app-document-variants]',
  imports: [DocFace, Icon, NgTemplateOutlet],
  templateUrl: './document-variants.html',
  host: {
    '[style.top.px]': 'geometry()?.top',
    '[style.height.px]': 'geometry()?.variant ? geometry()?.height : null',
    '[class.compact]': 'compact()',
    '[class.tight]': 'tight()',
    '[class.xtight]': 'extraTight()',
    '[style.--av]': 'avatar()',
  },
})
export class DocumentVariants {
  private readonly ui = inject(PhoneUi);
  private readonly assistant = inject(Assistant);
  private readonly znak = inject(ZnakTransfer);
  protected readonly persona = inject(Persona);

  readonly geometry = input.required<AltGeometry | null>();

  private readonly carousel = viewChild<ElementRef<HTMLElement>>('carousel');
  private readonly vertical = viewChild<ElementRef<HTMLElement>>('vertical');
  private carouselTimer: ReturnType<typeof setTimeout> | null = null;
  private verticalFrame = 0;
  private readonly verticalPosition = signal(0);

  protected readonly docs = this.persona.docs;
  protected readonly variant = this.ui.variant;
  protected readonly index = this.ui.carouselIndex;
  protected readonly layout = computed(() => this.geometry()?.variant ?? null);
  protected readonly carouselLayout = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'karuzela' ? layout : null;
  });
  protected readonly verticalLayout = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'pion' ? layout : null;
  });
  protected readonly listLayout = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'lista' ? layout : null;
  });
  protected readonly gridLayout = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'siatka' ? layout : null;
  });
  protected readonly compact = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'karuzela' || layout?.kind === 'pion' ? layout.compact : false;
  });
  protected readonly tight = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'lista' || layout?.kind === 'siatka' ? layout.tight : false;
  });
  protected readonly extraTight = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'lista' ? layout.extraTight : false;
  });
  protected readonly avatar = computed(() => {
    const layout = this.layout();
    return layout?.kind === 'lista' ? layout.avatar + 'px' : null;
  });
  protected readonly current = computed(() => this.docs[this.index()] ?? this.docs[0]);
  protected readonly actions = computed(() => this.actionsFor(this.current()));
  protected readonly depth = computed(() => {
    const position = this.verticalPosition();
    return this.docs.map((_, i) => {
      const distance = Math.min(1, Math.min(1.4, Math.abs(i - position)));
      return { transform: `scale(${1 - 0.1 * distance})`, opacity: 1 - 0.35 * distance };
    });
  });

  constructor() {
    afterRenderEffect({
      write: () => {
        const carousel = this.carouselLayout();
        const vertical = this.verticalLayout();
        const element = this.carousel()?.nativeElement;
        const scroller = this.vertical()?.nativeElement;
        const index = untracked(this.ui.carouselIndex);
        if (carousel && element) {
          element.scrollLeft = index * (carousel.cardWidth + 12);
        }
        if (vertical && scroller) {
          scroller.scrollTop = index * (vertical.cardHeight + 12);
          untracked(() => this.measureDepth());
        }
      },
    });
  }

  protected selectCarousel(i: number, doc: WalletDocument, card: HTMLElement): void {
    if (i !== this.index()) {
      this.carousel()?.nativeElement.scrollTo({ left: i * (card.offsetWidth + 12), behavior: 'smooth' });
      return;
    }
    this.ui.openDetail(doc.id);
  }

  protected carouselScrolled(): void {
    if (this.carouselTimer) {
      clearTimeout(this.carouselTimer);
    }
    this.carouselTimer = setTimeout(() => {
      const element = this.carousel()?.nativeElement;
      const first = element?.querySelector<HTMLElement>('.ccard');
      if (!element || !first) {
        return;
      }
      const width = first.offsetWidth + 12;
      const i = Math.max(0, Math.min(this.docs.length - 1, Math.round(element.scrollLeft / width)));
      if (i !== this.index()) {
        this.index.set(i);
      }
    }, 60);
  }

  protected selectVertical(i: number, doc: WalletDocument, card: HTMLElement): void {
    if (i !== this.index()) {
      this.vertical()?.nativeElement.scrollTo({ top: i * (card.offsetHeight + 12), behavior: 'smooth' });
      return;
    }
    this.ui.openDetail(doc.id);
  }

  protected verticalScrolled(): void {
    if (this.verticalFrame) {
      return;
    }
    this.verticalFrame = requestAnimationFrame(() => {
      this.verticalFrame = 0;
      this.measureDepth();
    });
  }

  protected openDoc(doc: WalletDocument): void {
    this.ui.openDetail(doc.id);
  }

  private measureDepth(): void {
    const element = this.vertical()?.nativeElement;
    const first = element?.querySelector<HTMLElement>('.vcard');
    if (!element || !first) {
      return;
    }
    const position = element.scrollTop / (first.offsetHeight + 12);
    this.verticalPosition.set(position);
    const i = Math.max(0, Math.min(this.docs.length - 1, Math.round(position)));
    if (i !== this.index()) {
      this.index.set(i);
    }
  }

  protected docAlert(doc: WalletDocument): string | undefined {
    return doc.alert;
  }

  private actionsFor(doc: WalletDocument): DocAction[] {
    const ask = this.persona.person.ask;
    const topic = (text: string | undefined) => () => this.assistant.startTopic(text ?? '');
    const context: Record<WalletDocument['id'], DocAction> = {
      dowod: { icon: 'shield', label: 'Zastrzeż PESEL', run: topic('Zastrzeż mój PESEL') },
      kdr: { icon: 'coin', label: 'Partnerzy KDR', run: topic('Gdzie mogę użyć Karty Dużej Rodziny?') },
      hdk: { icon: 'calendar', label: 'Umów wizytę', run: () => this.ui.openDetail('hdk', 'book') },
      leg: { icon: 'coin', label: 'Ulgi studenta', run: topic(ask.leg) },
      pj: { icon: 'clock', label: 'Punkty karne', run: topic('Ile mam punktów karnych?') },
      auto: { icon: 'car', label: 'OC i badanie', run: topic(ask.auto) },
    };
    return [
      { icon: 'scan', label: 'Potwierdź dane', run: () => this.znak.scan({ doc: doc.id }) },
      { icon: 'doc', label: 'Szczegóły', run: () => this.ui.openDetail(doc.id) },
      context[doc.id],
      { icon: 'dots', label: 'Zapytaj', run: topic(ask[doc.id] || 'Opowiedz mi o tym dokumencie') },
    ];
  }
}
