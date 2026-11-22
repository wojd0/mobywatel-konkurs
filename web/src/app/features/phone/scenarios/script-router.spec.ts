import { matchScriptTopic } from './script-router';

function setupTest({ text = 'Zgubiłam portfel' } = {}) {
  return { text };
}

describe('matchScriptTopic', () => {
  it('matches a topic without Polish diacritics and case', () => {
    const { text } = setupTest({ text: 'ZGUBIŁAM PORTFEL!' });

    const topic = matchScriptTopic(text);

    expect(topic).toEqual({ kind: 'portfel' });
  });

  it('shows a document when the text asks to show it', () => {
    const { text } = setupTest({ text: 'Pokaż mi prawo jazdy' });

    const topic = matchScriptTopic(text);

    expect(topic).toEqual({ kind: 'doc', doc: 'pj' });
  });

  it('prefers the PESEL topic over the wallet topic', () => {
    const { text } = setupTest({ text: 'Zastrzeż mój PESEL' });

    const topic = matchScriptTopic(text);

    expect(topic).toEqual({ kind: 'pesel' });
  });

  it('maps the suggestion texts to their scenarios', () => {
    const texts = ['Miałam stłuczkę na parkingu', 'Kupuję używane auto', 'Urodziło nam się dziecko', 'Dostałam dziwnego SMS-a', 'Pismo z Urzędu Skarbowego', 'Co mam w skrzynce?'];

    const kinds = texts.map((text) => matchScriptTopic(text).kind);

    expect(kinds).toEqual(['stluczka', 'auto', 'dziecko', 'sms', 'letter', 'todo']);
  });

  it('falls back for an unknown request', () => {
    const { text } = setupTest({ text: 'Jaka jest pogoda?' });

    const topic = matchScriptTopic(text);

    expect(topic).toEqual({ kind: 'fallback' });
  });
});
