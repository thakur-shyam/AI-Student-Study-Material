import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FileText,
  GraduationCap,
  Layers,
  MessageSquareText,
  Network,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    icon: FileText,
    title: "Upload Textbooks & Notes",
    description:
      "Organize Physics, Chemistry, Math, and CS PDFs, DOCX, TXT, or scanned notes with OCR support.",
  },
  {
    icon: MessageSquareText,
    title: "Grounded AI Study Assistant",
    description:
      "Ask questions in Simple Words, Exam Prep, or Step-by-Step mode with verifiable page citations.",
  },
  {
    icon: Sparkles,
    title: "Diagrams & Scientific Figures",
    description:
      "Generate accurate force diagrams, flowcharts, and conceptual visuals with clear labels and formulas.",
  },
  {
    icon: Layers,
    title: "Wireframes & Architecture",
    description:
      "Turn CS and engineering prompts into structured UI wireframes and validated Mermaid architecture diagrams.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-primary-dark">
              StudyMate AI
            </span>
          </div>
          <nav className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/dashboard">
              <Button>
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-primary-light px-3.5 py-1 text-xs font-semibold text-primary">
            <BookOpen className="h-3.5 w-3.5" />
            Personal AI Teacher for Students
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-primary-dark sm:text-5xl">
            Understand Your Study Material Faster — Visually &amp; Clearly
          </h1>
          <p className="mt-5 text-lg text-ink-secondary">
            Upload your chapter PDFs, handwritten notes, and previous year question papers.
            Get grounded AI explanations with page citations, formula breakdowns, diagrams,
            wireframes, and downloadable study notes.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href="/sign-up">
              <Button size="lg">
                Start Learning Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" size="lg">
                Go to Dashboard
              </Button>
            </Link>
          </div>
        </div>

        {/* Workflow Strip */}
        <div className="mt-14 rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <div className="grid gap-4 text-center sm:grid-cols-4">
            {[
              "1. Select Subject",
              "2. Upload PDF / Notes",
              "3. Ask AI Assistant",
              "4. Learn Visually & Save",
            ].map((step) => (
              <div
                key={step}
                className="rounded-lg bg-primary-light px-4 py-3 text-sm font-semibold text-primary-dark"
              >
                {step}
              </div>
            ))}
          </div>
        </div>

        {/* Feature Grid */}
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title} className="border-border bg-surface">
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{feat.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {feat.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-xs text-ink-secondary">
          <span>AI Student Study Material Platform</span>
          <span className="flex items-center gap-1.5">
            <Network className="h-3.5 w-3.5 text-primary" />
            Built with Next.js, FastAPI &amp; pgvector
          </span>
        </div>
      </footer>
    </div>
  );
}
