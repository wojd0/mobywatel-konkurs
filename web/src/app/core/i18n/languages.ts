import { InjectionToken, inject, DOCUMENT } from '@angular/core';

export const LANGUAGES = ['pl', 'en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'cs', 'sk', 'sl', 'hu', 'ro', 'el', 'sv', 'uk'] as const;

export type Language = (typeof LANGUAGES)[number];

const NO_VOICE_LANGUAGES: readonly string[] = ['mt', 'ga'];

export function isLanguage(value: string | null | undefined): value is Language {
  return !!value && (LANGUAGES as readonly string[]).includes(value);
}

export function resolveLanguage(pathname: string, search: string): Language {
  const fromPath = /^\/([a-z]{2})\//.exec(pathname)?.[1];
  if (isLanguage(fromPath)) {
    return fromPath;
  }
  const fromQuery = new URLSearchParams(search).get('lang');
  return isLanguage(fromQuery) ? fromQuery : 'pl';
}

export function languagePrefix(pathname: string): string | null {
  return /^\/([a-z]{2})\//.exec(pathname)?.[1] ?? null;
}

export function hasVoice(language: string): boolean {
  return !NO_VOICE_LANGUAGES.includes(language);
}

export const APP_LANGUAGE = new InjectionToken<Language>('APP_LANGUAGE', {
  factory: () => {
    const location = inject(DOCUMENT).location;
    return resolveLanguage(location.pathname, location.search);
  },
});
