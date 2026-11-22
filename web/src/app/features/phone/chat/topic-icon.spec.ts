import { conversationTitle, topicIcon } from './topic-icon';

function setupTest({ texts = ['Zgubiłem portfel', 'Kiedy kończy się OC?', 'Urodziło się dziecko', 'Ile mam punktów karnych?', 'Hej'] } = {}) {
  return { texts };
}

describe('topicIcon', () => {
  it('picks the icon of the first matching topic', () => {
    const { texts } = setupTest();

    const icons = texts.map((text) => topicIcon(text));

    expect(icons).toEqual(['shield', 'car', 'baby', 'clock', 'doc']);
  });

  it('names a photo conversation with a readable prefix', () => {
    const text = '📷 zdjęcie dowodu rejestracyjnego';

    const title = conversationTitle(text);

    expect(title).toBe('Zdjęcie: zdjęcie dowodu rejestracyjnego');
  });
});
