import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPasswordPage,
  head: () => ({ meta: [
    { title: "Reset your password — Rememfur" },
    { name: "description", content: "Request a secure Rememfur password reset link." },
    { property: "og:title", content: "Reset your password — Rememfur" },
    { property: "og:description", content: "Request a secure Rememfur password reset link." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <div className="warm-platform min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto flex min-h-[65svh] max-w-md items-center px-5 py-12">
        <section className="w-full border-y border-border py-8">
          <Mail className="h-6 w-6 text-primary" strokeWidth={1.5} />
          <h1 className="mt-5 font-display text-4xl text-foreground">A way back in.</h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Enter your account email. If it matches an account, a secure reset link will be sent.</p>
          {sent ? (
            <div className="mt-7 border-l-2 border-primary bg-secondary/60 p-5" role="status">
              <h2 className="font-display text-xl text-foreground">Check your inbox</h2>
              <p className="mt-2 text-sm text-muted-foreground">Open the link on this device to choose a new password. The link may expire after a while.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-7 space-y-4">
              <div>
                <Label htmlFor="recovery-email">Email</Label>
                <Input id="recovery-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 min-h-12" />
              </div>
              <Button type="submit" disabled={busy || !email.trim()} className="min-h-12 w-full">{busy ? "Sending…" : "Send reset link"}</Button>
            </form>
          )}
          <Link to="/login" className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
