// server.js - minimal express API to ingest and query
import express from "express";
import bodyParser from "body-parser";
import { EmbeddingAdapter } from "./embedder.js";
import { MemoryStore } from "./vectorstore/memoryStore.js";
import { ingestDocument } from "./ingest.js";
import { retrieveAndAssemble } from "./retriever.js";

const app = express();
app.use(bodyParser.json({ limit: "5mb" }));

// Shared adapter + store (single instance for demo)
const embeddingAdapter = new EmbeddingAdapter({ dim: 1536 });
const vectorStore = new MemoryStore();

app.post("/ingest", async (req, res) => {
  const { text, source } = req.body;
  if (!text) return res.status(400).json({ error: "text required" });

  try {
    const r = await ingestDocument(text, { embeddingAdapter, vectorStore, source });
    res.json(r);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err) });
  }
});

app.post("/query", async (req, res) => {
  const { q } = req.body;
  if (!q) return res.status(400).json({ error: "q required" });
  try {
    const { contextText, selected } = await retrieveAndAssemble(q, {
      embeddingAdapter,
      vectorStore,
      topK: 10,
      tokenBudget: 1200
    });
    // NOTE: next step is to call your LLM with the contextText + q
    res.json({ contextText, selected });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err) });
  }
});

app.listen(4000, () => console.log("RAG demo server listening on :4000"));
