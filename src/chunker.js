// chunker.js
// Implements Semantic boundary detection + Adaptive resizing

import crypto from "crypto";

/**
 * Simple utilities
 */
function estimateTokens(text) {
  // rough heuristic: 4 chars per token (tunable)
  return Math.ceil(text.length / 4);
}

function idFromText(text) {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 12);
}

/**
 * splitToParagraphs
 * - Splits on double-newlines, keeps code blocks together (naive)
 */
export function splitToParagraphs(rawText) {
  // preserve fenced code blocks as single paragraph
  const lines = rawText.split("\n");
  const paragraphs = [];
  let buffer = [];
  let inCode = false;

  for (let line of lines) {
    if (line.trim().startsWith("```")) {
      inCode = !inCode;
      buffer.push(line);
      if (!inCode) {
        paragraphs.push(buffer.join("\n"));
        buffer = [];
      }
      continue;
    }
    if (!inCode && line.trim() === "") {
      if (buffer.length) {
        paragraphs.push(buffer.join("\n"));
        buffer = [];
      }
      continue;
    }
    buffer.push(line);
  }
  if (buffer.length) paragraphs.push(buffer.join("\n"));
  return paragraphs.map(p => p.trim()).filter(Boolean);
}

/**
 * semanticChunking
 * - Given paragraphs and a paragraph embedding function, create semantic chunks
 * - embeddingFn(paragraph) => vector
 * - options: similarityThreshold, minTokens, maxTokens
 */
export async function semanticChunking(paragraphs, embeddingFn, options = {}) {
  const {
    similarityThreshold = 0.65,
    minTokens = 200,
    maxTokens = 1200
  } = options;

  // compute embeddings for paragraphs
  const embeddings = [];
  for (const p of paragraphs) {
    const v = await embeddingFn(p);
    embeddings.push({ text: p, vector: v, tokens: estimateTokens(p) });
  }

  // helper: cosine
  function cosine(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += (a[i] || 0) * (b[i] || 0);
      na += (a[i] || 0) ** 2;
      nb += (b[i] || 0) ** 2;
    }
    return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-8);
  }

  const chunks = [];
  let current = { text: "", tokens: 0, vectors: [], paragraphs: [] };

  for (let i = 0; i < embeddings.length; i++) {
    const p = embeddings[i];

    // if current empty, start it
    if (!current.text) {
      current.text = p.text;
      current.tokens = p.tokens;
      current.vectors = [p.vector];
      current.paragraphs = [p.text];
      continue;
    }

    // compute similarity between last paragraph and this paragraph
    const lastVec = current.vectors[current.vectors.length - 1];
    const sim = cosine(lastVec, p.vector);

    const wouldExceed = (current.tokens + p.tokens) > maxTokens;

    // Decision rules:
    // - if semantic break (sim < threshold) OR wouldExceed => close current chunk and start new
    // - else merge into current chunk
    if (sim < similarityThreshold || wouldExceed) {
      // finalize current
      chunks.push({
        id: idFromText(current.text + current.paragraphs.length),
        text: current.text,
        tokens: current.tokens,
        paragraphs: current.paragraphs
      });
      // start new
      current = { text: p.text, tokens: p.tokens, vectors: [p.vector], paragraphs: [p.text] };
    } else {
      // merge
      current.text = current.text + "\n\n" + p.text;
      current.tokens += p.tokens;
      current.vectors.push(p.vector);
      current.paragraphs.push(p.text);
    }
  }

  // push final
  if (current.text) {
    chunks.push({
      id: idFromText(current.text + current.paragraphs.length),
      text: current.text,
      tokens: current.tokens,
      paragraphs: current.paragraphs
    });
  }

  // Post-process: merge too-small chunks with neighbor
  for (let i = 0; i < chunks.length; i++) {
    if (chunks[i].tokens < minTokens) {
      if (i > 0) {
        // merge backward
        chunks[i - 1].text += "\n\n" + chunks[i].text;
        chunks[i - 1].tokens += chunks[i].tokens;
        chunks[i - 1].paragraphs = chunks[i - 1].paragraphs.concat(chunks[i].paragraphs);
        chunks.splice(i, 1);
        i--; // re-evaluate
      } else if (i + 1 < chunks.length) {
        // merge forward
        chunks[i + 1].text = chunks[i].text + "\n\n" + chunks[i + 1].text;
        chunks[i + 1].tokens += chunks[i].tokens;
        chunks[i + 1].paragraphs = chunks[i].paragraphs.concat(chunks[i + 1].paragraphs);
        chunks.splice(i, 1);
        i--;
      }
    }
  }

  return chunks;
}
