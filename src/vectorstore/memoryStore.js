// memoryStore.js
// Simple in-memory vector store with cosine search
import { v4 as uuidv4 } from "uuid";

function dot(a, b) { let d=0; for(let i=0;i<a.length;i++) d+=a[i]*b[i]; return d; }
function norm(a){ let s=0; for(let i=0;i<a.length;i++) s+=a[i]*a[i]; return Math.sqrt(s); }
function cosine(a,b){ return dot(a,b)/(norm(a)*norm(b)+1e-10); }

export class MemoryStore {
  constructor() {
    this.rows = []; // {id, vector, metadata}
  }

  async upsert(items) {
    for (const it of items) {
      this.rows.push({
        id: it.id || uuidv4(),
        vector: it.vector,
        metadata: it.metadata
      });
    }
    return { success: true, count: items.length };
  }

  async query({ vector, topK = 10 }) {
    const scored = this.rows.map(r => ({ score: cosine(vector, r.vector), row: r }));
    scored.sort((a,b) => b.score - a.score);
    return scored.slice(0, topK).map(s => ({ id: s.row.id, score: s.score, metadata: s.row.metadata }));
  }
}
