import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, AlertCircle, Key, Eye, EyeOff, Cpu } from "lucide-react";
import { getEmbeddingModels, listDocs } from "../../api/ragApi";
import IngestPanel from "./IngestPanel";
import AnswerPanel from "./AnswerPanel";

const FALLBACK_MODELS = [
  { id: "gemini/text-embedding-004", label: "Gemini text-embedding-004 (Google)" },
  { id: "gemini/gemini-embedding-001", label: "Gemini embedding-001 (Google)" },
  { id: "text-embedding-3-small", label: "text-embedding-3-small (OpenAI)" },
  { id: "text-embedding-3-large", label: "text-embedding-3-large (OpenAI)" },
  { id: "cohere/embed-english-v3.0", label: "embed-english-v3.0 (Cohere)" },
  { id: "mistral/mistral-embed", label: "mistral-embed (Mistral)" },
];

export default function KnowledgeBasePage() {
  const [docs, setDocs] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [models, setModels] = useState(FALLBACK_MODELS);
  const [embeddingModel, setEmbeddingModel] = useState(
    () => sessionStorage.getItem("kb_embedding_model") || "gemini/text-embedding-004"
  );
  const [embeddingApiKey, setEmbeddingApiKey] = useState(
    () => sessionStorage.getItem("kb_embedding_api_key") || ""
  );
  const [showKey, setShowKey] = useState(false);

  const handleModelChange = (val) => {
    setEmbeddingModel(val);
    sessionStorage.setItem("kb_embedding_model", val);
  };

  const handleKeyChange = (val) => {
    setEmbeddingApiKey(val);
    if (val.trim()) {
      sessionStorage.setItem("kb_embedding_api_key", val.trim());
    } else {
      sessionStorage.removeItem("kb_embedding_api_key");
    }
  };

  const refreshDocs = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await listDocs();
      setDocs(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(
        err.response?.data?.detail ||
          "Could not reach the RAG service. Make sure InterviewAgent is running on port 8000."
      );
    }
  }, []);

  useEffect(() => {
    refreshDocs();
    getEmbeddingModels()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setModels(list);
      })
      .catch(() => {});
  }, [refreshDocs]);

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] font-sans pb-16">
      <div className="bg-white border-b border-[#e0e3e5] px-6 md:px-12 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0058be] bg-[#d8e2ff] px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Public RAG Sandbox</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#070235] tracking-tight">
            Knowledge Base Q&amp;A
          </h1>
          <p className="text-xs text-[#47464f] mt-1">
            Ingest notes or PDFs, ask questions, and inspect grounded [n] citations, stage timings, and token costs.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 md:px-12 pt-8 space-y-6">
        {loadError && (
          <div className="p-4 bg-[#fff8f0] border border-[#f5d0a9] text-[#9c4b00] text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Embedding Model & User Key Bar */}
        <div className="bg-white rounded-2xl border border-[#e0e3e5] p-4 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#070235]">
              <Cpu className="w-3.5 h-3.5 text-[#0058be]" />
              <span>Embedding Model</span>
            </label>
            <select
              value={embeddingModel}
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#f7f9fb] border border-[#c8c5d0] rounded-xl focus:outline-none focus:border-[#0058be]"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#070235]">
              <Key className="w-3.5 h-3.5 text-[#0058be]" />
              <span>Your Embedding API Key (required — not stored on server)</span>
            </label>
            <div className="relative flex items-center">
              <input
                type={showKey ? "text" : "password"}
                value={embeddingApiKey}
                onChange={(e) => handleKeyChange(e.target.value)}
                placeholder="Paste your Gemini / OpenAI / Cohere / Mistral API key..."
                autoComplete="off"
                spellCheck={false}
                className="w-full pr-9 pl-3 py-2 text-xs font-mono bg-[#f7f9fb] border border-[#c8c5d0] rounded-xl focus:outline-none focus:border-[#0058be]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 text-[#787680] hover:text-[#070235] cursor-pointer"
                title={showKey ? "Hide key" : "Show key"}
              >
                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <IngestPanel
            docs={docs}
            onRefreshDocs={refreshDocs}
            embeddingModel={embeddingModel}
            embeddingApiKey={embeddingApiKey}
          />
          <AnswerPanel
            embeddingModel={embeddingModel}
            embeddingApiKey={embeddingApiKey}
          />
        </div>
      </div>
    </div>
  );
}
