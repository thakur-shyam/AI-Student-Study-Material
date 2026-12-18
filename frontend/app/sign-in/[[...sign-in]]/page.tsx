import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { isClerkConfigured } from "@/lib/auth-config";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SignInPage() {
  if (!isClerkConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Clerk Authentication Not Configured</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-ink-secondary">
            <p>
              Add your real <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
              <code>CLERK_SECRET_KEY</code> to <code>frontend/.env.local</code> to enable
              Sign In and Google OAuth.
            </p>
            <Link href="/dashboard">
              <Button className="w-full">Continue to Local Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <SignIn />
    </div>
  );
}
