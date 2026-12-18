"use client";

import React, { useState } from "react";
import { Download, Maximize2, Minimize2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SvgViewer({
  svgMarkup,
  title = "figure",
}: {
  svgMarkup: string;
  title?: string;
}) {
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const cleanSvg = React.useMemo(() => {
    let extracted = svgMarkup;
    const match = svgMarkup.match(/<svg[\s\S]*?<\/svg>/i);
    if (match) {
      extracted = match[0];
    } else {
      const startMatch = svgMarkup.match(/<svg[\s\S]*/i);
      if (startMatch) {
        extracted = startMatch[0];
        const lastGt = extracted.lastIndexOf(">");
        if (lastGt !== -1) extracted = extracted.slice(0, lastGt + 1);
        extracted = `${extracted}</svg>`;
      }
    }
    if (extracted.includes('\\"') || extracted.includes("\\n")) {
      extracted = extracted.replace(/\\n/g, "\n").replace(/\\"/g, '"');
    }
    return extracted;
  }, [svgMarkup]);

  function downloadSvg() {
    const blob = new Blob([cleanSvg], { type: "image/svg+xml;charset=utf-8" });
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
          Visual Figure
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}>
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))}>
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={downloadSvg}>
            <Download className="h-3.5 w-3.5" />
            SVG
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto rounded-lg bg-canvas p-4">
        <div
          style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
          dangerouslySetInnerHTML={{ __html: cleanSvg }}
        />
      </div>
    </div>
  );
}
