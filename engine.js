(function (root) {
  "use strict";

  // Labeled examples form the reference set for a local 1-nearest-neighbor classifier.
  const examples = {
    quotation: [
      "include a quotation from the text",
      "cite a direct quote from the book",
      "support the claim with quoted textual evidence",
      "use the author's exact words as evidence",
    ],
    analysis: [
      "explain how a specific word in the quotation creates meaning",
      "analyze the author's word choice in the quote",
      "interpret the effect of a single word from the evidence",
      "discuss what the quoted language suggests",
    ],
    thesis: [
      "state a clear thesis in the introduction",
      "present an arguable central claim",
      "make your position clear with a thesis statement",
      "give a focused argument about the text",
    ],
    reader: [
      "explain the effect on the reader",
      "describe how the audience feels",
      "show how the passage makes readers respond emotionally",
      "identify a reader reaction to the author's choices",
    ],
    counterargument: [
      "address an opposing argument and respond to it",
      "acknowledge and rebut a counterargument",
      "consider another viewpoint and explain why you disagree",
      "respond to an objection to your position",
    ],
  };

  const stop = new Set("a an the and or in of to with for your how what from is you it by this".split(" "));
  const aliases = {
    quotes: "quote", quoted: "quote", quotation: "quote", quotations: "quote",
    citing: "cite", citations: "cite", readers: "reader", audience: "reader",
    responds: "respond", response: "respond", reaction: "respond", reactions: "respond",
    feelings: "feel", feels: "feel", feeling: "feel", "author's": "author",
    words: "word", explains: "explain", explanation: "explain",
    analysis: "analyze", analyse: "analyze", analyses: "analyze", specific: "single",
    objections: "objection", argues: "argue", arguable: "argue",
  };

  function tokens(value) {
    return new Set((value.toLowerCase().replace(/’/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) || [])
      .map(word => aliases[word] || word).filter(word => !stop.has(word)));
  }

  const reference = Object.entries(examples).flatMap(([type, labels]) =>
    labels.map(label => ({ type, words: tokens(label) })));
  const frequency = new Map();
  for (const { words } of reference) {
    for (const word of words) frequency.set(word, (frequency.get(word) || 0) + 1);
  }

  function weight(word, weighted) {
    return weighted ? Math.log((1 + reference.length) / (1 + (frequency.get(word) || 0))) + 1 : 1;
  }

  function similarity(query, sample, weighted) {
    const squaredNorm = words => [...words].reduce((sum, word) => sum + weight(word, weighted) ** 2, 0);
    const overlap = [...query].filter(word => sample.has(word));
    if (!overlap.length) return 0;
    return squaredNorm(overlap) / Math.sqrt(squaredNorm(query) * squaredNorm(sample));
  }

  function classify(criterion, weighted = true) {
    const query = tokens(criterion);
    const bestByType = new Map();
    for (const { type, words } of reference) {
      const score = similarity(query, words, weighted);
      bestByType.set(type, Math.max(score, bestByType.get(type) || 0));
    }
    const [best, next] = [...bestByType].sort((first, second) => second[1] - first[1]);
    if (best[1] < 0.25 || best[1] - next[1] < 0.07) return "unknown";
    return best[0];
  }

  const prompts = {
    quotation: "Add a short direct quotation from your source and connect it to the point you are making.",
    analysis: "Choose a word inside your quotation. Name that word in a separate sentence and explain what it suggests in context.",
    thesis: "State the position your essay will defend in one sentence near the start.",
    reader: "Name a specific reader response and explain which detail in the text causes it.",
    counterargument: "State a plausible opposing view, then explain why you still hold your position.",
    unknown: "Check this criterion manually. If it covers multiple skills, split it into one instruction per line.",
  };

  function quotedWords(sentence) {
    const quotes = sentence.matchAll(/“([^”]+)”|"([^"\n]+)"/g);
    return [...quotes].flatMap(match => [...tokens(match[1])]);
  }

  function findEvidence(type, sentences) {
    const analysisMarker = /\b(suggests?|implies?|conveys?|emphasizes?|highlights?|reveals?|evokes?|shows?|underscores?|signals?)\b/i;
    const opposing = /\b(some argue|critics argue|opponents|one objection|opposing view)\b/i;
    const rebuttal = /\b(however|yet|nevertheless|still|but|even so)\b/i;

    for (const [index, sentence] of sentences.entries()) {
      const following = sentences[index + 1];
      const words = quotedWords(sentence);
      if (type === "quotation" && words.length) return [sentence];
      if (type === "analysis" && words.length && following && analysisMarker.test(following)) {
        const namedWords = quotedWords(following);
        if (namedWords.some(word => words.includes(word))) return [sentence, following];
      }
      if (type === "thesis" && index < 3 &&
          /\b(i argue|this essay argues|my position is|should|should not|because)\b/i.test(sentence)) {
        return [sentence];
      }
      if (type === "reader" && /\b(readers?|audience)\b/i.test(sentence) &&
          /\b(feel|feels|fear|empathy|sympathy|unease|admiration|tension|hope|question|wonder|respond)\b/i.test(sentence)) {
        return [sentence];
      }
      if (type === "counterargument" && opposing.test(sentence)) {
        if (rebuttal.test(sentence)) return [sentence];
        if (following && rebuttal.test(following)) return [sentence, following];
      }
    }
    return [];
  }

  function review(rubric, draft) {
    const criteria = rubric.split(/\r?\n/).map(line => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter(Boolean);
    if (!criteria.length) throw new Error("Enter at least one rubric criterion.");
    if (!draft.trim()) throw new Error("Paste a draft before checking it.");
    if (criteria.length > 12 || criteria.some(line => line.length > 260)) {
      throw new Error("Use up to 12 criteria, with 260 characters or fewer per line.");
    }
    if (draft.length > 12000) throw new Error("Use a draft with 12,000 characters or fewer.");
    const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
    const sentences = [...segmenter.segment(draft)].map(item => item.segment.trim()).filter(Boolean);
    return criteria.map(criterion => {
      const type = classify(criterion);
      const evidence = findEvidence(type, sentences);
      const status = evidence.length ? "Evidence found" : type === "unknown" ? "Review manually" : "Needs attention";
      const action = evidence.length
        ? "Read the excerpt and confirm it fully satisfies the criterion in context."
        : prompts[type];
      return { criterion, type, status, evidence, action };
    });
  }

  const engine = { classify, review };
  if (typeof module === "object") module.exports = engine;
  else root.RubricReady = engine;
})(globalThis);
