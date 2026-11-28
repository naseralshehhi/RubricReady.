const assert = require("node:assert/strict");
const { test } = require("node:test");
const { classify, review } = require("../engine");
const sample = require("../samples");

const found = "Evidence found";
const gap = "Needs attention";
const manual = "Review manually";
const statuses = items => items.map(item => item.status);

const argumentRubric = "Give a clear thesis early.\nExplain how an objection can be rebutted.";
const argumentDraft = "Schools should offer later start times because sleep helps students concentrate. Some argue a later start makes transport harder. However, districts can adapt bus schedules across nearby schools.";
const extraRubric = "\nUse the writer’s actual words as evidence.\nAlphabetize the bibliography.";
const harderDraft = sample.draft.replace(" This makes", sample.revision + " This makes")
  + " Some essays explain what a word suggests without quoting it.";

test("R2 ordinary sample flags missing word analysis", () => {
  const result = review(sample.rubric, sample.draft);
  assert.deepEqual(statuses(result), [found, gap, found]);
  assert.match(result[0].evidence[0], /He held the line/);
});

test("R2 ordinary policy essay finds thesis and opposing view with rebuttal", () => {
  const result = review(argumentRubric, argumentDraft);
  assert.deepEqual(statuses(result), [found, found]);
  assert.equal(result[1].evidence.length, 2);
});

test("R2 repeat on identical inputs yields identical output", () => {
  assert.deepEqual(review(sample.rubric, sample.draft), review(sample.rubric, sample.draft));
});

test("R2 more demanding mixed rubric links evidence and abstains on bibliography", () => {
  const result = review(sample.rubric + extraRubric, harderDraft);
  assert.deepEqual(statuses(result), [found, found, found, found, manual]);
  assert.equal(result[1].evidence.length, 2);
});

test("Evidence must be exact draft text and analysis must name a quoted word", () => {
  const draft = sample.draft.replace(" This makes", sample.revision + " This makes");
  for (const item of review(sample.rubric, draft)) {
    for (const sentence of item.evidence) assert.ok(draft.includes(sentence));
  }
  const mismatched = draft.replace("word “held”", "word “ran”");
  assert.equal(review(sample.rubric, mismatched)[1].status, gap);
});

test("R3 empty draft and excessive rubric length have distinct messages", () => {
  assert.throws(() => review(sample.rubric, " "), /Paste a draft/);
  assert.throws(() => review("a".repeat(261), sample.draft), /260 characters/);
});

const probes = [
  ["Use quoted evidence from the book", "quotation"],
  ["Describe the emotional effect on readers", "reader"],
  ["Explain what a word in the quote implies", "analysis"],
  ["Mention an opposing view and respond", "counterargument"],
  ["Give a clear thesis early", "thesis"],
  ["Alphabetize the bibliography", "unknown"],
  ["Explain how a quoted word affects the reader", "unknown"],
  ["Respond to a different viewpoint", "counterargument"],
  ["Use the writer’s actual words as evidence", "quotation"],
  ["Make your central position clear", "thesis"],
  ["Explain how an objection can be rebutted", "counterargument"],
  ["Address a counterargument about the text", "counterargument"],
];

test("A1–A3 compare local weighted and unweighted classifier on labeled probes", () => {
  const rows = probes.map(([criterion, expected]) => ({
    criterion, expected,
    weighted: classify(criterion),
    unweighted: classify(criterion, false),
  }));
  const weightedCorrect = rows.filter(row => row.weighted === row.expected).length;
  const unweightedCorrect = rows.filter(row => row.unweighted === row.expected).length;
  console.table(rows);
  console.log(`Weighted: ${weightedCorrect}/${rows.length}; unweighted: ${unweightedCorrect}/${rows.length}`);
  assert.equal(weightedCorrect, 10);
  assert.equal(unweightedCorrect, 9);
});
