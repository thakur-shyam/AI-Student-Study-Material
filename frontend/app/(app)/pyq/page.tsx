"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bookmark, Check, Copy, FileQuestion, Sparkles } from "lucide-react";
import { MarkdownRenderer } from "@/components/chat/markdown-renderer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/services/api";
import type { PyqSolveResponse, StudyDocument, Subject } from "@/types";

export default function PyqPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [question, setQuestion] = useState("");
  const [marks, setMarks] = useState(5);
  const [subjectId, setSubjectId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [result, setResult] = useState<PyqSolveResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const [subjs, docs] = await Promise.all([
        apiClient.listSubjects(null),
        apiClient.listDocuments(null),
      ]);
      setSubjects(subjs);
      setDocuments(docs.filter((d) => d.status === "completed"));
    } catch {
      // handled on submit
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  async function handleSolve(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      const res = await apiClient.solvePyq(null, {
        question: question.trim(),
        marks,
        subject_id: subjectId || undefined,
        document_id: documentId || undefined,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to solve PYQ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">
          Previous Year Question Paper Solver
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Enter any 2-mark, 5-mark, or 10-mark exam question or numerical problem for an
          exam-oriented, cited solution.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleSolve} className="space-y-4">
            <textarea
              rows={3}
              placeholder="e.g., Explain Newton's three laws of motion. (5 Marks)"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-4">
              <select
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value={2}>2 Marks (Short Answer)</option>
                <option value={5}>5 Marks (Medium Answer)</option>
                <option value={10}>10 Marks (Long Answer)</option>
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
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="">All Uploaded Docs</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
              <Button type="submit" disabled={loading}>
                <Sparkles className="h-4 w-4" />
                {loading ? "Solving..." : "Solve Question"}
              </Button>
            </div>
          </form>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      {result ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border">
            <div className="flex items-center gap-2">
              <FileQuestion className="h-5 w-5 text-primary" />
              <CardTitle>{result.marks}-Mark Exam Solution</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void navigator.clipboard.writeText(result.answer_markdown);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </Button>
              <Button
                variant="soft"
                size="sm"
                onClick={async () => {
                  await apiClient.saveMaterial(null, {
                    item_type: "pyq",
                    item_id: `pyq-${Date.now()}`,
                    title: `${result.marks}M: ${result.question.slice(0, 60)}`,
                    subject_id: subjectId || undefined,
                  });
                  setSaved(true);
                }}
              >
                <Bookmark className="h-3.5 w-3.5" />
                {saved ? "Saved!" : "Save Answer"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <MarkdownRenderer content={result.answer_markdown} />
            {result.citations.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 border-t border-border pt-3">
                {result.citations.map((c, idx) => (
                  <span
                    key={`${c.document_id}-${idx}`}
                    className="rounded-md bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary-dark"
                  >
                    {c.document_title}, p. {c.page_number}
                  </span>
                ))}
              </div>
            ) : (
              <span className="inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-xs text-ink-secondary">
                General Academic Knowledge
              </span>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-10 text-center text-sm text-ink-secondary">
            Enter a previous year question above to generate a structured exam solution.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
