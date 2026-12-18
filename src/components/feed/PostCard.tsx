import { GiftKeepsakeDialog } from "@/components/site/GiftKeepsakeDialog";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient, InfiniteData } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Trash2, Flower2, Flame } from "lucide-react";
import { EditPostDialog } from "@/components/feed/EditPostDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PawIcon } from "@/components/site/PawIcon";
import { PawLamp } from "@/components/site/PawLamp";
import { useAuth } from "@/hooks/use-auth";
import {
  addComment,
  deletePost,
  listComments,
  toggleLike,
  type FeedPost,
} from "@/lib/feed.functions";
import { lightCandleOnPost, listCandlesForPost } from "@/lib/post-candle.functions";
import { lightCandleGuestOnPost } from "@/lib/candle-guest.functions";
import { CandleDialog } from "@/components/site/CandleDialog";
import { CandleCountdown } from "@/components/site/CandleCountdown";
import { PhotoCarousel } from "@/components/site/PhotoCarousel";
import { ReportButton } from "@/components/site/ReportButton";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";


export function PostCard({ post }: { post: FeedPost }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const [commentBody, setCommentBody] = useState("");

  const likeFn = useServerFn(toggleLike);
  const deleteFn = useServerFn(deletePost);
  const commentsFn = useServerFn(listComments);
  const addCommentFn = useServerFn(addComment);
  const candleFn = useServerFn(lightCandleOnPost);
  const candleGuestFn = useServerFn(lightCandleGuestOnPost);
  const candlesListFn = useServerFn(listCandlesForPost);

  const { data: candleData } = useQuery({
    queryKey: ["post-candles", post.id],
    queryFn: () => candlesListFn({ data: { post_id: post.id, limit: 5 } }),
    enabled: !!post.memorial_slug,
  });

  const [bursts, setBursts] = useState<Array<{ id: number; bx: number; by: number }>>([]);
  const [popKey, setPopKey] = useState(0);
  const burstIdRef = useRef(0);

  const candle = useMutation({
    mutationFn: () =>
      user
        ? candleFn({ data: { post_id: post.id, message: null } })
        : candleGuestFn({ data: { post_id: post.id, name: null, message: null } }),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["post-candles", post.id] });
      const prev = qc.getQueryData<{ candles: unknown[]; count: number }>(["post-candles", post.id]);
      qc.setQueryData(["post-candles", post.id], (old: { candles: unknown[]; count: number } | undefined) => ({
        candles: old?.candles ?? [],
        count: (old?.count ?? 0) + 1,
      }));
      setPopKey((k) => k + 1);
      return { prev };
    },
    onSuccess: () => {
      toast.success("Candle lit ✨ — they would have felt it.");
      qc.invalidateQueries({ queryKey: ["post-candles", post.id] });
      qc.invalidateQueries({ queryKey: ["candles-this-week"] });
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["post-candles", post.id], ctx.prev);
      toast.error(e.message);
    },
  });

  function triggerBurst() {
    const next = Array.from({ length: 5 }).map(() => ({
      id: ++burstIdRef.current,
      bx: -50 + (Math.random() * 80 - 40),
      by: -40 - Math.random() * 30,
    }));
    setBursts((b) => [...b, ...next]);
    setTimeout(() => {
      setBursts((b) => b.filter((x) => !next.find((n) => n.id === x.id)));
    }, 950);
  }

  function quickLight() {
    if (!post.memorial_slug) return;
    triggerBurst();
    candle.mutate();
  }

  const like = useMutation({
    mutationFn: () => likeFn({ data: { post_id: post.id } }),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["feed"] });
      qc.setQueriesData<InfiniteData<FeedPost[]>>({ queryKey: ["feed"] }, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) =>
            page.map((p) =>
              p.id === post.id
                ? { ...p, liked_by_me: !p.liked_by_me, like_count: p.like_count + (p.liked_by_me ? -1 : 1) }
                : p,
            ),
          ),
        };
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["feed"] }),
  });

  const del = useMutation({
    mutationFn: () => deleteFn({ data: { id: post.id } }),
    onSuccess: () => {
      toast.success("Post removed.");
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  const { data: comments } = useQuery({
    queryKey: ["comments", post.id],
    queryFn: () => commentsFn({ data: { post_id: post.id } }),
    enabled: showComments,
  });

  const submitComment = useMutation({
    mutationFn: () => addCommentFn({ data: { post_id: post.id, body: commentBody.trim() } }),
    onSuccess: () => {
      setCommentBody("");
      qc.invalidateQueries({ queryKey: ["comments", post.id] });
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const isOwner = user?.id === post.author_id;
  const initials = (post.author_name || "?").split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  return (
    <article className="overflow-hidden rounded-lg border border-border bg-card px-4 py-5 transition hover:border-primary/35 md:px-5">
      <div className="flex gap-3">
        <Link to="/u/$userId" params={{ userId: post.author_id }} className="shrink-0">
          <Avatar className="h-10 w-10">
            {post.author_avatar && <AvatarImage src={post.author_avatar} alt="" />}
            <AvatarFallback className="bg-accent text-sm text-primary">{initials}</AvatarFallback>
          </Avatar>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link to="/u/$userId" params={{ userId: post.author_id }} className="truncate font-medium text-foreground hover:underline">
              {post.author_name}
            </Link>
            <span className="text-xs text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </span>
            <div className="ml-auto flex items-center gap-1">
              {!isOwner && <ReportButton contentType="post" contentId={post.id} label="Report post" />}
              {isOwner && (
                <>
                  <EditPostDialog post={post} />
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Delete post" className="h-9 w-9"><Trash2 className="h-4 w-4 text-muted-foreground" /></Button></AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader><AlertDialogTitle>Delete this post?</AlertDialogTitle><AlertDialogDescription>Your post, comments and reactions will be removed. The connected memorial will stay safe.</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter><AlertDialogCancel>Keep post</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => del.mutate()}>Delete post</AlertDialogAction></AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </div>
          </div>

          {post.caption && (
            <p className="mt-1 whitespace-pre-wrap text-[15px] leading-relaxed text-foreground">{post.caption}</p>
          )}

          {(post.images?.length ? post.images : post.image_url ? [post.image_url] : []).length > 0 && (
            <PhotoCarousel
              className="mt-3"
              images={post.images?.length ? post.images : [post.image_url as string]}
            />
          )}

      <div className="space-y-3 pt-3">
        {/* legacy wrapper removed — content moved above */}

        {post.memorial_slug && (
          <Link
            to="/memorial/$slug"
            params={{ slug: post.memorial_slug }}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1 text-xs text-primary hover:bg-accent/70"
          >
            <Flower2 className="h-3 w-3" /> In memory of {post.memorial_pet_name}
          </Link>
        )}
        {post.memorial_slug && (
          <GiftKeepsakeDialog
            petName={post.memorial_pet_name ?? undefined}
            source={`gift-post-${post.id}`.slice(0, 80)}
            trigger={<button type="button" className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1 text-xs text-primary">🎁 Send a keepsake</button>}
          />
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            onClick={() => user ? like.mutate() : toast.error("Sign in to send a paw")}
            aria-label="Send a paw"
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition ${
              post.liked_by_me
                ? "bg-terracotta/15 text-terracotta"
                : "border border-border bg-card text-foreground/80 hover:bg-terracotta/10 hover:text-terracotta"
            }`}
          >
            <PawIcon className={`h-4 w-4 ${post.liked_by_me ? "fill-terracotta" : ""}`} />
            {post.like_count} {post.like_count === 1 ? "paw" : "paws"}
          </button>
          <button
            onClick={() => setShowComments((s) => !s)}
            className="flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground/80 transition hover:bg-muted hover:text-foreground"
          >
            <MessageCircle className="h-4 w-4" />
            {post.comment_count}
          </button>
          {post.memorial_slug ? (
            <div className="relative inline-flex items-center">
              <button
                onClick={quickLight}
                disabled={candle.isPending}
                aria-label="Light a candle"
                className="relative flex items-center gap-1.5 rounded-md bg-[color-mix(in_oklab,var(--cta)_14%,transparent)] px-3 py-1.5 text-sm font-medium text-[var(--cta)] transition hover:bg-[color-mix(in_oklab,var(--cta)_24%,transparent)] active:scale-95"
              >
                <span className="inline-flex"><PawLamp size={16} glow={false} /></span>
                <span key={popKey} className="count-pop tabular-nums">
                  {candleData?.count ?? 0}
                </span>
                <span>burning</span>
                {/* burst overlay */}
                {bursts.map((b) => (
                  <span
                    key={b.id}
                    className="candle-burst"
                    style={{ ["--bx" as string]: `${b.bx}%`, ["--by" as string]: `${b.by}px` }}
                    aria-hidden
                  >
                    ✨
                  </span>
                ))}
              </button>
              <CandleDialog
                target={{ kind: "post", post_id: post.id }}
                onLit={() => {
                  qc.invalidateQueries({ queryKey: ["feed"] });
                  qc.invalidateQueries({ queryKey: ["post-candles", post.id] });
                  qc.invalidateQueries({ queryKey: ["candles-this-week"] });
                }}
                trigger={
                  <button
                    aria-label="Light a candle with a note"
                    className="ml-1 rounded-md px-2 py-1.5 text-xs text-[var(--cta)] hover:bg-[color-mix(in_oklab,var(--cta)_12%,transparent)]"
                  >
                    + note
                  </button>
                }
              />
            </div>
          ) : (
            <span
              aria-label="Candles burning"
              className="flex items-center gap-1.5 rounded-md bg-muted/60 px-3 py-1.5 text-sm text-muted-foreground"
            >
              <PawLamp size={14} glow={false} />
              0 burning
            </span>
          )}

          <div className="flex w-full flex-wrap gap-1 border-t border-border pt-2 text-base sm:ml-auto sm:w-auto sm:border-0 sm:pt-0" aria-label="React">
            {["🐾", "🦴", "❤️", "🐶", "🐱"].map((e) => (
              <button
                key={e}
                onClick={() => user ? like.mutate() : toast.error("Sign in to react")}
                className="rounded-md px-1.5 py-0.5 transition hover:bg-muted"
                aria-label={`React ${e}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        {post.memorial_slug && candleData && candleData.candles.length > 0 && (
          <div className="rounded-xl border border-[color-mix(in_oklab,var(--cta)_25%,transparent)] bg-[color-mix(in_oklab,var(--cta)_6%,transparent)] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--cta)]">
              <PawLamp size={14} glow={false} />
              Candles lit {candleData.count > candleData.candles.length ? `(showing ${candleData.candles.length} of ${candleData.count})` : `(${candleData.count})`}
            </div>
            <ul className="space-y-2">
              {candleData.candles.map((c) => (
                <li key={c.id} className="group flex gap-2 text-sm">
                  <span aria-hidden className="mt-0.5 text-base leading-none">✨</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-medium text-foreground">{c.lit_by_name ?? "A friend"}</div>
                      <ReportButton contentType="candle" contentId={c.id} label="Report candle" />
                    </div>
                    {c.message && (
                      <div className="whitespace-pre-line text-sm leading-snug text-foreground/85">{c.message}</div>
                    )}
                    <CandleCountdown litAt={c.created_at} className="mt-1" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}


        {showComments && (
          <div className="space-y-3 border-t border-border/60 pt-3">
            {(comments ?? []).map((c) => {
              const ci = (c.author_name || "?").split(/\s+/).map((s: string) => s[0]).slice(0, 2).join("").toUpperCase();
              return (
                <div key={c.id} className="group flex gap-2">
                  <Avatar className="h-7 w-7">
                    {c.author_avatar && <AvatarImage src={c.author_avatar} alt="" />}
                    <AvatarFallback className="bg-accent text-[10px] text-primary">{ci}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 rounded-xl bg-muted/50 px-3 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-medium text-foreground">{c.author_name}</div>
                      <ReportButton contentType="comment" contentId={c.id} label="Report comment" />
                    </div>
                    <div className="text-sm text-foreground/90">{c.body}</div>
                  </div>
                </div>
              );
            })}
            {user && (
              <div className="flex gap-2">
                <Textarea
                  aria-label="Comment on this memory"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Share a kind word…"
                  rows={1}
                  className="min-h-[40px] resize-none"
                />
                <Button
                  size="sm"
                  disabled={!commentBody.trim() || submitComment.isPending}
                  onClick={() => submitComment.mutate()}
                  className="btn-gold-sm"
                >
                  Post
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
        </div>
      </div>
    </article>
  );
}
