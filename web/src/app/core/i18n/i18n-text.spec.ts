import { fillTemplate, isTranslatable, toTemplate, translateText } from './i18n-text';

function setupTest({ dictionary = { 'Za {0} dni, {1}': 'In {0} days, {1}' } as Record<string, string> } = {}) {
  return { dictionary };
}

describe('i18n text templates', () => {
  it('replaces numbers, dates and times with numbered placeholders', () => {
    const text = 'Za 11 dni, 29.10 o 9:00';

    const [template, numbers] = toTemplate(text);

    expect(template).toBe('Za {0} dni, {1} o {2}');
    expect(numbers).toEqual(['11', '29.10', '9:00']);
  });

  it('puts the numbers back into a translated template', () => {
    const numbers = ['16', '03.11'];

    const filled = fillTemplate('In {0} days, {1}', numbers);

    expect(filled).toBe('In 16 days, 03.11');
  });

  it('keeps a placeholder that has no number', () => {
    const numbers = ['1'];

    const filled = fillTemplate('{0} of {1}', numbers);

    expect(filled).toBe('1 of {1}');
  });

  it('translates a text with numbers through the shared template', () => {
    const { dictionary } = setupTest();

    const translated = translateText('Za 16 dni, 03.11', dictionary);

    expect(translated).toBe('In 16 days, 03.11');
  });

  it('returns null for a text without a dictionary entry', () => {
    const { dictionary } = setupTest({ dictionary: {} });

    const translated = translateText('Dokumenty', dictionary);

    expect(translated).toBeNull();
  });

  it('accepts Polish words and known abbreviations only', () => {
    const samples = ['Dokumenty', 'PESEL', 'WX 4521K', '12:30', 'x'.repeat(701)];

    const flags = samples.map((sample) => isTranslatable(sample));

    expect(flags).toEqual([true, true, false, false, false]);
  });
});
