import { PhoneMeasure, computeGeometry } from './phone-geometry';

function setupTest(measure: Partial<PhoneMeasure> = {}) {
  return { measure: { height: 844, width: 390, framed: true, safeTop: 0, composer: 84, reminders: 66, ...measure } };
}

describe('computeGeometry', () => {
  it('places the header below the status bar of the framed phone', () => {
    const { measure } = setupTest();

    const geometry = computeGeometry(measure, false, 'stos', 4);

    expect(geometry.top).toBe(50);
    expect(geometry.stackWrapTop).toBe(112);
    expect(geometry.historyTop).toBe(102);
  });

  it('fans out the stack and keeps the first document on top', () => {
    const { measure } = setupTest();

    const geometry = computeGeometry(measure, false, 'stos', 4);

    expect(geometry.cards.map((card) => card.zIndex)).toEqual([1, 2, 3, 4]);
    expect(geometry.cards[0].top).toBe(0);
    expect(geometry.cards[3].top).toBeGreaterThan(geometry.cards[2].top);
  });

  it('folds the stack into a pocket while chatting', () => {
    const { measure } = setupTest();

    const geometry = computeGeometry(measure, true, 'stos', 4);

    expect(geometry.stackWrapHeight).toBe(78);
    expect(geometry.stackWrapOverflow).toBe('hidden');
    expect(geometry.cards[3].transform).toBe('scale(0.975)');
    expect(geometry.chatTop).toBe(102);
  });

  it('uses the small top margin without the phone frame', () => {
    const { measure } = setupTest({ framed: false });

    const geometry = computeGeometry(measure, false, 'stos', 4);

    expect(geometry.top).toBe(6);
  });

  it('sizes four list rows into the free space', () => {
    const { measure } = setupTest();

    const geometry = computeGeometry(measure, false, 'lista', 4);
    const variant = geometry.alt.variant;

    expect(variant?.kind).toBe('lista');
    expect(geometry.alt.height).toBe(4 * (variant?.kind === 'lista' ? variant.rowHeight : 0) + 24);
  });

  it('sizes five documents across list and grid variants', () => {
    const { measure } = setupTest();

    const listGeometry = computeGeometry(measure, false, 'lista', 5);
    const gridGeometry = computeGeometry(measure, false, 'siatka', 5);
    const listVariant = listGeometry.alt.variant;
    const gridVariant = gridGeometry.alt.variant;

    expect(listVariant?.kind).toBe('lista');
    expect(listGeometry.alt.height).toBe(5 * (listVariant?.kind === 'lista' ? listVariant.rowHeight : 0) + 32);
    expect(gridVariant?.kind).toBe('siatka');
    expect(gridGeometry.alt.height).toBeGreaterThan(0);
  });
});
