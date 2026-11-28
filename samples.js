(function (root) {
  const samples = {
    rubric: "Include a direct quotation from the text.\nAnalyze the author's choice of a single word in the quotation.\nExplain the effect on the reader.",
    draft: "The fisherman keeps going even when he is exhausted. The narrator says, “He held the line despite the pain.” This makes the reader feel admiration for his persistence.",
    revision: " The word “held” suggests that his determination is an active choice, even while his body is telling him to stop.",
  };
  if (typeof module === "object") module.exports = samples;
  else root.RubricSamples = samples;
})(globalThis);
