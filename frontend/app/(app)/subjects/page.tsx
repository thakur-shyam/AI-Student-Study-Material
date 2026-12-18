"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FolderKanban, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/services/api";
import type { Chapter, Subject } from "@/types";

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chaptersBySubject, setChaptersBySubject] = useState<Record<string, Chapter[]>>({});
  const [chapterDrafts, setChapterDrafts] = useState<Record<string, string>>({});
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listSubjects(null);
      setSubjects(data);
      const entries = await Promise.all(
        data.map(async (s) => [s.id, await apiClient.listChapters(null, s.id)] as const)
      );
      setChaptersBySubject(Object.fromEntries(entries));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subjects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.createSubject(null, {
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setName("");
      setDescription("");
      await loadSubjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create subject.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddChapter(subjectId: string) {
    const title = (chapterDrafts[subjectId] || "").trim();
    if (!title) return;
    await apiClient.createChapter(null, subjectId, { title });
    setChapterDrafts((prev) => ({ ...prev, [subjectId]: "" }));
    const updated = await apiClient.listChapters(null, subjectId);
    setChaptersBySubject((prev) => ({ ...prev, [subjectId]: updated }));
  }

  async function handleDeleteSubject(id: string) {
    await apiClient.deleteSubject(null, id);
    await loadSubjects();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">My Subjects &amp; Chapters</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Organize Physics, Chemistry, Mathematics, and Computer Science into chapters.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create New Subject</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Subject name (e.g., Physics)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink-primary focus:border-primary focus:outline-none"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink-primary focus:border-primary focus:outline-none"
            />
            <Button type="submit" disabled={submitting}>
              <Plus className="h-4 w-4" />
              {submitting ? "Creating..." : "Add Subject"}
            </Button>
          </form>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {loading ? (
          Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="h-40 animate-pulse rounded-xl bg-slate-200" />
          ))
        ) : subjects.length > 0 ? (
          subjects.map((subj) => {
            const chapters = chaptersBySubject[subj.id] || [];
            return (
              <Card key={subj.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <CardTitle>{subj.name}</CardTitle>
                  </div>
                  <button
                    onClick={() => handleDeleteSubject(subj.id)}
                    className="rounded-md p-1.5 text-ink-secondary hover:bg-red-50 hover:text-red-600"
                    title="Delete subject"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-ink-secondary">
                    {subj.description || "No description added yet."}
                  </p>
                  <div className="space-y-1.5 border-t border-border pt-3">
                    <div className="text-xs font-semibold text-ink-secondary">
                      Chapters ({chapters.length})
                    </div>
                    {chapters.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-md bg-canvas px-2.5 py-1.5 text-xs text-ink-primary"
                      >
                        {c.title}
                      </div>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add chapter (e.g., Laws of Motion)"
                        value={chapterDrafts[subj.id] || ""}
                        onChange={(e) =>
                          setChapterDrafts((prev) => ({
                            ...prev,
                            [subj.id]: e.target.value,
                          }))
                        }
                        className="flex-1 rounded-md border border-border bg-surface px-2.5 py-1 text-xs"
                      />
                      <Button size="sm" variant="soft" onClick={() => handleAddChapter(subj.id)}>
                        Add
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <Card className="sm:col-span-2">
            <CardContent className="p-8 text-center text-sm text-ink-secondary">
              No subjects yet. Create your first subject above.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
