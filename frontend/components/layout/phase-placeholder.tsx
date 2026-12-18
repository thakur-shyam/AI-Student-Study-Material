import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PhasePlaceholder({
  title,
  phase,
  description,
}: {
  title: string;
  phase: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-primary-dark">{title}</h1>
        <Link href="/dashboard">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{phase} Module</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-ink-secondary">
          <p>{description}</p>
          <p className="rounded-lg bg-primary-light px-3 py-2 text-xs font-medium text-primary-dark">
            Navigation and layout shell are ready in Phase 1. Full backend &amp; AI
            integration is scheduled in {phase}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
