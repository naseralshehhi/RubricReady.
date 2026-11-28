# RubricReady

RubricReady helps students turn an English writing rubric into an evidence-linked revision checklist. Paste criteria and a draft, then see the relevant excerpts and one next step per criterion.

## Run locally

1. Download or clone this repository and extract it if needed.
2. Open `index.html` in a current Chrome, Edge, Firefox, or Safari browser with JavaScript enabled and `Intl.Segmenter` available.
3. Select **Load sample**, then **Check Draft**, or paste your own text. Use one English writing criterion per line.
4. Edit the draft and select **Check Draft** again. The rubric stays in place.

The app takes up to 12 criteria of 260 characters each and a draft up to 12,000 characters. It uses standard browser APIs and has no app dependencies, accounts, server, or API keys. Inputs stay in tab memory and disappear on reload or close. The included sample is fictional and contains no student or teacher personal data.

## How it works

- **Criterion classification.** A local one-nearest-neighbor text classifier compares each criterion to 20 labeled example phrases. Its five supported families are direct quotation, word-choice analysis, thesis, reader response, and counterargument. Inverse document frequency weighting reduces the influence of common rubric words. If the best match is weak or too close to the second-best class, the app asks for manual review.
- **Evidence finding.** Deterministic rules search the draft for structural cues appropriate to the predicted class. The word-choice check looks for a quoted word repeated in quotation marks in the immediately following interpretive sentence. The UI displays exact excerpts. It produces no grades or generated quotations.
- **Uncertainty.** A candidate excerpt is a prompt to reread. The app cannot verify quotations against the original source, assess argument quality, or reliably understand every paraphrase. Single-word mentions should use straight or curly double quotation marks for this version's analysis check.

## Verify the implementation

The app itself needs only a browser. To reproduce the automated evidence, run this with Node.js 20 or later:

```sh
node --test tests/*.test.js
```

| Check | Expected | Observed |
| --- | --- | --- |
| R2, literary sample | Find the quotation and reader response. Flag the missing word analysis. | Two candidate excerpts and one gap. |
| R2, policy essay | Find the thesis and the opposing view with a response. | Both found. The latter includes two draft sentences. |
| R2, repeat | Identical input should yield identical entries and excerpts. | Deep equality passed. |
| R2, mixed rubric | Link adjacent quotation and analysis, recognize paraphrased quotation criteria, and refer bibliography formatting for manual review. | Four evidence entries and one manual review. Word analysis returned two exact excerpts. |
| R3, missing draft | Show a specific correction and keep the last checklist. | Passed in the event-handler test. |
| R3, too-long criterion | Explain the 260-character limit and keep the last checklist. | Passed in the event-handler test. |
| A2, evidence link | A named quoted word should link to the source sentence. An unrelated named word should leave a gap. | All evidence matched exact draft substrings. Replacing “held” with “ran” triggered the gap. |

The weighted classifier matched **10 of 12** expected labels on a small development probe set. The unweighted variant matched **9 of 12**. The weighted model requested manual review for a combined quotation-and-reader criterion and picked up an objection/rebuttal paraphrase. It also sent one valid opposing-view paraphrase for manual review and misclassified one counterargument criterion as thesis. The probe set was authored for this project, so these numbers characterize the examples only.

## Development and AI disclosure

RubricReady was created from scratch during the Global AI Builder’s Challenge build window. ChatGPT/Codex assisted with the interface, classifier, tests, and documentation. The app uses its bundled example-based classifier at runtime and does not contact ChatGPT. Setup uses browser APIs and Node.js for test reproduction. No sponsor tool, third-party model, external asset, or pre-existing app is bundled.

Automated verification covers the model, evidence rules, and UI event handlers using a lightweight test document. A participant can verify the quoted-word behavior with the walkthrough in the submission guide and describe only what they personally observed.
