"use strict";

const form = document.querySelector("#review");
const rubric = document.querySelector("#rubric");
const draft = document.querySelector("#draft");
const results = document.querySelector("#results");
const cards = document.querySelector("#cards");
const summary = document.querySelector("#summary");
const error = document.querySelector("#error");
const notice = document.querySelector("#notice");

function element(tag, content, className) {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
}

function markEdited() {
  error.hidden = true;
  notice.textContent = results.hidden ? "" : "Inputs changed. Check your draft again to update the checklist below.";
}

document.querySelector("#sample").addEventListener("click", () => {
  if ((rubric.value.trim() || draft.value.trim()) &&
      !window.confirm("Replace the current inputs with the sample?")) return;
  rubric.value = RubricSamples.rubric;
  draft.value = RubricSamples.draft;
  markEdited();
  notice.textContent = results.hidden
    ? "Sample loaded. Select Check Draft to see the checklist."
    : "Sample loaded. Check your draft again to update the checklist below.";
});

form.addEventListener("input", markEdited);
form.addEventListener("submit", event => {
  event.preventDefault();
  try {
    const review = RubricReady.review(rubric.value, draft.value);
    const found = review.filter(item => item.evidence.length).length;
    summary.textContent = `${found} of ${review.length} criteria with candidate evidence`;
    const statusClass = {
      "Evidence found": "found",
      "Review manually": "manual",
      "Needs attention": "attention",
    };
    const entries = review.map(item => {
      const card = element("article", "", "card");
      const heading = element("div", "", "card-heading");
      heading.append(element("h3", item.criterion), element("span", item.status, "status " + statusClass[item.status]));
      card.append(heading);
      for (const quote of item.evidence) card.append(element("blockquote", quote));
      card.append(element("p", item.action));
      return card;
    });
    cards.replaceChildren(...entries);
    error.hidden = true;
    results.hidden = false;
    notice.textContent = "Checklist updated. " + summary.textContent + ".";
  } catch (failure) {
    error.textContent = failure.message + (results.hidden ? "" : " Your last checklist is still shown below.");
    error.hidden = false;
  }
});
