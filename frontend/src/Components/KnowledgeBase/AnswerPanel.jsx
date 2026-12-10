import React, { useState } from "react";
import { Search, Loader2, AlertCircle, Clock, Sparkles, BookOpen } from "lucide-react";
import { queryKnowledgeBase } from "../../api/ragApi";

// Why: Turning [n] markers into React buttons avoids dangerouslySetInnerHTML (XSS-safe)
// while letting reviewers click any inline citation to jump to its source snippet below.
function renderAnswerWithCitations(answer, citations, activeIdx, onSelectCitation) {
  if (!answer) return null;
  const validIndices = new Set((citations || []).map((c) => c.index));
  const parts = answer.split(/(\[\d+\])/g);

  return parts.map((part, i) => {
    const match = part.match(/^\[(\d+)\]$/);
    if (match) {
      const idx = Number(match[1]);
      if (validIndices.has(idx)) {
        const isActive = activeIdx === idx;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelectCitation(idx)}
            className={`inline-flex items-center px-1.5 py-0.5 mx-0.5 text-[11px] font-mono font-bold rounded cursor-pointer transition-colors ${
              isActive
                ? "bg-[#0058be] text-white"
                : "bg-[#d8e2ff] text-[#0058be] hover:bg-[#b8ccff]"
            }`}
            title={`Jump to source [${idx}]`}
          >
            [{idx}]
          </button>
        );
      }
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export default function AnswerPanel({ embeddingModel, embeddingApiKey }) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [activeCitation, setActiveCitation] = useState(null);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    if (!embeddingApiKey || !embeddingApiKey.trim()) {
      setError("Please enter your Embedding API Key above before querying.");
      return;
    }
    setError(null);
    setActiveCitation(null);
    try {
      setLoading(true);
      const data = await queryKnowledgeBase({
        question: question.trim(),
        embeddingModel,
        embeddingApiKey: embeddingApiKey.trim(),
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Failed to query knowledge base.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCitation = (idx) => {
    setActiveCitation(idx);
    const el = document.getElementById(`kb-citation-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e0e3e5] p-5 shadow-xs space-y-5">
      <div>
        <h2 className="text-base font-bold text-[#070235]">2. Ask a Question</h2>
        <p className="text-xs text-[#787680] mt-0.5">
          Answers are grounded strictly in your indexed documents with inline [n] citations.
        </p>
      </div>

      <form onSubmit={handleAsk} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything about your uploaded notes..."
          className="flex-1 px-3 py-2.5 text-xs bg-[#f7f9fb] border border-[#c8c5d0] rounded-xl focus:outline-none focus:border-[#0058be]"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="px-4 py-2.5 bg-[#070235] hover:bg-[#1e1b4b] disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
          <span>{loading ? "Thinking..." : "Ask"}</span>
        </button>
      </form>

      {error && (
        <div className="p-3 bg-[#ffdad6] text-[#93000a] text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {/* Answer */}
          <div className="p-4 bg-[#f7f9fb] border border-[#e0e3e5] rounded-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0058be]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Grounded Answer</span>
            </div>
            <p className="text-sm text-[#191c1e] leading-relaxed whitespace-pre-wrap">
              {renderAnswerWithCitations(
                result.answer,
                result.citations,
                activeCitation,
                handleSelectCitation
              )}
            </p>
          </div>

          {/* Per-stage timings & token/cost stats line */}
          {result.timings && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 bg-[#f2f4f6] rounded-xl text-[11px] font-mono text-[#47464f]">
              <span className="flex items-center gap-1 font-semibold text-[#070235]">
                <Clock className="w-3 h-3 text-[#0058be]" />
                retrieve: {result.timings.retrieve_ms}ms
              </span>
              <span>rerank: {result.timings.rerank_ms}ms</span>
              <span>llm: {result.timings.llm_ms}ms</span>
              <span>total: {result.timings.total_ms}ms</span>
              {result.usage && (
                <>
                  <span>• tokens: {result.usage.total_tokens}</span>
                  <span>• est. cost: ${Number(result.usage.estimated_cost_usd || 0).toFixed(6)}</span>
                </>
              )}
            </div>
          )}

          {/* Source Snippets */}
          {result.citations && result.citations.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#070235]">
                <BookOpen className="w-3.5 h-3.5 text-[#0058be]" />
                <span>Source Snippets ({result.citations.length})</span>
              </div>
              <div className="space-y-2">
                {result.citations.map((c) => (
                  <div
                    key={c.index}
                    id={`kb-citation-${c.index}`}
                    className={`p-3 rounded-xl border text-xs transition-colors ${
                      activeCitation === c.index
                        ? "bg-[#eef4ff] border-[#0058be]"
                        : "bg-white border-[#e0e3e5]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="font-mono font-bold text-[#0058be]">
                        [{c.index}] {c.title || c.source}
                      </span>
                      <span className="font-mono text-[11px] text-[#787680]">
                        {c.source} • p.{c.page} • {c.section} • score {c.score}
                      </span>
                    </div>
                    <p className="text-[#47464f] leading-relaxed">{c.snippet}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
