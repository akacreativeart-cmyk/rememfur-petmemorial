import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({ meta: [
    { title: "Choose a new password — Rememfur" },
    { name: "description", content: "Choose a new password for your Rememfur account." },
    { property: "og:title", content: "Choose a new password — Rememfur" },
    { property: "og:description", content: "Choose a new password for your Rememfur account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});

function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) return toast.error("Use at least 8 characters.");
    if (password !== confirmation) return toast.error("The passwords do not match.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Your password has been updated.");
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="warm-platform min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto flex min-h-[65svh] max-w-md items-center px-5 py-12">
        <section className="w-full border-y border-border py-8">
          <KeyRound className="h-6 w-6 text-primary" strokeWidth={1.5} />
          <h1 className="mt-5 font-display text-4xl text-foreground">Choose a new password.</h1>
          {loading ? (
            <p className="mt-5 text-sm text-muted-foreground" role="status">Opening your secure reset link…</p>
          ) : user ? (
            <form onSubmit={submit} className="mt-7 space-y-4">
              <div>
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 min-h-12" />
              </div>
              <div>
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-1 min-h-12" />
              </div>
              <Button type="submit" disabled={busy} className="min-h-12 w-full">{busy ? "Updating…" : "Update password"}</Button>
            </form>
          ) : (
            <div className="mt-5">
              <p className="text-sm leading-7 text-muted-foreground">This reset link is missing, expired, or has already been used. Request a fresh link to continue.</p>
              <Link to="/forgot-password" className="btn-gold mt-6 w-full">Request a new link</Link>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
