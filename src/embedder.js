// embedder.js
// Provider-agnostic embedding adapter.
// Implement getEmbedding(text) to call your provider (OpenAI, Cohere, etc).
// For demo, a simple random vector (not useful for production). Replace with real provider.

import crypto from "crypto";

export class EmbeddingAdapter {
  constructor(opts = {}) {
    this.dim = opts.dim || 1536;
    // If using an actual API, store keys here via process.env
  }

  // Demo stub: deterministic pseudo-random vector (for local testing)
  async getEmbedding(text) {
    // In production, call your provider, e.g. OpenAI embeddings API.
    const seed = crypto.createHash("sha256").update(text).digest();
    const vec = new Array(this.dim).fill(0).map((_, i) => (seed[i % seed.length] / 255));
    return vec;
  }
}
