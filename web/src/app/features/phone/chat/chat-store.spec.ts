import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PhoneUi } from '../state/phone-ui';
import { ChatStore } from './chat-store';

function setupTest({ fast = true } = {}) {
  TestBed.configureTestingModule({ providers: [provideRouter([]), PhoneUi, ChatStore] });
  const view = TestBed.inject(DOCUMENT).defaultView;
  if (view) {
    view.FAST = fast;
  }
  return { chat: TestBed.inject(ChatStore) };
}

describe('ChatStore', () => {
  afterEach(() => {
    const view = TestBed.inject(DOCUMENT).defaultView;
    if (view) {
      view.FAST = undefined;
    }
  });

  it('names a conversation after the first user message', () => {
    const { chat } = setupTest();

    chat.addUser('Zgubiłam portfel');
    const history = chat.history();

    expect(history.length).toBe(1);
    expect(history[0].title).toBe('Zgubiłam portfel');
    expect(history[0].icon).toBe('shield');
  });

  it('keeps the empty conversation when a new one is requested', () => {
    const { chat } = setupTest();

    const next = chat.newConversation();
    const items = chat.visible().items();

    expect(next).toBeNull();
    expect(items.map((item) => item.kind)).toEqual(['empty']);
  });

  it('adds the bot answer after the typing indicator', async () => {
    const { chat } = setupTest();

    await chat.say('Gotowe <b>teraz</b>.');
    const items = chat.visible().items();
    const last = chat.history();

    expect(items.map((item) => item.kind)).toEqual(['bot']);
    expect(chat.inflight()).toBe(1);
    expect(last.length).toBe(0);
  });

  it('runs the chip action and shows the chosen label as a user message', async () => {
    const { chat } = setupTest();
    const go = vi.fn();
    chat.chips([{ label: 'Tak', go }]);
    const chips = chat.visible().items()[0];

    if (chips.kind === 'chips') {
      chat.chooseChip(chips, chips.options[0]);
    }
    await chat.idle();
    const kinds = chat.visible().items().map((item) => item.kind);

    expect(go).toHaveBeenCalledTimes(1);
    expect(kinds).toEqual(['user']);
  });

  it('confirms only the selected options of a multi choice in their original order', async () => {
    const { chat } = setupTest();
    const next = vi.fn();
    chat.multi(['A', 'B', 'C'], next);
    const multi = chat.visible().items()[0];

    if (multi.kind === 'multi') {
      chat.toggleMulti(multi, 'C');
      chat.toggleMulti(multi, 'A');
      chat.confirmMulti(multi);
    }
    await chat.idle();

    expect(next).toHaveBeenCalledWith(['A', 'C']);
  });
});
