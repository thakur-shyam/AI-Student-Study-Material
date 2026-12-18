"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bookmark, LayoutTemplate, RefreshCw, Sparkles } from "lucide-react";
import { SvgViewer } from "@/components/visuals/svg-viewer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/services/api";
import type { WireframeItem } from "@/types";

export default function WireframesPage() {
  const [items, setItems] = useState<WireframeItem[]>([]);
  const [active, setActive] = useState<WireframeItem | null>(null);
  const [prompt, setPrompt] = useState("");
  const [layoutType, setLayoutType] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const list = await apiClient.listWireframes(null);
      setItems(list);
      if (list.length > 0 && !active) setActive(list[0]);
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
      const created = await apiClient.generateWireframe(null, {
        prompt: q,
        layout_type: layoutType,
      });
      setActive(created);
      setItems((prev) => [created, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate wireframe.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!active) return;
    await apiClient.saveMaterial(null, {
      item_type: "wireframe",
      item_id: active.id,
      title: active.title,
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Wireframe Generator</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Generate visual UI wireframes for dashboards, login screens, websites, and
          mobile apps.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="e.g., Create a wireframe for an online library management system"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm sm:col-span-2"
            />
            <select
              value={layoutType}
              onChange={(e) => setLayoutType(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="dashboard">Dashboard Layout</option>
              <option value="website">Website Layout</option>
              <option value="mobile">Mobile App Layout</option>
              <option value="login">Login Page</option>
              <option value="register">Registration Page</option>
              <option value="admin">Admin Dashboard</option>
            </select>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button onClick={() => handleGenerate()} disabled={loading || !prompt.trim()}>
              <Sparkles className="h-4 w-4" />
              {loading ? "Generating..." : "Generate Wireframe"}
            </Button>
            {active && (
              <>
                <Button variant="outline" onClick={() => handleGenerate(active.title)} disabled={loading}>
                  <RefreshCw className="h-4 w-4" />
                  Regenerate
                </Button>
                <Button variant="soft" onClick={handleSave}>
                  <Bookmark className="h-4 w-4" />
                  {savedMsg ? "Saved!" : "Save Wireframe"}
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
            <CardTitle>Saved Wireframes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {items.length === 0 ? (
              <p className="text-xs text-ink-secondary">No wireframes yet.</p>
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
                  <LayoutTemplate className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.title}</span>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          {active ? (
            <>
              <SvgViewer svgMarkup={active.svg_markup} title={active.title} />
              <Card>
                <CardHeader>
                  <CardTitle>{active.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-ink-secondary">{active.description}</p>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="p-12 text-center text-sm text-ink-secondary">
                Describe the screen or system above to render a visual wireframe.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
