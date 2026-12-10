import React, { useState } from "react";
import { Upload, FileText, Trash2, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { ingestText, ingestFile, deleteDoc } from "../../api/ragApi";

export default function IngestPanel({ docs, onRefreshDocs, embeddingModel, embeddingApiKey }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    if (!embeddingApiKey || !embeddingApiKey.trim()) {
      setError("Please enter your Embedding API Key above before ingesting.");
      return;
    }

    if (!file && !text.trim()) {
      setError("Paste some notes or choose a .pdf / .txt / .md file first.");
      return;
    }

    try {
      setSubmitting(true);
      let res;
      if (file) {
        res = await ingestFile({
          file,
          title: title.trim() || undefined,
          embeddingModel,
          embeddingApiKey: embeddingApiKey.trim(),
        });
        setFile(null);
      } else {
        const cleanTitle = title.trim() || "Pasted Notes";
        const slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32) || "note";
        res = await ingestText({
          doc_id: `${slug}-${Date.now()}`,
          title: cleanTitle,
          text: text.trim(),
          embeddingModel,
          embeddingApiKey: embeddingApiKey.trim(),
        });
        setText("");
      }
      setTitle("");
      setStatusMsg(`Indexed "${res.title}" (${res.chunks_indexed} chunks).`);
      await onRefreshDocs();
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Failed to ingest document.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (docId) => {
    setError(null);
    try {
      setDeletingId(docId);
      await deleteDoc(docId);
      await onRefreshDocs();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to delete document.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e0e3e5] p-5 shadow-xs space-y-5">
      <div>
        <h2 className="text-base font-bold text-[#070235]">1. Ingest Knowledge</h2>
        <p className="text-xs text-[#787680] mt-0.5">
          Paste study notes or upload a PDF/Markdown file to chunk and index.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Document title (optional)"
          className="w-full px-3 py-2 text-xs bg-[#f7f9fb] border border-[#c8c5d0] rounded-xl focus:outline-none focus:border-[#0058be]"
        />

        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!!file}
          placeholder={file ? `Selected file: ${file.name}` : "Paste notes, rubrics, or docs here..."}
          className="w-full px-3 py-2 text-xs bg-[#f7f9fb] border border-[#c8c5d0] rounded-xl focus:outline-none focus:border-[#0058be] disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#f2f4f6] hover:bg-[#e0e3e5] text-[#070235] rounded-xl text-xs font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{file ? file.name : "Upload .pdf / .txt / .md"}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>

          {file && (
            <button
              type="button"
              onClick={() => setFile(null)}
              className="text-xs text-[#ba1a1a] hover:underline cursor-pointer"
            >
              Clear file
            </button>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="ml-auto px-4 py-2 bg-[#0058be] hover:bg-[#2170e4] disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{submitting ? "Indexing..." : "Ingest"}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3 bg-[#ffdad6] text-[#93000a] text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMsg && (
        <div className="p-3 bg-[#d8f3dc] text-[#1b4332] text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="pt-2 border-t border-[#e0e3e5] space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[#070235]">
          <span>Indexed Documents ({docs.length})</span>
        </div>
        {docs.length === 0 ? (
          <p className="text-xs text-[#787680]">No documents indexed yet.</p>
        ) : (
          <ul className="space-y-1.5 max-h-48 overflow-y-auto">
            {docs.map((d) => (
              <li
                key={d.doc_id}
                className="flex items-center justify-between gap-2 px-3 py-2 bg-[#f7f9fb] border border-[#e0e3e5] rounded-xl text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-[#0058be] shrink-0" />
                  <span className="font-medium text-[#070235] truncate">{d.title}</span>
                  <span className="text-[11px] font-mono text-[#787680] shrink-0">
                    ({d.chunk_count} chunks)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(d.doc_id)}
                  disabled={deletingId === d.doc_id}
                  className="text-[#ba1a1a] hover:bg-[#ffdad6] p-1 rounded-lg cursor-pointer disabled:opacity-40"
                  title="Delete document"
                >
                  {deletingId === d.doc_id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
