import { DOCUMENT, Service, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { isLayoutVariant, LayoutVariant } from '../data/layouts';
import { DocumentId } from '../models/person.model';

export type VoiceState = 'idle' | 'listen' | 'stt' | 'think' | 'speak' | 'wait';

export type FaceIdState = 'off' | 'scan' | 'done';

export type HdkView = 'main' | 'visits' | 'book';

export const VOICE_STATE_TEXT: Readonly<Record<VoiceState, string>> = {
  idle: 'Dotknij, aby mówić',
  listen: 'Słucham…',
  stt: 'Rozpoznaję…',
  think: 'Sprawdzam…',
  speak: 'Mówię. Dotknij, aby przerwać',
  wait: 'Potwierdź na karcie',
};

export const DEFAULT_PLACEHOLDER = 'Co chcesz załatwić?';

declare global {
  interface Window {
    FAST?: boolean;
  }
}

@Service({ autoProvided: false })
export class PhoneUi {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private input: HTMLInputElement | null = null;

  readonly fast = !!this.document.defaultView?.FAST;
  readonly chatting = signal(false);
  readonly historyOpen = signal(false);
  readonly menuOpen = signal(false);
  readonly todoOpen = signal(false);
  readonly voicing = signal(false);
  readonly dataHidden = signal(true);
  readonly detailOpen = signal(false);
  readonly detailDoc = signal<DocumentId | null>(null);
  readonly detailData = signal(false);
  readonly hdkView = signal<HdkView>('main');
  readonly variant = signal<LayoutVariant>(this.initialVariant());
  readonly carouselIndex = signal(0);
  readonly faceId = signal<FaceIdState>('off');
  readonly placeholder = signal(DEFAULT_PLACEHOLDER);
  readonly listening = signal(false);
  readonly busy = signal(false);
  readonly speaking = signal(false);
  readonly level = signal(0);
  readonly voiceState = signal<VoiceState>('idle');
  readonly voiceHeard = signal('');

  registerInput(input: HTMLInputElement | null): void {
    this.input = input;
  }

  focusInput(): void {
    this.input?.focus();
  }

  blurInput(): void {
    this.input?.blur();
  }

  openDetail(id: DocumentId, hdkView: HdkView = 'main'): void {
    this.detailDoc.set(id);
    this.detailData.set(false);
    this.hdkView.set(hdkView);
    this.detailOpen.set(true);
  }

  selectVariant(variant: LayoutVariant): void {
    this.variant.set(variant);
    this.carouselIndex.set(0);
    const tree = this.router.parseUrl(this.router.url);
    tree.queryParams = { ...tree.queryParams, uklad: variant };
    void this.router.navigateByUrl(tree, { replaceUrl: true });
  }

  private initialVariant(): LayoutVariant {
    const value = new URLSearchParams(this.document.location.search).get('uklad');
    return isLayoutVariant(value) ? value : 'stos';
  }
}
