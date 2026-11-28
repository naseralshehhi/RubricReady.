const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const { test } = require("node:test");
const samples = require("../samples");
const engine = require("../engine");

class TestElement {
  constructor(tag) {
    this.tag = tag;
    this.value = "";
    this.hidden = false;
    this.textContent = "";
    this.children = [];
    this.events = new Map();
  }

  append(...children) {
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.children = children;
  }

  addEventListener(type, listener) {
    this.events.set(type, listener);
  }

  dispatch(type) {
    this.events.get(type)({ preventDefault() {} });
  }
}

test("Browser event handlers run sample, draft revision, failure, and recovery against the actual HTML IDs", () => {
  const html = readFileSync(join(__dirname, "../index.html"), "utf8");
  const nodes = new Map([...html.matchAll(/<([a-z]+)[^>]* id="([^"]+)"[^>]*>/g)].map(match => {
    const node = new TestElement(match[1]);
    node.hidden = /\shidden(?:\s|>)/.test(match[0]);
    return ["#" + match[2], node];
  }));
  const get = id => nodes.get("#" + id);
  let confirmReplace = false;
  const app = readFileSync(join(__dirname, "../app.js"), "utf8");
  runInNewContext(app, {
    RubricReady: engine,
    RubricSamples: samples,
    window: { confirm: () => confirmReplace },
    document: {
      querySelector: selector => nodes.get(selector),
      createElement: tag => new TestElement(tag),
    },
  });
  const submit = () => get("review").dispatch("submit");
  get("sample").dispatch("click");
  submit();
  assert.equal(get("results").hidden, false);
  assert.equal(get("summary").textContent, "2 of 3 criteria with candidate evidence");
  get("draft").value = samples.draft.replace(" This makes", samples.revision + " This makes");
  get("review").dispatch("input");
  assert.match(get("notice").textContent, /Inputs changed/);
  submit();
  assert.equal(get("summary").textContent, "3 of 3 criteria with candidate evidence");
  const priorCards = get("cards").children;
  get("draft").value = "";
  submit();
  assert.match(get("error").textContent, /Paste a draft.*last checklist/);
  assert.equal(get("cards").children, priorCards);
  get("draft").value = samples.draft;
  get("rubric").value = "x".repeat(261);
  submit();
  assert.match(get("error").textContent, /260 characters.*last checklist/);
  assert.equal(get("cards").children, priorCards);
  get("sample").dispatch("click");
  assert.equal(get("rubric").value.length, 261);
  confirmReplace = true;
  get("sample").dispatch("click");
  submit();
  assert.equal(get("error").hidden, true);
  assert.equal(get("summary").textContent, "2 of 3 criteria with candidate evidence");
});
