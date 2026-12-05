/** Variable dictionary for exports (sheet "Dictionary" in XLSX and docs/DATA_DICTIONARY.md). */
export interface DictionaryEntry {
  pattern: string;
  description: string;
  values: string;
}

export const EXPORT_DICTIONARY: DictionaryEntry[] = [
  { pattern: 'ID', description: 'Id of the first submission of the participant (single-activity export only)', values: 'UUID (legacy: MongoDB ObjectId)' },
  { pattern: 'Activity Name', description: 'Name of the activity', values: 'text' },
  { pattern: 'Identifier', description: 'Participant code (first 2 letters of name + first 2 of surname), lower case', values: '4 characters' },
  { pattern: 'Language', description: 'Language used to answer the questionnaire', values: 'en, es, fr, it, pt, hr, pl, ru, ar' },
  { pattern: 'Gender', description: 'Gender declared by the participant', values: 'male, female, nonbinary' },
  { pattern: 'Birth Country / Father\'s… / Mother\'s… / Mother\'s Tongue', description: 'Free text, lower-cased', values: 'text' },
  { pattern: 'Birth Date', description: 'Birth date of the participant', values: 'YYYY-MM-DD (v1: ISO timestamp, see D-07)' },
  { pattern: '{Pre|Post}[_s]_Submission', description: 'Submission timestamp of the GES questionnaire (session s if sessions > 1)', values: 'ISO 8601 UTC' },
  { pattern: '{Pre|Post}[_s]_Difficulty', description: 'Perceived difficulty of the questionnaire', values: '0 really easy … 4 really hard' },
  { pattern: '{Pre|Post}[_s]_{Joy|Rej|Sad|Ang|Fea}', description: 'GES emotion intensity', values: '1 … 7 (0 = missing)' },
  { pattern: '{Pre|Post}[_s]_Observations', description: 'GES observations (reason for the most intense emotion)', values: 'text' },
  { pattern: '{Pre|Post}_G[_s]_POEM', description: 'GES positive emotion = Joy', values: '1 … 7' },
  { pattern: '{Pre|Post}_G[_s]_NEEM', description: 'GES negative emotion = (Rej+Sad+Ang+Fea)/4', values: '1 … 7' },
  { pattern: '{Pre|Post}_CATCH_i', description: 'CATCH item i (1..19), coded 1..5 (stored 0..4 + 1)', values: '1 … 5' },
  { pattern: '{Pre|Post}_F1_C_POINAT', description: 'CATCH positive attitudes = sum items 7, 9, 12, 14', values: '4 … 20' },
  { pattern: '{Pre|Post}_F2_C_NEINAT', description: 'CATCH negative attitudes = sum items 2, 6, 10, 15, 17', values: '5 … 25' },
  { pattern: '{Pre|Post}_F3_C_SOCO', description: 'CATCH social cognition = sum items 1, 3, 11, 13, 16, 18', values: '6 … 30' },
  { pattern: '{Pre|Post}_F4_C_BEHE', description: 'CATCH helping behaviour = sum items 4, 5, 8, 19', values: '4 … 20' },
  { pattern: '{Pre|Post}_NATGEN_i', description: 'NATGEN item i (1..15), coded 1..5', values: '1 … 5' },
  { pattern: '{Pre|Post}_F1_N_SEBE', description: 'NATGEN sexist beliefs = items 5+7+9+11+(6−13)', values: '5 … 25' },
  { pattern: '{Pre|Post}_F2_N_SEEM', description: 'NATGEN physical differences = items 1+3+6+8+14', values: '5 … 25' },
  { pattern: '{Pre|Post}_F3_N_EGAT', description: 'NATGEN equal opportunities = items 2+4+10+(6−12)+(6−15)', values: '5 … 25' },
  { pattern: '{Pre|Post}_{C|N}_Submission / _Difficulty', description: 'Only in the "unambiguous" layout: CATCH (C) / NATGEN (N) submission and difficulty', values: 'as above' },
];
