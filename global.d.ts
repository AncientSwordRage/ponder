type PickByValue<T, V> = Pick<T, { [K in keyof T]: T[K] extends V ? K : never }[keyof T]>
type Entries<T> = {
    [K in keyof T]: [keyof PickByValue<T, T[K]>, T[K]]
}[keyof T][];

type JsonRow = Record<string, string> & {
  'Card Name': string;
};
type JsonData = JsonRow[];

type VariableEntry = [string, Omit<JsonRow, 'Card Name'>];

