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

  it('routes blood donor requests and document display', () => {
    const inputs = [
      'Kiedy mogę znowu oddać krew?',
      'Umów mnie na oddanie osocza w Wodzisławiu',
      'Potrzebuję zaświadczenia do PIT za krew',
      'Wydaj cyfrową legitymację ZHDK i pokaż leki ZK',
      'Chcę wnioskować o odznakę ZHDK III stopnia',
      'Pokaż legitymację HDK',
      'Pokaż mDawca Krwi',
    ];

    const topics = inputs.map((text) => matchScriptTopic(text));

    expect(topics).toEqual([
      { kind: 'bloodWhen' },
      { kind: 'bloodBook' },
      { kind: 'bloodCert' },
      { kind: 'bloodZhdk' },
      { kind: 'bloodZhdk' },
      { kind: 'doc', doc: 'hdk' },
      { kind: 'doc', doc: 'hdk' },
    ]);
  });
});
