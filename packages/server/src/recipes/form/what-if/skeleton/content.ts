// Every word and number the what-if skeleton shows. Replace this file whole with your subject's, keeping the shape.
export const CONTENT = {
  title: "When will you reach your goal?",
  intro: "Set your own numbers. The date and the curve move as you change them.",
  inputs: [
    { id: "goal", label: "Goal", unit: "$", step: 500, min: 500, max: 50000, value: 8000 },
    { id: "saved", label: "Saved so far", unit: "$", step: 250, min: 0, max: 50000, value: 1500 },
    { id: "monthly", label: "Saved each month", unit: "$", step: 50, min: 50, max: 5000, value: 400 },
  ],
  result: { label: "months to go", none: "Already there" },
  assumption: "Assumes the same amount every month and no interest.",
};
