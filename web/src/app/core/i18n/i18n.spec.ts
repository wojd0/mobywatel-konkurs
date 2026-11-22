import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18n } from './i18n';
import { APP_LANGUAGE, Language } from './languages';

function setupTest({ language = 'en' as Language } = {}) {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), { provide: APP_LANGUAGE, useValue: language }],
  });
  return {
    i18n: TestBed.inject(I18n),
    http: TestBed.inject(HttpTestingController),
    document: TestBed.inject(DOCUMENT),
  };
}

describe('I18n', () => {
  it('returns the Polish source text in Polish', () => {
    const { i18n } = setupTest({ language: 'pl' });
    i18n.setDictionary({ Anuluj: 'Cancel' });

    const text = i18n.t('Anuluj');

    expect(text).toBe('Anuluj');
  });

  it('translates a text with numbers from the dictionary', () => {
    const { i18n } = setupTest();
    i18n.setDictionary({ 'Ważny jeszcze {0} dni': 'Valid for {0} more days' });

    const text = i18n.t('Ważny jeszcze 48 dni');

    expect(text).toBe('Valid for 48 more days');
  });

  it('keeps a text without a translation', () => {
    const { i18n } = setupTest();

    const text = i18n.t('Sprawdzam…');

    expect(text).toBe('Sprawdzam…');
  });

  it('loads the dictionary of the language and sets the document language', async () => {
    const { i18n, http, document } = setupTest({ language: 'de' });

    const started = i18n.start();
    http.expectOne('/api/i18n?lang=de').flush({ lang: 'de', t: { Anuluj: 'Abbrechen' } });
    await started;
    const text = i18n.t('Anuluj');

    expect(text).toBe('Abbrechen');
    expect(document.documentElement.lang).toBe('de');
    http.verify();
  });

  it('does not ask the server for a dictionary in Polish', async () => {
    const { i18n, http } = setupTest({ language: 'pl' });

    await i18n.start();

    http.expectNone('/api/i18n?lang=pl');
    http.verify();
  });
});
