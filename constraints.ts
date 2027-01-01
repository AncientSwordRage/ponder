export type ConstraintType = [string, Record<string, string>];

/**
 * Create the constraints based on decksize, accouting for number of lands
 * @param deckSize
 * @param landCount
 */

export const getDeckSizeConstraints = (deckSize: number, landCount: number) => ['cards', { equal: deckSize - landCount }];


/**
 * Create the base constraints on the cards, i.e. singleton or otherwise
 *
 * Input: [['foo', {'some':'junk'}]], 13
 *
 * Output:
 * [
 *  [cardName, { max: 1 }],
 *  [cardName, { max: 1 }]
 * ]
 *
 * @param variablesEntries
 * @param maxCardCount
 */
export const getCardFormatConstraints = (variablesEntries: ConstraintType[], maxCardCount: number) => variablesEntries.filter(
  ([cardName]) => Boolean(cardName),
).map(
  ([cardName]) => [cardName, { max: maxCardCount }],
);

