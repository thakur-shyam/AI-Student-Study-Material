"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Search, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/services/api";
import type { SavedMaterial, Subject } from "@/types";

const ROUTE_BY_TYPE: Record<string, string> = {
  explanation: "/ai-assistant",
  note: "/notes",
  diagram: "/diagrams",
  wireframe: "/wireframes",
  architecture: "/architecture",
  pyq: "/pyq",
};

export default function SavedPage() {
  const [items, setItems] = useState<SavedMaterial[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [itemType, setItemType] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [subjs, list] = await Promise.all([
        apiClient.listSubjects(null),
        apiClient.listSaved(null, {
          item_type: itemType || undefined,
          subject_id: subjectId || undefined,
          search: search || undefined,
        }),
      ]);
      setSubjects(subjs);
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, [itemType, subjectId, search]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleDelete(id: string) {
    await apiClient.deleteSaved(null, id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Saved Materials</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Your personal library of saved explanations, notes, diagrams, wireframes, and
          exam solutions.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-secondary" />
          <input
            type="text"
            placeholder="Search saved items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={itemType}
          onChange={(e) => setItemType(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All Types</option>
          <option value="explanation">AI Explanations</option>
          <option value="note">Study Notes</option>
          <option value="diagram">Diagrams &amp; Figures</option>
          <option value="wireframe">Wireframes</option>
          <option value="architecture">Architecture Diagrams</option>
          <option value="pyq">PYQ Solutions</option>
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
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Library ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <div className="h-12 animate-pulse rounded bg-slate-100" />
              <div className="h-12 animate-pulse rounded bg-slate-100" />
            </div>
          ) : items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-ink-secondary">
              No saved materials yet. Save explanations, notes, or diagrams from any tool.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <Bookmark className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-ink-primary">
                        {item.title}
                      </div>
                      <div className="text-xs uppercase text-ink-secondary">
                        {item.item_type}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={ROUTE_BY_TYPE[item.item_type] || "/dashboard"}
                      className="rounded-md p-1.5 text-ink-secondary hover:bg-canvas hover:text-primary"
                      title="Open in module"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => handleDelete(item.id)}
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
