// metadata.js
// Generate title/summary/keywords for a chunk using an LLM.
// This file provides interface functions that call your chosen LLM.
// For demo, lightweight rule-based fallback is used.

export async function summarizeChunk(chunkText, llmClient = null) {
  // Replace this with a real LLM summarizer call.
  // Example prompt: "Write a 1-sentence summary for the following text..."
  // For demo, just take the first sentence.
  const firstLine = chunkText.split("\n")[0];
  const sentence = firstLine.split(".")[0];
  return sentence.length < 200 ? sentence : sentence.slice(0, 200);
}

export async function extractTitle(chunkText, llmClient = null) {
  // naive: first heading or first 6 words
  const headingMatch = chunkText.match(/^#+\s*(.+)/m);
  if (headingMatch) return headingMatch[1].trim();
  const words = chunkText.split(/\s+/).slice(0, 6).join(" ");
  return words + (words.length ? "…" : "");
}

export async function extractKeywords(chunkText, max = 8) {
  // naive keyword extraction: top frequent words excluding stopwords
  const stop = new Set(["the","and","is","to","a","of","in","for","with","on","that","this","it"]);
  const words = chunkText.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
  const freq = {};
  for (const w of words) if (!stop.has(w)) freq[w] = (freq[w]||0)+1;
  return Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,max).map(x=>x[0]);
}
