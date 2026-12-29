/** Results of the CALIBRATE run in calibrate.test.ts. Update them when the model changes. */
export const LIFTERS_PER_CASE = 200;

export interface CalibrationRow {
  label: string;
  /** All numbers are percentages. Null where the question does not apply. */
  anyClear: number;
  anyHint: number;
  restFound: number | null;
  setsFound: number | null;
  wrong: number | null;
  covered: number | null;
}

export const CALIBRATION: CalibrationRow[] = [
  {
    label: "Nothing mattered, two years of training",
    anyClear: 4,
    anyHint: 34,
    restFound: null,
    setsFound: null,
    wrong: null,
    covered: null,
  },
  {
    label:
      "Mild effects, two years: 1.5% stronger when rested, 1.5% a month lost above 14 sets",
    anyClear: 92.5,
    anyHint: 47.5,
    restFound: 92.5,
    setsFound: 7,
    wrong: 6.1,
    covered: 91.5,
  },
  {
    label: "Strong effects, two years: 3% and 3% a month",
    anyClear: 100,
    anyHint: 41,
    restFound: 100,
    setsFound: 55,
    wrong: 10.1,
    covered: 88.4,
  },
  {
    label: "Strong effects, one year",
    anyClear: 98,
    anyHint: 38.5,
    restFound: 97.5,
    setsFound: 16.5,
    wrong: 16.2,
    covered: 83.8,
  },
];
