import { GiftKeepsakeDialog } from "@/components/site/GiftKeepsakeDialog";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ClaimMemorialPanel } from "@/components/site/ClaimMemorialPanel";
import { FlowerTributes } from "@/components/site/FlowerTributes";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CandleFlame } from "@/components/site/CandleFlame";
import { PawLamp } from "@/components/site/PawLamp";
import petSilhouette from "@/assets/pet-silhouette.svg";
import { getMemorialBySlug } from "@/lib/memorials.functions";
import { lightCandle, postMessage } from "@/lib/tributes.functions";
import { toggleFollow, isFollowingUser } from "@/lib/feed.functions";
import { CandleDialog } from "@/components/site/CandleDialog";
import { CandleCountdown } from "@/components/site/CandleCountdown";
import { ReportButton } from "@/components/site/ReportButton";
import { TheirSky } from "@/components/site/TheirSky";
import { Polaroid } from "@/components/site/Polaroid";
import { BetaInviteDialog } from "@/components/site/BetaInviteDialog";
import { PhotoGrid } from "@/components/site/PhotoLightbox";
import { SharedJournal } from "@/components/journal/SharedJournal";


import { useAuth } from "@/hooks/use-auth";
import { Flame, Heart, MessageCircle, Share2, Pencil, Gift, UserPlus, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/memorial/$slug")({
  component: MemorialPage,
  validateSearch: (search: Record<string, unknown>): { welcome?: 1 } =>
    search.welcome === 1 || search.welcome === "1" ? { welcome: 1 } : {},

  loader: async ({ params }) => getMemorialBySlug({ data: { slug: params.slug } }),
  errorComponent: ({ error }: ErrorComponentProps) => <main className="mx-auto max-w-xl px-5 py-16" role="alert"><h1 className="font-display text-3xl">This memorial could not be opened.</h1><p className="mt-3 text-sm text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p><Link to="/garden" className="mt-5 inline-block text-primary underline">Return to the garden</Link></main>,
  head: ({ params, loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Memorial — Rememfur" }] };
    const m = loaderData.memorial;
    const img = m.transformed_image_url ?? m.hero_image_url;
    const url = `https://rememfur.com/memorial/${params.slug}`;
    return {
      meta: [
        { title: `${m.pet_name} — A Rememfur memorial` },
        { name: "description", content: m.epitaph ?? `Honoring ${m.pet_name}, forever loved.` },
        { property: "og:title", content: `${m.pet_name} — Forever loved` },
        { property: "og:description", content: m.epitaph ?? `Honoring ${m.pet_name}.` },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        ...(img ? [{ property: "og:image", content: img }, { name: "twitter:image", content: img }] : []),
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: `${m.pet_name} — A Rememfur memorial`,
            description: m.epitaph ?? `Honoring ${m.pet_name}, forever loved.`,
            url,
            ...(img ? { image: img } : {}),
            isPartOf: { "@type": "WebSite", name: "Rememfur", url: "https://rememfur.com" },
          }),
        },
      ],
    };
  },

});

type MemorialData = Exclude<Awaited<ReturnType<typeof getMemorialBySlug>>, null>;

function MemorialPage() {
  const initial = Route.useLoaderData();
  const { slug } = Route.useParams();
  const fetchMemorial = useServerFn(getMemorialBySlug);
  const query = useQuery({
    queryKey: ["memorial", slug],
    queryFn: () => fetchMemorial({ data: { slug } }),
    initialData: initial ?? undefined,
    retry: false,
  });
  if (query.isLoading) return <div className="warm-platform min-h-screen bg-background"><SiteHeader /><main className="mx-auto max-w-4xl px-5 py-16" role="status"><div className="h-80 animate-pulse bg-muted" /><p className="mt-4 text-sm text-muted-foreground">Opening this memorial…</p></main></div>;
  if (!query.data) return <div className="warm-platform min-h-screen bg-background"><SiteHeader /><main className="mx-auto max-w-xl px-5 py-20 text-center"><h1 className="font-display text-4xl">This memorial is private or unavailable.</h1><p className="mx-auto mt-4 text-sm leading-7 text-muted-foreground">If it belongs to you, sign in to open it. Otherwise, you can visit the public Memory Garden.</p><div className="mt-6 flex justify-center gap-3"><Link to="/login" search={{ redirect: `/memorial/${slug}` }} className="btn-quiet">Sign in</Link><Link to="/garden" className="btn-gold">Visit the garden</Link></div></main></div>;
  return <MemorialContent data={query.data} />;
}

function MemorialContent({ data }: { data: MemorialData }) {
  const search = Route.useSearch();
  const isWelcome = search.welcome === 1;
  const { memorial: m, photos, candles, messages } = data;
  const { user } = useAuth();
  const [printOpen, setPrintOpen] = useState(false);
  const qc = useQueryClient();
  const fetchLightCandle = useServerFn(lightCandle);
  const fetchPostMessage = useServerFn(postMessage);

  const current = data;

  const candleMut = useMutation({
    mutationFn: (vars: { message?: string }) =>
      fetchLightCandle({ data: { memorial_id: m.id, message: vars.message ?? null } }),
    onSuccess: () => {
      toast.success("Candle lit. Their light glows on.");
      setCandleMsg("");
      qc.invalidateQueries({ queryKey: ["memorial", m.slug] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const msgMut = useMutation({
    mutationFn: (vars: { body: string }) => fetchPostMessage({ data: { memorial_id: m.id, body: vars.body } }),
    onSuccess: () => {
      toast.success("Message shared.");
      setBody("");
      qc.invalidateQueries({ queryKey: ["memorial", m.slug] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [candleMsg, setCandleMsg] = useState("");
  const [body, setBody] = useState("");

  // Follow the memorial's owner (self hidden). Table `follows` is user→user.
  const canShowFollow = !!user && !!m.owner_id && user.id !== m.owner_id;
  const fetchIsFollowing = useServerFn(isFollowingUser);
  const fetchToggleFollow = useServerFn(toggleFollow);
  const followQ = useQuery({
    queryKey: ["is-following", m.owner_id, user?.id],
    queryFn: () => fetchIsFollowing({ data: { user_id: m.owner_id as string } }),
    enabled: canShowFollow,
  });
  const followMut = useMutation({
    mutationFn: () => fetchToggleFollow({ data: { user_id: m.owner_id as string } }),
    onSuccess: (res) => {
      toast.success(res.following ? `Following ${m.pet_name}'s family.` : "Unfollowed.");
      qc.invalidateQueries({ queryKey: ["is-following", m.owner_id, user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const hero = m.transformed_image_url ?? m.hero_image_url;
  const years = [m.birth_date?.slice(0, 4), m.passing_date?.slice(0, 4)].filter(Boolean).join(" – ");

  const share = async () => {
    const url = window.location.href;
    const title = `${m.pet_name} — Rememfur`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
      return;
    } catch {}
    // Last-resort fallback for restricted contexts (e.g. iframes without clipboard permission)
    try {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Couldn't share. Copy the URL from your browser bar.");
    }
  };

  return (
    <div className="min-h-screen bg-background paper-grain">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 py-10 md:px-8">
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="dark-scene relative">
            {hero ? (
              <img src={hero} alt={m.pet_name} className="h-[420px] w-full object-cover md:h-[520px]" />
            ) : (
              <div className="flex h-[420px] w-full items-center justify-center bg-[#0a0e1f] md:h-[520px]">
                <img src={petSilhouette} alt="" aria-hidden className="h-56 w-56 opacity-80" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#05070f] via-[#05070f]/40 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-end justify-between gap-3 p-8">
              <div>
                <h1 className="font-display text-5xl text-white md:text-6xl">{m.pet_name}</h1>
                <div className="mt-1 text-sm text-white/70">{years || "Forever loved"}</div>
                {m.epitaph && <p className="mt-3 max-w-xl font-display text-xl italic text-white/80">"{m.epitaph}"</p>}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm text-white/80">
                <div className="flex items-center gap-1.5"><PawLamp size={16} /> {current.candles.length} candles</div>
                <div className="flex items-center gap-1"><MessageCircle className="h-4 w-4 text-primary" /> {current.messages.length} messages</div>
                {m.is_public ? <Button variant="outline" size="sm" onClick={share} className="rounded-full border-white/15 bg-white/10">
                  <Share2 className="mr-1.5 h-3.5 w-3.5" /> Share
                </Button> : <span className="rounded-md border border-white/20 px-3 py-1.5 text-xs">Private · only you</span>}
                {user?.id === m.owner_id && (
                  <Link to="/memorial/$slug/edit" params={{ slug: m.slug }}>
                    <Button variant="outline" size="sm" className="rounded-full border-white/15 bg-white/10">
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Light a candle — prominent, just below the photo */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-lg border border-border/60 bg-card p-5 sm:flex-row sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-10 shrink-0 items-center justify-center">
              <PawLamp size={40} />
            </div>
            <div>
              <div className="font-display text-xl text-foreground">
                {current.candles.length} {current.candles.length === 1 ? "candle" : "candles"} lit for {m.pet_name}
              </div>
              <div className="text-sm text-muted-foreground">Keep their memory shining bright.</div>
            </div>
          </div>
          <CandleDialog
            target={{ kind: "memorial", memorial_id: m.id, pet_name: m.pet_name, slug: m.slug }}
            onLit={() => qc.invalidateQueries({ queryKey: ["memorial", m.slug] })}
            trigger={
              <button type="button" className="btn-gold w-full sm:w-auto">
                <PawLamp size={16} glow={false} /> Light a candle
              </button>
            }
          />
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          <div className="space-y-8 md:col-span-2">
            {m.story && (
              <section className="rounded-lg border border-border/60 bg-card p-7">
                <h2 className="font-display text-2xl text-foreground">About {m.pet_name}</h2>
                <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/90">{m.story}</p>
              </section>
            )}

            {m.is_public && <SharedJournal memorialId={m.id} petName={m.pet_name} />}

            <TheirSky
              petName={m.pet_name}
              passingDate={m.passing_date ?? null}
              location={(m as any).location ?? null}
              memorialUrl={typeof window !== "undefined" ? window.location.href : `https://rememfur.com/memorial/${m.slug}`}
              species={m.species as any}
              memorialId={m.id ?? m.slug}
            />

            {isWelcome && (
              <section className="rounded-lg border border-border bg-card p-7">
                <div className="text-center">
                  <div className="text-[10.5px] uppercase tracking-[0.24em] text-[var(--cta)]">Your keepsake</div>
                  <h2 className="mt-1 font-display text-2xl text-foreground">A photo to hold onto</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                    Download it, print it, tuck it into a frame. It's yours.
                  </p>
                </div>
                <div className="mt-6 flex justify-center">
                  <Polaroid
                    imageUrl={m.hero_image_url ?? null}
                    petName={(m as any).nickname || m.pet_name}
                    message={m.epitaph ?? null}
                    onOrderPrint={() => setPrintOpen(true)}
                  />
                </div>
              </section>
            )}

            {isWelcome && (
              <section className="rounded-lg border border-border/60 bg-card p-7">
                <div className="text-center">
                  <div className="text-[10.5px] uppercase tracking-[0.24em] text-muted-foreground">In their memory</div>
                  <h3 className="mt-1 font-display text-xl text-foreground">Gentle keepsakes, when you're ready</h3>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {[
                    { title: "Funeral & farewell", note: "Home services, urns" },
                    { title: "Keepsakes", note: "Paw prints, hair lockets" },
                    { title: "Jewellery", note: "Ashes into stone" },
                  ].map((it) => (
                    <button
                      key={it.title}
                      type="button"
                      onClick={() => setPrintOpen(true)}
                      className="rounded-2xl border border-border/60 bg-background/40 p-4 text-left transition hover:border-[var(--cta)]/50 hover:bg-muted/40"
                    >
                      <div className="font-medium">{it.title}</div>
                      <div className="mt-1 text-xs text-muted-foreground">{it.note}</div>
                      <div className="mt-3 text-[10.5px] uppercase tracking-[0.18em] text-[var(--cta)]">Notify me →</div>
                    </button>
                  ))}
                </div>
              </section>
            )}




            <ClaimMemorialPanel memorialId={m.id} petName={m.pet_name} hasOwner={!!m.owner_id} />

            {photos.length > 0 && (
              <section className="rounded-lg border border-border/60 bg-card p-7">
                <h2 className="font-display text-2xl text-foreground">Gallery</h2>
                <div className="mt-4"><PhotoGrid photos={photos.map((photo, index) => ({ url: photo.image_url, alt: photo.caption ?? `${m.pet_name}, gallery photo ${index + 1}`, caption: photo.caption }))} label={`${m.pet_name}'s gallery`} /></div>
              </section>
            )}

            <FlowerTributes memorialId={m.id} petName={m.pet_name} />

            <section className="rounded-lg border border-border/60 bg-card p-7">

              <h2 className="flex items-center gap-2 font-display text-2xl text-foreground">
                <MessageCircle className="h-5 w-5 text-primary" /> Messages
              </h2>
              {user ? (
                <div className="mt-4 space-y-2">
                  <Textarea aria-label={`Share a memory of ${m.pet_name}`} value={body} onChange={(e) => setBody(e.target.value)} placeholder={`Share a memory of ${m.pet_name}…`} rows={3} />
                  <div className="flex justify-end">
                    <button type="button" onClick={() => body.trim() && msgMut.mutate({ body: body.trim() })} disabled={msgMut.isPending || !body.trim()} className="btn-gold-sm">
                      Share message
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground"><Link to="/login" className="text-primary hover:underline">Sign in</Link> to leave a message.</p>
              )}
              <ul className="mt-6 space-y-4">
                {current.messages.length === 0 && <li className="text-sm italic text-muted-foreground">Be the first to leave a kind word.</li>}
                {current.messages.map((msg: any) => (
                  <li key={msg.id} className="rounded-md bg-muted/50 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs text-muted-foreground">{msg.author_name} · {format(new Date(msg.created_at), "MMM d, yyyy")}</div>
                      <ReportButton contentType="message" contentId={msg.id} label="Report message" />
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm text-foreground">{msg.body}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-lg border border-border/60 bg-card p-6 text-center">
              <div className="mx-auto flex h-16 w-12 items-center justify-center">
                <PawLamp size={48} />
              </div>
              <h3 className="mt-4 font-display text-xl text-foreground">Light a candle</h3>
              <p className="mt-1 text-xs text-muted-foreground">Keep their memory shining bright.</p>
              {user ? (
                <div className="mt-4 space-y-2 text-left">
                  <Textarea aria-label="Candle dedication" value={candleMsg} onChange={(e) => setCandleMsg(e.target.value)} placeholder="A few words (optional)" rows={2} />
                  <button type="button" onClick={() => candleMut.mutate({ message: candleMsg.trim() || undefined })} disabled={candleMut.isPending} className="btn-gold-sm w-full">
                    <Heart className="h-4 w-4 fill-current" /> Light candle
                  </button>
                </div>
              ) : (
                <div className="mt-4">
                  <CandleDialog
                    target={{ kind: "memorial", memorial_id: m.id, pet_name: m.pet_name, slug: m.slug }}
                    onLit={() => qc.invalidateQueries({ queryKey: ["memorial", m.slug] })}
                    trigger={
                      <button type="button" className="btn-gold-sm w-full">
                        <PawLamp size={16} glow={false} /> Light a candle
                      </button>
                    }
                  />
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    No account needed. <Link to="/signup" className="underline">Join</Link> to share memories.
                  </p>
                </div>
              )}

              {canShowFollow && (
                <div className="mt-4 border-t border-border pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => followMut.mutate()}
                    disabled={followMut.isPending || followQ.isLoading}
                    className="w-full rounded-md border-border bg-background text-foreground hover:bg-muted"
                  >
                    {followQ.data?.following ? (
                      <><UserCheck className="mr-1.5 h-3.5 w-3.5" /> Following</>
                    ) : (
                      <><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Follow {m.pet_name}'s family</>
                    )}
                  </Button>
                </div>
              )}
            </div>


            {current.candles.length > 0 && (
              <div className="rounded-lg border border-border/60 bg-card p-6">
                <h3 className="font-display text-lg text-foreground">Candle history</h3>
                <ul className="mt-3 max-h-[32rem] space-y-3 overflow-y-auto pr-1 text-sm">
                  {current.candles.map((c: any) => (
                    <li key={c.id} className="flex gap-2">
                      <div className="mt-0.5 shrink-0"><PawLamp size={14} /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-foreground">{c.lit_by_name ?? "Someone"}</div>
                          <ReportButton contentType="candle" contentId={c.id} label="Report candle" />
                        </div>
                        {c.message && <div className="text-xs italic text-muted-foreground">"{c.message}"</div>}
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-[10px] text-muted-foreground">{format(new Date(c.created_at), "MMM d, yyyy")}</span>
                          <CandleCountdown litAt={c.created_at} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-lg border border-border/60 bg-card p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-primary">
                  <Gift className="h-4 w-4" />
                </div>
                <h3 className="font-display text-lg text-foreground">Memory gifts for {m.pet_name}</h3>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Frames, mugs, cards, flowers.
              </p>
              <GiftKeepsakeDialog petName={m.pet_name} source={`gift-memorial-${m.slug}`} trigger={<button type="button" className="btn-gold-sm mt-4 w-full"><Gift className="h-4 w-4" /> Send a keepsake</button>} />
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
      <BetaInviteDialog source="polaroid-print" variant="waitlist" open={printOpen} onOpenChange={setPrintOpen} />
    </div>
  );
}
