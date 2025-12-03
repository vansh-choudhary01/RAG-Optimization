# 🧠 RAG-Optimization

**Semantic + Adaptive Chunking 2.0 RAG Pipeline (Node.js)**

RAG-Optimization is a modular Retrieval-Augmented Generation system that implements **Chunking 2.0 (Semantic + Adaptive)** to dramatically improve retrieval accuracy, chunk quality, and LLM output reliability.

This project demonstrates a full end-to-end RAG pipeline:

* Document ingestion
* Semantic boundary detection
* Adaptive chunk sizing
* Metadata enrichment
* Embedding + vector indexing
* Query retrieval + context assembly

Everything is written in **Node.js**, fully customizable, and production-oriented.

---

## 🚀 Features

### ✔ Semantic Chunking

Splits documents based on **meaning**, not fixed token sizes. Detects topic shifts using paragraph embeddings.

### ✔ Adaptive Chunk Resizing

Ensures optimal chunk sizes for embeddings (min/max token thresholds).

### ✔ Metadata Enrichment

Each chunk gets:

* Title
* Summary
* Keywords
* Token count
* Paragraph mapping

### ✔ Clean RAG Retrieval Pipeline

Embed query → Search vector store → Optional reranker → Context builder.

### ✔ Modular Architecture

Swap any component:

* Embedding provider
* Vector database
* Chunking strategy
* Metadata generation

---

## 📁 Project Structure

```
RAG-Optimization/
├─ package.json
├─ README.md
└─ src/
   ├─ chunker.js            # semantic + adaptive chunk creation
   ├─ embedder.js           # pluggable embedding provider
   ├─ metadata.js           # title, summary, keywords extraction
   ├─ ingest.js             # full ingest pipeline
   ├─ retriever.js          # query embedding + vector retrieval
   ├─ server.js             # express API: /ingest, /query
   └─ vectorstore/
       ├─ memoryStore.js    # simple in-memory vector DB
       └─ pinecone.js       # optional adapter stub (extendable)
```

---

## 🧩 How It Works

### 1️⃣ **Paragraph Splitting**

Documents are split into paragraphs while preserving code blocks.

### 2️⃣ **Semantic Boundary Detection**

Each paragraph is embedded. Adjacent paragraphs are compared using cosine similarity:

```
if similarity < threshold → start a new chunk
```

### 3️⃣ **Adaptive Chunk Sizing**

Chunks stay within token constraints:

```
minTokens = 200  
maxTokens = 1200
```

Too-small chunks get merged with neighbors.

### 4️⃣ **Final Chunk Embedding**

Paragraph embeddings are NOT stored.
A **new final embedding** is generated for the entire chunk.

### 5️⃣ **Vector Storage**

Stored metadata includes:

* Chunk text
* Title
* Summary
* Keywords
* Paragraph count

### 6️⃣ **Query Retrieval**

Query is embedded → vector search → results assembled into `contextText`.

---

## ▶️ Running the Project

### Install dependencies

```bash
npm install
```

### Start server

```bash
node src/server.js
```

Server runs at:

```
http://localhost:4000
```

---

## 📥 Ingest a Document

```json
POST /ingest
{
  "text": "Your document text...",
  "source": "doc1"
}
```

---

## 🔍 Query the RAG System

```json
POST /query
{
  "q": "What is the installation process?"
}
```

Response includes:

* `contextText` (ready to inject into LLM prompt)
* `selected` vector results
* token usage

---

## 🧪 Example LLM Prompt

```
Use the following context to answer the question.

CONTEXT:
{{contextText}}

QUESTION:
{{q}}

If not found in context, reply: "I don't know."
```

---

## 🛠 Customizations

### Replace embedding provider

Edit `src/embedder.js` → implement real calls to:

* OpenAI embeddings
* Cohere
* Local model (HF transformer)

### Replace vector store

Swap `memoryStore.js` with:

* Pinecone
* Weaviate
* Redis Vector
* pgvector

### Add reranking

Add a cross-encoder or LLM-based scorer in `retriever.js`.

---

## 📌 Notes

* Paragraph embeddings are **temporary**, only used for chunk boundary detection.
* Stored chunks always have **one final embedding**.
* Cosine similarity is the scoring method for retrieval.

---

## 📜 License

MIT — free for personal and commercial use.
