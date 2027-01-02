import { getCardFormatConstraints, getDeckSizeConstraints } from './constraints.js';

describe('constraints.js', () => {
  it('factors in deck size and land count', () => {
    const [deckSize, landCount] = [10, 5];
    expect(getDeckSizeConstraints(deckSize, landCount)).toEqual(['cards', { equal: 5 }]);
  });
  it('factors in maximum number of the same card', () => {
    const [variablesEntries, maxCardCount] = [
      [['Foo', { some: 'junk' }], ['Bar', { other: 'junk' }]],
      13,
    ] as [VariableEntry[], number];
    const cardFormatConstraints = getCardFormatConstraints(variablesEntries, maxCardCount);
    expect(cardFormatConstraints).toEqual([
      ['Foo', { max: 13 }],
      ['Bar', { max: 13 }],
    ]);
  });
});
