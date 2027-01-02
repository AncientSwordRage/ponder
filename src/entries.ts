// Specify that the cards must be an integer (TODO, see if binaries works)
export const getInts = (variablesEntries: VariableEntry[]) => Object.fromEntries(
  variablesEntries.map(([cardName]) => [cardName, 1]),
);

// Use the variables entries, to get the categories. Specify we need to optimize them TO THE MAX
// NB. Only considers categories form the first row/variable
export const getOptimize = (variablesEntries: VariableEntry[]) => Object.fromEntries(
  Object.keys(variablesEntries[0][1]).map((categories) => [categories, 'max']),
);

export const getVariables = (variablesEntries: VariableEntry[]) => Object.fromEntries(
  variablesEntries.map(([cardName, data]) => [cardName, { ...data, [cardName]: 1, cards: 1 }]),
);
