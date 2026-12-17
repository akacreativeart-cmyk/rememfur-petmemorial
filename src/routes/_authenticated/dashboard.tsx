import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { listMyMemorials, listArchivedMemorials, restoreMemorial } from "@/lib/memorials.functions";
import { listMyCandles } from "@/lib/tributes.functions";
import { sinceYouWereAway } from "@/lib/notifications.functions";
import { memoryKeeperOverview } from "@/lib/memories.functions";
import { useAuth } from "@/hooks/use-auth";
import { Plus, Flame, MessageCircle, Heart, X, PawPrint, BookHeart, ArchiveRestore, Feather, HeartHandshake, Users, Lock, Globe2 } from "lucide-react";
import { PawLamp } from "@/components/site/PawLamp";
import { format } from "date-fns";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "Your Memory Keeper — Rememfur" },
      { name: "description", content: "Your pets and the memories you keep for them, saved safely in one place." },
      { property: "og:title", content: "Your Memory Keeper — Rememfur" },
      { property: "og:description", content: "Your pets and the memories you keep for them, saved safely in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});


const TYPE_LABEL: Record<string, { verb: string; icon: typeof Flame }> = {
  candle: { verb: "candles were lit", icon: Flame },
  candle_lit: { verb: "candles were lit", icon: Flame },
  comment: { verb: "new messages", icon: MessageCircle },
  message: { verb: "new messages", icon: MessageCircle },
  like: { verb: "hearts", icon: Heart },
  paw: { verb: "hearts", icon: Heart },
};

function phrase(count: number, type: string, petName: string) {
  const meta = TYPE_LABEL[type] ?? { verb: "moments", icon: Flame };
  if (meta.verb === "candles were lit") {
    return count === 1 ? `A candle was lit for ${petName} while you were away` : `${count} candles were lit for ${petName} while you were away`;
  }
  if (meta.verb === "new messages") {
    return count === 1 ? `A new message was left for ${petName}` : `${count} new messages were left for ${petName}`;
  }
  if (meta.verb === "hearts") {
    return count === 1 ? `Someone left a heart for ${petName}` : `${count} people left hearts for ${petName}`;
  }
  return count === 1 ? `A new moment for ${petName}` : `${count} new moments for ${petName}`;
}

function Dashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const fetchMine = useServerFn(listMyMemorials);
  const fetchSince = useServerFn(sinceYouWereAway);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-memorials"],
    queryFn: () => fetchMine(),
    enabled: !!user,
  });

  const memorialsCount = data?.length ?? 0;
  const hasNoMemorials = !isLoading && memorialsCount === 0;

  // Only fetch the homecoming summary when the user actually has memorials to greet them about.
  const { data: since } = useQuery({
    queryKey: ["since-you-were-away"],
    queryFn: () => fetchSince(),
    enabled: !!user && memorialsCount > 0,
    staleTime: 60_000,
  });

  const archivedFn = useServerFn(listArchivedMemorials);
  const restoreFn = useServerFn(restoreMemorial);
  const candlesFn = useServerFn(listMyCandles);
  const archivedQuery = useQuery({ queryKey: ["archived-memorials"], queryFn: () => archivedFn(), enabled: !!user });
  const candlesQuery = useQuery({ queryKey: ["my-candles"], queryFn: () => candlesFn(), enabled: !!user });
  const restore = useMutation({
    mutationFn: (id: string) => restoreFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Memorial restored. It remains private until you choose to publish it.");
      qc.invalidateQueries({ queryKey: ["my-memorials"] });
      qc.invalidateQueries({ queryKey: ["archived-memorials"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const [dismissed, setDismissed] = useState(false);
  const banner = !dismissed && (since?.length ?? 0) > 0 ? since! : [];

  return (
    <div>
      {banner.length > 0 && (
        <div className="mb-8 overflow-hidden rounded-[20px] border border-border bg-card p-5 soft-shadow">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/35 text-primary">
              <PawLamp size={22} />
            </div>
            <div className="flex-1">
              <div className="font-display text-lg text-foreground">While you were away…</div>
              <ul className="mt-2 space-y-1.5">
                {banner.map((b) => (
                  <li key={`${b.memorial_id}:${b.type}`}>
                    <Link
                      to="/memorial/$slug"
                      params={{ slug: b.memorial!.slug }}
                      className="group flex items-center gap-2 text-sm text-foreground/85 hover:text-foreground"
                    >
                      <span className="inline-flex h-1.5 w-1.5 rounded-full bg-primary/70" />
                      <span>{phrase(b.count, b.type, b.memorial!.pet_name)}</span>
                      <span className="text-xs text-primary opacity-0 transition group-hover:opacity-100">Visit →</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={() => setDismissed(true)}
              aria-label="Dismiss"
              className="rounded-full p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <nav aria-label="Your quiet spaces" className="mb-10 grid grid-cols-2 gap-px overflow-hidden border border-border bg-border sm:grid-cols-4">
        <Link to="/journal" className="flex min-h-20 flex-col items-center justify-center gap-2 bg-card px-3 text-center text-xs text-foreground transition duration-500 hover:bg-secondary"><BookHeart className="h-5 w-5 text-primary" strokeWidth={1.5} />Living timeline</Link>
        <Link to="/create/memorial" className="flex min-h-20 flex-col items-center justify-center gap-2 bg-card px-3 text-center text-xs text-foreground transition duration-500 hover:bg-secondary"><Feather className="h-5 w-5 text-primary" strokeWidth={1.5} />Write a memorial</Link>
        <Link to="/" hash="console" className="flex min-h-20 flex-col items-center justify-center gap-2 bg-card px-3 text-center text-xs text-foreground transition duration-500 hover:bg-secondary"><HeartHandshake className="h-5 w-5 text-primary" strokeWidth={1.5} />Consolations</Link>
        <Link to="/community" className="flex min-h-20 flex-col items-center justify-center gap-2 bg-card px-3 text-center text-xs text-foreground transition duration-500 hover:bg-secondary"><Users className="h-5 w-5 text-primary" strokeWidth={1.5} />Community</Link>
      </nav>

      <MemoryKeeper />

      <div className="mt-12 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">A place for remembrance</div>
          <h2 className="mt-2 font-display text-3xl text-foreground">My memorials</h2>
          <p className="mt-1 text-sm text-muted-foreground">A private space for the bonds you've honored.</p>
        </div>
        <Link to="/create">
          <Button className="btn-gold-sm">
            <Plus className="mr-1.5 h-4 w-4" /> Create memorial
          </Button>
        </Link>
      </div>

      <div className="mt-6">
        {isError ? (
          <div className="border-l-2 border-destructive bg-secondary/50 p-6" role="alert"><p className="font-display text-xl">Your memorials could not be opened.</p><Button variant="outline" className="mt-3" onClick={() => refetch()}>Try again</Button></div>
        ) : isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[...Array(2)].map((_, i) => <div key={i} className="h-44 animate-pulse rounded-[20px] bg-muted" />)}
          </div>
        ) : hasNoMemorials ? (
          <ZeroStateWelcome />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data!.map((m: any) => {
              const img = m.transformed_image_url ?? m.hero_image_url;
              return (
                <Link key={m.id} to="/memorial/$slug" params={{ slug: m.slug }} className="group flex gap-4 overflow-hidden rounded-[20px] border border-border bg-card p-3 soft-shadow transition hover:-translate-y-0.5 hover:border-primary/35">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[14px] bg-muted">
                    {img ? <img src={img} alt={m.pet_name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-2xl">🐾</div>}
                  </div>
                  <div className="flex flex-col py-1">
                    <div className="font-display text-xl text-foreground">{m.pet_name}</div>
                    <div className="text-xs text-muted-foreground capitalize">{m.species}{m.passing_date ? ` · ${format(new Date(m.passing_date), "MMM d")}` : ""}</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">{m.is_public ? <><Globe2 className="h-3 w-3" /> Public</> : <><Lock className="h-3 w-3" /> Private</>}</div>
                    <div className="mt-auto text-xs text-primary group-hover:underline">View memorial →</div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <section id="your-candles" className="mt-12 scroll-mt-24 border-t border-border pt-7" aria-labelledby="your-candles-title">
        <div className="flex items-center gap-2"><Flame className="h-5 w-5 text-primary" strokeWidth={1.5} /><h2 id="your-candles-title" className="font-display text-2xl">Candles you've lit</h2></div>
        {candlesQuery.isLoading ? <div className="mt-4 h-20 animate-pulse bg-muted" /> : candlesQuery.isError ? <p className="mt-4 text-sm text-muted-foreground">Your candle history could not be loaded.</p> : (candlesQuery.data?.length ?? 0) === 0 ? <p className="mt-4 text-sm leading-7 text-muted-foreground">No candles yet. When you light one, its dedication will be kept here.</p> : (
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {candlesQuery.data!.map((candle) => <li key={candle.id} className="py-4"><Link to="/memorial/$slug" params={{ slug: candle.memorial_slug }} className="font-display text-lg text-foreground hover:text-primary">For {candle.pet_name}</Link>{candle.message && <p className="mt-1 text-sm italic text-muted-foreground">“{candle.message}”</p>}<time dateTime={candle.created_at} className="mt-1 block text-[11px] text-muted-foreground">{format(new Date(candle.created_at), "d MMM yyyy · h:mm a")}</time></li>)}
          </ul>
        )}
      </section>

      {(archivedQuery.data?.length ?? 0) > 0 && (
        <section className="mt-12 border-t border-border pt-7" aria-labelledby="archived-title">
          <h2 id="archived-title" className="font-display text-2xl">Archived memorials</h2>
          <p className="mt-1 text-sm text-muted-foreground">Private and resting. Restore one whenever you're ready.</p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {archivedQuery.data!.map((memorial) => <li key={memorial.id} className="flex items-center justify-between gap-4 py-4"><div><p className="font-display text-lg">{memorial.pet_name}</p><p className="text-xs capitalize text-muted-foreground">{memorial.species}</p></div><Button variant="outline" size="sm" disabled={restore.isPending} onClick={() => restore.mutate(memorial.id)}><ArchiveRestore className="h-4 w-4" /> Restore</Button></li>)}
          </ul>
        </section>
      )}

    </div>
  );
}

function MemoryKeeper() {
  const overviewFn = useServerFn(memoryKeeperOverview);
  const { data, isLoading } = useQuery({ queryKey: ["memory-keeper"], queryFn: () => overviewFn() });
  const pets = data?.pets ?? [];
  const recent = data?.recent ?? [];
  const petName = (id: string) => pets.find((p) => p.id === id)?.name ?? "";

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Your private keepsake</div>
          <h1 className="mt-2 font-display text-4xl text-foreground">Your Memory Keeper</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everything you've written down, kept safe — for the ones still here and the ones who've gone ahead.
          </p>
        </div>
        <Link to="/pets" className="btn-gold-sm">
          <PawPrint className="h-4 w-4" /> Your pets
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-28 animate-pulse rounded-[18px] bg-muted" />)}
        </div>
      ) : pets.length === 0 ? (
        <div className="mt-6 rounded-[20px] border border-dashed border-primary/25 bg-card/60 p-10 text-center">
          <PawPrint className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-display text-2xl text-foreground">Add your first companion</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Give them a page of their own, then start keeping the small moments you never want to forget.
          </p>
          <Link to="/pets" className="btn-gold-sm mt-6">
            <Plus className="h-4 w-4" /> Add a pet
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((p) => (
            <Link
              key={p.id}
              to="/pets/$petId"
              params={{ petId: p.id }}
              className="group flex items-center gap-3 rounded-[18px] border border-border bg-card p-4 soft-shadow transition hover:-translate-y-0.5 hover:border-primary/35"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-primary">
                {p.avatar_url ? <img src={p.avatar_url} alt={p.name} className="h-full w-full object-cover" /> : <PawPrint className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-xl text-foreground">{p.name}</div>
                <div className="text-xs text-muted-foreground">
                  {p.memory_count} {p.memory_count === 1 ? "memory" : "memories"}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {recent.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-2xl text-foreground">Recent memories</h2>
          <ul className="mt-3 space-y-2">
            {recent.map((m) => (
              <li key={m.id}>
                <Link
                  to="/pets/$petId"
                  params={{ petId: m.pet_id }}
                  className="flex items-center gap-3 rounded-[16px] border border-border bg-card px-4 py-3 text-sm transition hover:border-primary/35"
                >
                  <BookHeart className="h-4 w-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate text-foreground">{m.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {petName(m.pet_id)} · {format(new Date(m.memory_date), "d MMM yyyy")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}


function ZeroStateWelcome() {
  return (
    <div className="rounded-[20px] border border-border bg-card p-10 text-center soft-shadow md:p-14">
      <p className="font-display text-3xl text-foreground md:text-4xl">Welcome. Who are we remembering?</p>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
        Take your time. We'll keep everything safe as you go — you can pause, come back, and finish whenever feels right.
      </p>
      <Link to="/create" search={{ welcome: 1 } as never} className="btn-gold-sm mt-6">
        <Plus className="h-4 w-4" /> Begin a memorial
      </Link>
    </div>
  );
}
