"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Pencil,
  Search,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { API_BASE, apiClient } from "@/services/api";
import type { Chapter, StudyDocument, Subject } from "@/types";

export default function StudyMaterialPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [docs, setDocs] = useState<StudyDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [filterSubject, setFilterSubject] = useState("");
  const [search, setSearch] = useState("");

  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedChapter, setSelectedChapter] = useState("");
  const [docType, setDocType] = useState("study_material");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [subjs, docList] = await Promise.all([
        apiClient.listSubjects(null),
        apiClient.listDocuments(null, {
          subject_id: filterSubject || undefined,
          search: search || undefined,
        }),
      ]);
      setSubjects(subjs);
      setDocs(docList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents.");
    } finally {
      setLoading(false);
    }
  }, [filterSubject, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedSubject) {
      setChapters([]);
      setSelectedChapter("");
      return;
    }
    apiClient
      .listChapters(null, selectedSubject)
      .then(setChapters)
      .catch(() => setChapters([]));
  }, [selectedSubject]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select a PDF, TXT, or DOCX file.");
      return;
    }
    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      if (title.trim()) fd.append("title", title.trim());
      if (selectedSubject) fd.append("subject_id", selectedSubject);
      if (selectedChapter) fd.append("chapter_id", selectedChapter);
      fd.append("doc_type", docType);

      const created = await apiClient.uploadDocument(null, fd);
      setFile(null);
      setTitle("");
      setSuccess(
        created.status === "completed"
          ? `Uploaded and processed "${created.title}" (${created.page_count} page(s)).`
          : `Uploaded "${created.title}" with status: ${created.status}.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRename(id: string) {
    if (!renameText.trim()) return;
    try {
      await apiClient.renameDocument(null, id, renameText.trim());
      setRenamingId(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rename failed.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiClient.deleteDocument(null, id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  function renderStatusBadge(status: string) {
    if (status === "completed") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Completed
        </span>
      );
    }
    if (status === "failed") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
          <XCircle className="h-3.5 w-3.5" />
          Failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary">
        <Clock className="h-3.5 w-3.5" />
        {status}
      </span>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Study Materials</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Upload textbooks, chapter PDFs, handwritten/scanned notes (OCR), and PYQs.
        </p>
      </div>

      {/* Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle>Upload New Study Material</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Subject
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="">All / Unassigned</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Chapter
              </label>
              <select
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value)}
                disabled={!selectedSubject}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm disabled:opacity-50"
              >
                <option value="">No specific chapter</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Document Type
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="study_material">Study Material</option>
                <option value="textbook">Textbook</option>
                <option value="notes">Class / Handwritten Notes</option>
                <option value="pyq">Previous Year Questions</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Document Title (optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Laws of Motion"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                File (PDF, TXT, DOCX)
              </label>
              <input
                type="file"
                accept=".pdf,.txt,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm"
              />
            </div>

            <div className="flex items-end">
              <Button type="submit" disabled={uploading} className="w-full">
                <Upload className="h-4 w-4" />
                {uploading ? "Processing & Indexing..." : "Upload & Process"}
              </Button>
            </div>
          </form>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          {success && <p className="mt-3 text-sm text-emerald-700">{success}</p>}
        </CardContent>
      </Card>

      {/* Filter & Search */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-secondary" />
          <input
            type="text"
            placeholder="Search uploaded documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Document List */}
      <Card>
        <CardHeader>
          <CardTitle>Document Library ({docs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <div className="h-12 animate-pulse rounded bg-slate-100" />
              <div className="h-12 animate-pulse rounded bg-slate-100" />
            </div>
          ) : docs.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-ink-secondary">
              No study materials found. Upload a PDF, TXT, or DOCX above to begin.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      {renamingId === doc.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            className="rounded border border-primary px-2 py-1 text-sm"
                          />
                          <Button size="sm" onClick={() => handleRename(doc.id)}>
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setRenamingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="font-medium text-ink-primary">{doc.title}</div>
                      )}
                      <div className="mt-0.5 text-xs text-ink-secondary">
                        {doc.file_type.toUpperCase()} • {doc.page_count} page(s) •{" "}
                        {Math.max(1, Math.round(doc.file_size_bytes / 1024))} KB
                      </div>
                      {doc.error_message && (
                        <p className="mt-1 text-xs text-red-600">{doc.error_message}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {renderStatusBadge(doc.status)}
                    <a
                      href={`${API_BASE}/api/v1/documents/${doc.id}/file`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md p-1.5 text-ink-secondary hover:bg-canvas hover:text-primary"
                      title="Preview / Download"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      onClick={() => {
                        setRenamingId(doc.id);
                        setRenameText(doc.title);
                      }}
                      className="rounded-md p-1.5 text-ink-secondary hover:bg-canvas hover:text-primary"
                      title="Rename"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="rounded-md p-1.5 text-ink-secondary hover:bg-red-50 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
