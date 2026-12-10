import axios from "axios";

// Why: Public /kb page talks to FastAPI directly without sending any LLM API keys from the browser;
// keys stay server-side in InterviewAgent/.env so reviewers can test /kb without credentials.
const RAG_BASE_URL =
  import.meta.env.VITE_RAG_API_URL ||
  (window.location.hostname === "localhost"
    ? "http://localhost:8000"
    : "https://interview-agent-api-i8wj.onrender.com");

const ragClient = axios.create({
  baseURL: RAG_BASE_URL,
  timeout: 30000,
});

export async function getEmbeddingModels() {
  const res = await ragClient.get("/rag/embedding-models");
  return res.data?.models || [];
}

export async function ingestText({ doc_id, title, text, source = "pasted-notes", embeddingModel, embeddingApiKey }) {
  const res = await ragClient.post("/rag/ingest", {
    doc_id,
    title,
    text,
    source,
    embeddingModel,
    embeddingApiKey,
  });
  return res.data;
}

export async function ingestFile({ file, doc_id, title, embeddingModel, embeddingApiKey }) {
  const form = new FormData();
  form.append("file", file);
  if (doc_id) form.append("doc_id", doc_id);
  if (title) form.append("title", title);
  if (embeddingModel) form.append("embedding_model", embeddingModel);
  if (embeddingApiKey) form.append("embedding_api_key", embeddingApiKey);
  const res = await ragClient.post("/rag/ingest-file", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function queryKnowledgeBase({ question, top_k = 5, min_score = 0.25, embeddingModel, embeddingApiKey }) {
  const res = await ragClient.post("/rag/query", {
    question,
    top_k,
    min_score,
    embeddingModel,
    embeddingApiKey,
  });
  return res.data;
}

export async function listDocs() {
  const res = await ragClient.get("/rag/docs");
  return res.data;
}

export async function deleteDoc(docId) {
  const res = await ragClient.delete(`/rag/docs/${encodeURIComponent(docId)}`);
  return res.data;
}
