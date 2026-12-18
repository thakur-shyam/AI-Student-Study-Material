"use client";

import React, { useEffect, useId, useState } from "react";
import mermaid from "mermaid";
import { Download, Maximize2, Minimize2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

mermaid.initialize({
  startOnLoad: false,
  theme: "default",
  securityLevel: "loose",
});

export function MermaidViewer({
  code,
  title = "diagram",
}: {
  code: string;
  title?: string;
}) {
  const reactId = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    let active = true;
    async function renderDiagram() {
      try {
        setErr(null);
        const { svg: rendered } = await mermaid.render(`m_${reactId}_${Date.now()}`, code);
        if (active) setSvg(rendered);
      } catch (e) {
        if (active) {
          setErr(e instanceof Error ? e.message : "Failed to render Mermaid diagram.");
        }
      }
    }
    if (code.trim()) void renderDiagram();
    return () => {
      active = false;
    };
  }, [code, reactId]);

  function downloadSvg() {
    if (!svg) return;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/\s+/g, "_").toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-surface p-6"
          : "rounded-xl border border-border bg-surface p-4"
      }
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
          Mermaid Preview
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}>
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))}>
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={downloadSvg} disabled={!svg}>
            <Download className="h-3.5 w-3.5" />
            SVG
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {err ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          <p className="font-semibold">Diagram syntax error:</p>
          <pre className="mt-2 whitespace-pre-wrap">{err}</pre>
        </div>
      ) : (
        <div className="flex-1 overflow-auto rounded-lg bg-canvas p-4">
          <div
            style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      )}
    </div>
  );
}
