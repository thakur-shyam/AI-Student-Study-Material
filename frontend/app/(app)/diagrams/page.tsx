"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bookmark, RefreshCw, Shapes, Sparkles } from "lucide-react";
import { MermaidViewer } from "@/components/visuals/mermaid-viewer";
import { SvgViewer } from "@/components/visuals/svg-viewer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/services/api";
import type { DiagramItem, Subject } from "@/types";

export default function DiagramsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [items, setItems] = useState<DiagramItem[]>([]);
  const [active, setActive] = useState<DiagramItem | null>(null);
  const [prompt, setPrompt] = useState("");
  const [diagramType, setDiagramType] = useState("auto");
  const [subjectId, setSubjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [subjs, diags] = await Promise.all([
        apiClient.listSubjects(null),
        apiClient.listDiagrams(null),
      ]);
      setSubjects(subjs);
      setItems(diags);
      if (diags.length > 0 && !active) setActive(diags[0]);
    } catch {
      // handled on submit
    }
  }, [active]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleGenerate(customPrompt?: string) {
    const q = (customPrompt ?? prompt).trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const created = await apiClient.generateDiagram(null, {
        prompt: q,
        diagram_type: diagramType,
        subject_id: subjectId || undefined,
      });
      setActive(created);
      setItems((prev) => [created, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate diagram.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!active) return;
    await apiClient.saveMaterial(null, {
      item_type: "diagram",
      item_id: active.id,
      title: active.title,
      subject_id: active.subject_id || undefined,
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Diagrams and Figures</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Generate physics force diagrams, biology figures, flowcharts, and technical
          illustrations.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder="e.g., Draw a physics force diagram of a block on an inclined plane"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm sm:col-span-2"
            />
            <select
              value={diagramType}
              onChange={(e) => setDiagramType(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="auto">Auto Select (SVG / Mermaid)</option>
              <option value="svg">Scientific SVG Figure</option>
              <option value="mermaid">Mermaid Flowchart</option>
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
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button onClick={() => handleGenerate()} disabled={loading || !prompt.trim()}>
              <Sparkles className="h-4 w-4" />
              {loading ? "Generating..." : "Generate Diagram"}
            </Button>
            {active && (
              <>
                <Button variant="outline" onClick={() => handleGenerate(active.title)} disabled={loading}>
                  <RefreshCw className="h-4 w-4" />
                  Regenerate
                </Button>
                <Button variant="soft" onClick={handleSave}>
                  <Bookmark className="h-4 w-4" />
                  {savedMsg ? "Saved!" : "Save to Library"}
                </Button>
              </>
            )}
          </div>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Recent Diagrams</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {items.length === 0 ? (
              <p className="text-xs text-ink-secondary">No diagrams yet.</p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActive(item)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium ${
                    active?.id === item.id
                      ? "bg-primary-light text-primary"
                      : "text-ink-secondary hover:bg-canvas"
                  }`}
                >
                  <Shapes className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.title}</span>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          {active ? (
            <>
              {active.diagram_type === "svg" ? (
                <SvgViewer svgMarkup={active.source_code} title={active.title} />
              ) : (
                <MermaidViewer code={active.source_code} title={active.title} />
              )}
              <Card>
                <CardHeader>
                  <CardTitle>{active.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-ink-secondary">{active.explanation}</p>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="p-12 text-center text-sm text-ink-secondary">
                Enter a prompt above to generate a diagram or scientific figure.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
