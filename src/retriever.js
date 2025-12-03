// retriever.js
// Given a query, fetch nearest chunks and return assembled context
export async function retrieveAndAssemble(query, opts = {}) {
  const { embeddingAdapter, vectorStore, topK = 6, reranker = null } = opts;

  const qVec = await embeddingAdapter.getEmbedding(query);
  const results = await vectorStore.query({ vector: qVec, topK });

  // optional reranking step (if you have a cross-encoder/ranker)
  let ranked = results;
  if (reranker && typeof reranker === "function") {
    ranked = await reranker(query, results);
  }

  // assemble context: join top results until token budget reached
  const tokenBudget = opts.tokenBudget || 1500;
  let used = 0;
  const selected = [];
  for (const r of ranked) {
    if (!r.metadata) continue;
    const tokens = r.metadata.tokens || 200;
    if (used + tokens > tokenBudget) break;
    used += tokens;
    selected.push({ id: r.id, score: r.score, metadata: r.metadata });
  }

  const contextText = selected.map(s => `---\nTitle: ${s.metadata.title}\nSummary: ${s.metadata.summary}\n\n${s.metadata.rawText}`).join("\n\n");
  return { contextText, selected, usedTokens: used };
}
