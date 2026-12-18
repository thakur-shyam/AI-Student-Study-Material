"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/chat/markdown-renderer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { API_BASE, apiClient } from "@/services/api";
import type { GeneratedNote, StudyDocument, Subject } from "@/types";

const NOTE_TYPES = [
  { value: "chapter_notes", label: "Chapter Notes" },
  { value: "short_notes", label: "Short Notes" },
  { value: "detailed_notes", label: "Detailed Notes" },
  { value: "exam_notes", label: "Exam Notes" },
  { value: "revision_notes", label: "Revision Notes" },
  { value: "formula_sheet", label: "Formula Sheet" },
  { value: "definitions", label: "Important Definitions" },
  { value: "qa_notes", label: "Q&A Notes" },
];

export default function NotesPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [notes, setNotes] = useState<GeneratedNote[]>([]);
  const [active, setActive] = useState<GeneratedNote | null>(null);

  const [topic, setTopic] = useState("");
  const [noteType, setNoteType] = useState("chapter_notes");
  const [subjectId, setSubjectId] = useState("");
  const [documentId, setDocumentId] = useState("");

  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [subjs, docs, list] = await Promise.all([
        apiClient.listSubjects(null),
        apiClient.listDocuments(null),
        apiClient.listNotes(null),
      ]);
      setSubjects(subjs);
      setDocuments(docs.filter((d) => d.status === "completed"));
      setNotes(list);
      if (list.length > 0 && !active) setActive(list[0]);
    } catch {
      // handled on action
    }
  }, [active]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const created = await apiClient.generateNotes(null, {
        topic: topic.trim(),
        note_type: noteType,
        subject_id: subjectId || undefined,
        document_id: documentId || undefined,
      });
      setActive(created);
      setNotes((prev) => [created, ...prev]);
      setTopic("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate notes.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveEdit() {
    if (!active) return;
    const updated = await apiClient.updateNote(null, active.id, {
      content_markdown: editBody,
    });
    setActive(updated);
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    setEditing(false);
  }

  async function handleDelete(id: string) {
    await apiClient.deleteNote(null, id);
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (active?.id === id) setActive(remaining[0] ?? null);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">My Notes</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Generate chapter notes, formula sheets, and exam summaries with ReportLab PDF
          export.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleGenerate} className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Topic or chapter (e.g., Newton's Laws of Motion)"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              required
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm sm:col-span-2"
            />
            <select
              value={noteType}
              onChange={(e) => setNoteType(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {NOTE_TYPES.map((nt) => (
                <option key={nt.value} value={nt.value}>
                  {nt.label}
                </option>
              ))}
            </select>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm sm:col-span-2"
            >
              <option value="">Use All / General Knowledge</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  Source: {d.title}
                </option>
              ))}
            </select>
            <Button type="submit" disabled={loading} className="sm:col-span-2">
              <Sparkles className="h-4 w-4" />
              {loading ? "Generating Notes..." : "Generate Study Notes"}
            </Button>
          </form>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Saved Notes ({notes.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {notes.length === 0 ? (
              <p className="text-xs text-ink-secondary">No notes generated yet.</p>
            ) : (
              notes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    setActive(n);
                    setEditing(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium ${
                    active?.id === n.id
                      ? "bg-primary-light text-primary"
                      : "text-ink-secondary hover:bg-canvas"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{n.title}</span>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          {active ? (
            <>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border">
                <CardTitle>{active.title}</CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      void navigator.clipboard.writeText(active.content_markdown);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditBody(active.content_markdown);
                      setEditing((e) => !e);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {editing ? "Cancel" : "Edit"}
                  </Button>
                  <a href={`${API_BASE}/api/v1/notes/${active.id}/pdf`} target="_blank" rel="noreferrer">
                    <Button variant="soft" size="sm">
                      <Download className="h-3.5 w-3.5" />
                      Download PDF
                    </Button>
                  </a>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      apiClient.saveMaterial(null, {
                        item_type: "note",
                        item_id: active.id,
                        title: active.title,
                        subject_id: active.subject_id || undefined,
                      })
                    }
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    Save
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(active.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-5">
                {editing ? (
                  <div className="space-y-3">
                    <textarea
                      rows={14}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full rounded-lg border border-border p-3 font-mono text-xs"
                    />
                    <Button onClick={handleSaveEdit}>Save Changes</Button>
                  </div>
                ) : (
                  <MarkdownRenderer content={active.content_markdown} />
                )}
              </CardContent>
            </>
          ) : (
            <CardContent className="p-12 text-center text-sm text-ink-secondary">
              Generate or select a note to view, edit, or export to PDF.
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
