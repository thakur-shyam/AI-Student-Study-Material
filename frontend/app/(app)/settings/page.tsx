import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Settings</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Environment configuration, authentication status, and AI provider details.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Authentication &amp; AI Services</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-ink-secondary">
          <p>
            <strong>Authentication:</strong> Managed via Clerk (with Google OAuth support).
            Configure <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
            <code>CLERK_SECRET_KEY</code> in <code>frontend/.env.local</code>.
          </p>
          <p>
            <strong>AI Models:</strong> Configured securely on the FastAPI backend via{" "}
            <code>backend/.env</code> (<code>GROQ_API_KEY</code>, <code>GROQ_MODEL</code>,{" "}
            <code>GEMINI_API_KEY</code>, <code>GEMINI_MODEL</code>). API keys are never
            exposed to the browser.
          </p>
          <p>
            <strong>Database:</strong> SQLAlchemy 2.0 supporting PostgreSQL +{" "}
            <code>pgvector</code> for production semantic search and SQLite for local
            prototyping.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
