// ingest.js
import { splitToParagraphs, semanticChunking } from "./chunker.js";
import { EmbeddingAdapter } from "./embedder.js";
import { MemoryStore } from "./vectorstore/memoryStore.js";
import { summarizeChunk, extractTitle, extractKeywords } from "./metadata.js";

/**
 * ingestDocument
 * - rawText: string
 * - opts: {embeddingAdapter, vectorStore, chunkOptions}
 */
export async function ingestDocument(rawText, opts = {}) {
  const embeddingAdapter = opts.embeddingAdapter || new EmbeddingAdapter();
  const vectorStore = opts.vectorStore || new MemoryStore();
  const chunkOptions = opts.chunkOptions || {};

  // Step 1: split to paragraphs
  const paragraphs = splitToParagraphs(rawText);

  // Step 2: semantic chunking (requires embedding function)
  const embeddingFn = async (text) => await embeddingAdapter.getEmbedding(text);

  const chunks = await semanticChunking(paragraphs, embeddingFn, chunkOptions);

  // Step 3: For each chunk, compute final embedding (we embed the whole chunk)
  const itemsToUpsert = [];
  for (const c of chunks) {
    const emb = await embeddingAdapter.getEmbedding(c.text);
    const title = await extractTitle(c.text);
    const summary = await summarizeChunk(c.text);
    const keywords = await extractKeywords(c.text);

    const metadata = {
      title,
      summary,
      keywords,
      tokens: c.tokens,
      paragraphsCount: c.paragraphs.length,
      source: opts.source || "unknown",
      rawText: c.text // optional: store raw chunk (or keep external pointer)
    };

    itemsToUpsert.push({
      id: c.id,
      vector: emb,
      metadata
    });
  }

  const res = await vectorStore.upsert(itemsToUpsert);
  return { chunksProcessed: chunks.length, upsertResult: res, chunks: chunks.map(ch => ({id: ch.id, tokens: ch.tokens})) };
}
