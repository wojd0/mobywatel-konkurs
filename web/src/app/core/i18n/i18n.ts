import { HttpClient } from '@angular/common/http';
import { DOCUMENT, DestroyRef, Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { writeStorage } from '../browser/storage';
import { DomTranslator } from './dom-translator';
import { Dictionary, translateText } from './i18n-text';
import { APP_LANGUAGE, hasVoice } from './languages';

interface DictionaryResponse {
  lang: string;
  t: Dictionary;
}

interface MissingResponse {
  t?: Dictionary;
}

@Service()
export class I18n {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly entries = signal<Dictionary>({});
  private translator: DomTranslator | null = null;

  readonly language = inject(APP_LANGUAGE);
  readonly voice = hasVoice(this.language);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.translator?.stop());
  }

  t(text: string): string {
    if (this.language === 'pl' || !text) {
      return text;
    }
    return translateText(text, this.entries()) ?? text;
  }

  setDictionary(dictionary: Dictionary): void {
    this.entries.set({ ...dictionary });
  }

  async start(): Promise<void> {
    writeStorage(() => this.document.defaultView?.localStorage, 'mobLang', this.language);
    this.document.documentElement.lang = this.language;
    if (!this.voice) {
      this.document.documentElement.classList.add('bezglosu');
    }
    if (this.language === 'pl') {
      return;
    }
    let dictionary: Dictionary;
    try {
      const response = await firstValueFrom(
        this.http.get<DictionaryResponse>('/api/i18n', { params: { lang: this.language } }),
      );
      dictionary = response.t ?? {};
    } catch {
      return;
    }
    this.setDictionary(dictionary);
    this.translator = new DomTranslator(this.document, {
      dictionary: () => this.entries(),
      requestMissing: (texts) => this.requestMissing(texts),
    });
    this.translator.start();
  }

  private async requestMissing(texts: string[]): Promise<boolean> {
    const response = await firstValueFrom(
      this.http.post<MissingResponse>('/api/i18n/brak', { lang: this.language, teksty: texts }),
    );
    const added = response.t ?? {};
    if (!Object.keys(added).length) {
      return false;
    }
    this.entries.update((current) => ({ ...current, ...added }));
    return true;
  }
}
