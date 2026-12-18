"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  FileText,
  FolderKanban,
  LayoutTemplate,
  MessageSquareText,
  Network,
  RefreshCw,
  Shapes,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/services/api";
import type { DashboardSummary } from "@/types";

const quickActions = [
  { label: "Upload PDF", href: "/study-material", icon: Upload, desc: "Add chapters & notes" },
  { label: "Ask AI", href: "/ai-assistant", icon: MessageSquareText, desc: "Grounded Q&A" },
  { label: "Generate Notes", href: "/notes", icon: FileText, desc: "Exam & short notes" },
  { label: "Create Diagram", href: "/diagrams", icon: Shapes, desc: "Figures & charts" },
  { label: "Generate Wireframe", href: "/wireframes", icon: LayoutTemplate, desc: "UI screen layouts" },
  { label: "Generate Architecture", href: "/architecture", icon: Network, desc: "System & ER flows" },
];

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getDashboardSummary(null);
      setSummary(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load dashboard summary from backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const stats = [
    { label: "Total Subjects", value: summary?.total_subjects ?? 0, icon: FolderKanban },
    { label: "Uploaded Documents", value: summary?.total_documents ?? 0, icon: BookOpen },
    { label: "AI Conversations", value: summary?.total_conversations ?? 0, icon: MessageSquareText },
    { label: "Saved Notes", value: summary?.total_saved_notes ?? 0, icon: FileText },
    { label: "Generated Diagrams", value: summary?.total_diagrams ?? 0, icon: Shapes },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-primary-dark">
            Welcome back to StudyMate AI
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Upload your study materials, ask grounded questions, and learn visually.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/study-material">
            <Button>
              <Upload className="h-4 w-4" />
              Upload Material
            </Button>
          </Link>
          <Link href="/ai-assistant">
            <Button variant="soft">Ask AI Assistant</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-primary-light px-4 py-3 text-sm text-primary-dark">
          <span>
            Backend connection notice: {error} (Start FastAPI on port 8000 to load live
            metrics.)
          </span>
          <Button variant="outline" size="sm" onClick={loadSummary}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <span className="text-xs font-medium text-ink-secondary">
                  {stat.label}
                </span>
                <Icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-7 w-12 animate-pulse rounded bg-slate-200" />
                ) : (
                  <div className="text-2xl font-bold text-ink-primary">{stat.value}</div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-ink-primary">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.label} href={action.href}>
                <Card className="transition-colors hover:border-primary/50 hover:bg-primary-light/30">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-ink-primary">
                        {action.label}
                      </div>
                      <div className="text-xs text-ink-secondary">{action.desc}</div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Sections + Study Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Study Materials</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <div className="h-10 animate-pulse rounded bg-slate-100" />
                <div className="h-10 animate-pulse rounded bg-slate-100" />
              </div>
            ) : summary && summary.recent_materials.length > 0 ? (
              <ul className="space-y-2">
                {summary.recent_materials.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-ink-primary">{item.title}</span>
                    <span className="text-xs text-ink-secondary">{item.subtitle}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-ink-secondary">
                No documents uploaded yet. Upload your first PDF chapter to get started.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent AI Conversations</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <div className="h-10 animate-pulse rounded bg-slate-100" />
                <div className="h-10 animate-pulse rounded bg-slate-100" />
              </div>
            ) : summary && summary.recent_conversations.length > 0 ? (
              <ul className="space-y-2">
                {summary.recent_conversations.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-ink-primary">{item.title}</span>
                    <span className="text-xs text-ink-secondary">{item.subtitle}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-ink-secondary">
                No AI conversations yet. Ask the AI Study Assistant about any topic.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recently Generated Diagrams</CardTitle>
          </CardHeader>
          <CardContent>
            {summary && summary.recent_diagrams.length > 0 ? (
              <ul className="space-y-2">
                {summary.recent_diagrams.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-ink-primary">{item.title}</span>
                    <span className="text-xs text-ink-secondary">{item.subtitle}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-ink-secondary">
                No diagrams generated yet. Try creating a physics or architecture diagram.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Study Activity</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-ink-secondary">
              Your weekly upload, Q&amp;A, and revision activity will appear here as you
              study.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
