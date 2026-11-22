import { findVehicle, silhouetteSvg, vehicleColor } from './sylwetki';

function setupTest({ model = 'VW Golf IV 1.4', color = 'czarny' } = {}) {
  return { model, color };
}

describe('vehicle silhouettes', () => {
  it('maps a register model name with an alias to the longest known model', () => {
    const { model } = setupTest();

    const shape = findVehicle(model);

    expect(shape.klucz).toBe('volkswagen golf iv');
    expect(shape.typ).toBe('hatch');
  });

  it('guesses the body type of an unknown model from its name', () => {
    const { model } = setupTest({ model: 'Nieznana Marka Kombi' });

    const shape = findVehicle(model);

    expect(shape.klucz).toBeNull();
    expect(shape.typ).toBe('kombi');
  });

  it('maps a register colour name to a paint colour', () => {
    const colors = ['srebrny', 'Granatowy metalik', '#123456', 'nieznany'];

    const values = colors.map((color) => vehicleColor(color));

    expect(values).toEqual(['#b8bdc5', '#1e3462', '#123456', '#9aa1ab']);
  });

  it('draws a labelled svg with unique gradient ids', () => {
    const { model, color } = setupTest();

    const first = silhouetteSvg(model, color, { label: 'Golf "IV"' });
    const second = silhouetteSvg(model, color);

    expect(first).toContain('aria-label="Golf IV"');
    expect(first.match(/id="(sy\d+)b"/)?.[1]).not.toBe(second.match(/id="(sy\d+)b"/)?.[1]);
  });
});
