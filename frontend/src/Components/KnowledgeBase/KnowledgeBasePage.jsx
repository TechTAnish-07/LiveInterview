import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, AlertCircle } from "lucide-react";
import { listDocs } from "../../api/ragApi";
import IngestPanel from "./IngestPanel";
import AnswerPanel from "./AnswerPanel";

export default function KnowledgeBasePage() {
  const [docs, setDocs] = useState([]);
  const [loadError, setLoadError] = useState(null);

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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <IngestPanel docs={docs} onRefreshDocs={refreshDocs} />
          <AnswerPanel />
        </div>
      </div>
    </div>
  );
}
