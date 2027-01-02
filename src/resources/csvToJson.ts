import csv from 'csvtojson';

type RecordWithHeaders<H extends string[]> = (Record<string, string> & Record<H[number], string>)[];

const CSVToJSON = async <H extends string[]>(
  strData: string,
): Promise<RecordWithHeaders<H>> => {
  const output = await csv().fromString(strData);
  return output;
};
export default CSVToJSON;
