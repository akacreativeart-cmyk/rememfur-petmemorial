import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen } from "lucide-react";
import { listPublicJournalEntries } from "@/lib/journal.functions";
import { PhotoGrid } from "@/components/site/PhotoLightbox";

const LABELS: Record<string, string> = {
  memory: "Memory",
  letter: "Letter",
  difficult_day: "A difficult day",
  gratitude: "Gratitude",
  free_writing: "Reflection",
};

export function SharedJournal({ memorialId, petName }: { memorialId: string; petName: string }) {
  const listFn = useServerFn(listPublicJournalEntries);
  const query = useQuery({
    queryKey: ["public-journal", memorialId],
    queryFn: () => listFn({ data: { memorial_id: memorialId } }),
    staleTime: 60_000,
  });
  if (!query.data?.length) return null;

  return (
    <section className="border-y border-border py-7" aria-labelledby="shared-memories-title">
      <div className="flex items-center gap-2">
        <BookOpen className="h-5 w-5 text-primary" strokeWidth={1.5} />
        <h2 id="shared-memories-title" className="font-display text-2xl text-foreground">Shared memories</h2>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Entries the writer chose to share on {petName}'s public memorial.</p>
      <div className="quiet-timeline relative mt-7 pl-7">
        {query.data.map((entry) => (
          <article key={entry.id} className="quiet-timeline-entry relative mb-7 border-b border-border pb-6 last:mb-0 last:border-0">
            <span className="absolute -left-[27px] top-2 h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{LABELS[entry.kind] ?? "Reflection"} · <time dateTime={entry.entry_at}>{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(entry.entry_at))}</time></p>
            {entry.title && <h3 className="mt-2 font-display text-xl text-foreground">{entry.title}</h3>}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-foreground/90">{entry.body}</p>
            {entry.photos.length > 0 && <div className="mt-4"><PhotoGrid photos={entry.photos.map((photo) => ({ url: photo.url, alt: photo.caption || entry.title || `A memory of ${petName}`, caption: photo.caption }))} label={`Shared photos for ${petName}`} /></div>}
          </article>
        ))}
      </div>
    </section>
  );
}
