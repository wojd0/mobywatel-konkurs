import { hasVoice, languagePrefix, resolveLanguage } from './languages';

function setupTest({ pathname = '/aplikacja', search = '' } = {}) {
  return { pathname, search };
}

describe('resolveLanguage', () => {
  it('uses the language prefix of the path first', () => {
    const { pathname, search } = setupTest({ pathname: '/de/aplikacja', search: '?lang=fr' });

    const language = resolveLanguage(pathname, search);

    expect(language).toBe('de');
  });

  it('falls back to the lang query parameter', () => {
    const { pathname, search } = setupTest({ search: '?osoba=jan&lang=uk' });

    const language = resolveLanguage(pathname, search);

    expect(language).toBe('uk');
  });

  it('uses Polish for an unknown language', () => {
    const { pathname, search } = setupTest({ pathname: '/xx/komputer', search: '?lang=zz' });

    const language = resolveLanguage(pathname, search);

    expect(language).toBe('pl');
  });

  it('reads the two-letter prefix for the home link', () => {
    const { pathname } = setupTest({ pathname: '/fr/aplikacja' });

    const prefix = languagePrefix(pathname);

    expect(prefix).toBe('fr');
  });

  it('turns voice off for languages without speech support', () => {
    const languages = ['pl', 'mt', 'ga'];

    const voice = languages.map((language) => hasVoice(language));

    expect(voice).toEqual([true, false, false]);
  });
});
