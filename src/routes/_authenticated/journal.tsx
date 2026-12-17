import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Feather, Globe2, Loader2, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { createJournalEntry, deleteJournalEntry, listJournal, updateJournalEntry, type JournalEntry } from "@/lib/journal.functions";
import { listMyMemorials } from "@/lib/memorials.functions";
import { PrivatePhotoUpload, type PrivatePhotoValue } from "@/components/journal/PrivatePhotoUpload";
import { PhotoGrid } from "@/components/site/PhotoLightbox";

export const Route = createFileRoute("/_authenticated/journal")({
  component: JournalPage,
  head: () => ({ meta: [
    { title: "Your living timeline — Rememfur" },
    { name: "description", content: "A private timeline for memories, letters, difficult days, gratitude and free writing." },
    { property: "og:title", content: "Your living timeline — Rememfur" },
    { property: "og:description", content: "A quiet, private place to write and remember." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

const KIND_LABELS: Record<JournalEntry["kind"], string> = {
  memory: "Memory",
  letter: "Letter",
  difficult_day: "Difficult day",
  gratitude: "Gratitude",
  free_writing: "Free writing",
};

function toLocalInput(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function newLocalInput() {
  return toLocalInput(new Date().toISOString());
}

function JournalEditor({ entry, memorials, open, onOpenChange, onSaved }: {
  entry: JournalEntry | null;
  memorials: Array<{ id: string; pet_name: string }>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const createFn = useServerFn(createJournalEntry);
  const updateFn = useServerFn(updateJournalEntry);
  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.body ?? "");
  const [kind, setKind] = useState<JournalEntry["kind"]>(entry?.kind ?? "memory");
  const [entryAt, setEntryAt] = useState(entry ? toLocalInput(entry.entry_at) : newLocalInput());
  const [memorialId, setMemorialId] = useState(entry?.memorial_id ?? "");
  const [visibility, setVisibility] = useState<JournalEntry["visibility"]>(entry?.visibility ?? "private");
  const [photos, setPhotos] = useState<PrivatePhotoValue[]>(entry?.photos.map((photo) => ({ path: photo.path, url: photo.url, caption: photo.caption ?? "" })) ?? []);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        title: title.trim() || null,
        body: body.trim(),
        kind,
        entry_at: new Date(entryAt).toISOString(),
        memorial_id: memorialId || null,
        visibility,
        photos: photos.map((photo) => ({ path: photo.path, caption: photo.caption.trim() || null })),
      };
      if (entry) {
        await updateFn({ data: { id: entry.id, ...payload } });
        return { id: entry.id };
      }
      return createFn({ data: payload });
    },
    onSuccess: () => {
      toast.success(entry ? "Your changes are saved." : "This moment is safely kept.");
      onOpenChange(false);
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const valid = body.trim().length > 0 && !!entryAt && (visibility === "private" || !!memorialId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] max-w-2xl overflow-y-auto p-5 sm:p-7">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">{entry ? "Edit this entry" : "Write what you remember"}</DialogTitle>
          <DialogDescription>No perfect words are needed. Private by default.</DialogDescription>
        </DialogHeader>
        <form className="mt-2 space-y-5" onSubmit={(event) => { event.preventDefault(); if (valid) save.mutate(); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="journal-kind">Kind of entry</Label>
              <select id="journal-kind" value={kind} onChange={(event) => setKind(event.target.value as JournalEntry["kind"])} className="mt-1 min-h-11 w-full px-3 text-sm">
                {Object.entries(KIND_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="journal-date">Date and time</Label>
              <Input id="journal-date" type="datetime-local" required value={entryAt} onChange={(event) => setEntryAt(event.target.value)} className="mt-1 min-h-11" />
            </div>
          </div>
          <div>
            <Label htmlFor="journal-title">Title <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="journal-title" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} placeholder="A small name for this moment" className="mt-1 min-h-11" />
          </div>
          <div>
            <Label htmlFor="journal-body">Your words</Label>
            <Textarea id="journal-body" required rows={7} maxLength={20000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Today I remembered…" className="mt-1 leading-7" />
          </div>
          <div>
            <Label htmlFor="journal-memorial">Connected memorial <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <select id="journal-memorial" value={memorialId} onChange={(event) => { setMemorialId(event.target.value); if (!event.target.value) setVisibility("private"); }} className="mt-1 min-h-11 w-full px-3 text-sm">
              <option value="">No memorial — personal writing</option>
              {memorials.map((memorial) => <option key={memorial.id} value={memorial.id}>{memorial.pet_name}</option>)}
            </select>
          </div>
          <div>
            <Label>Photos <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <div className="mt-2"><PrivatePhotoUpload value={photos} onChange={setPhotos} /></div>
          </div>
          <fieldset className="border-t border-border pt-5">
            <legend className="px-0 text-sm font-medium text-foreground">Who can read this?</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className={`flex min-h-16 cursor-pointer items-start gap-3 border p-3 ${visibility === "private" ? "border-primary bg-accent/40" : "border-border"}`}>
                <input type="radio" name="journal-visibility" value="private" checked={visibility === "private"} onChange={() => setVisibility("private")} className="mt-1 min-h-4" />
                <span><Lock className="mb-1 h-4 w-4 text-primary" /><span className="block text-sm font-medium">Only me</span><span className="text-xs text-muted-foreground">Never appears on a public page.</span></span>
              </label>
              <label className={`flex min-h-16 items-start gap-3 border p-3 ${memorialId ? "cursor-pointer" : "cursor-not-allowed opacity-50"} ${visibility === "public" ? "border-primary bg-accent/40" : "border-border"}`}>
                <input type="radio" name="journal-visibility" value="public" disabled={!memorialId} checked={visibility === "public"} onChange={() => setVisibility("public")} className="mt-1 min-h-4" />
                <span><Globe2 className="mb-1 h-4 w-4 text-primary" /><span className="block text-sm font-medium">Shared on the memorial</span><span className="text-xs text-muted-foreground">Visible only while that memorial is public.</span></span>
              </label>
            </div>
          </fieldset>
          <Button type="submit" disabled={!valid || save.isPending} className="min-h-12 w-full">
            {save.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving quietly…</> : entry ? "Save changes" : "Keep this entry"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function JournalPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listJournal);
  const memorialsFn = useServerFn(listMyMemorials);
  const deleteFn = useServerFn(deleteJournalEntry);
  const entriesQuery = useQuery({ queryKey: ["journal"], queryFn: () => listFn() });
  const memorialsQuery = useQuery({ queryKey: ["my-memorials"], queryFn: () => memorialsFn() });
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"all" | JournalEntry["kind"]>("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [editorKey, setEditorKey] = useState(0);

  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("The entry and its attachments were removed.");
      qc.invalidateQueries({ queryKey: ["journal"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function openEditor(entry: JournalEntry | null) {
    setEditing(entry);
    setEditorKey((value) => value + 1);
    setEditorOpen(true);
  }

  const entries = (entriesQuery.data ?? []).filter((entry) => {
    if (kind !== "all" && entry.kind !== kind) return false;
    const query = search.trim().toLowerCase();
    return !query || `${entry.title ?? ""} ${entry.body} ${entry.memorial_name ?? ""}`.toLowerCase().includes(query);
  });

  return (
    <div className="animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-7">
        <div>
          <p className="eyebrow">Your private writing</p>
          <h1 className="mt-2 font-display text-4xl text-foreground md:text-5xl">A living timeline</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">Memories, letters, difficult days and gratitude. Keep everything private, or share a chosen entry on a public memorial.</p>
        </div>
        <Button onClick={() => openEditor(null)} className="min-h-12"><Plus className="h-4 w-4" /> Write an entry</Button>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]" role="search">
        <Label htmlFor="journal-search" className="sr-only">Search your journal</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="journal-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your words" className="min-h-11 pl-10" />
        </div>
        <Label htmlFor="journal-filter" className="sr-only">Filter by entry type</Label>
        <select id="journal-filter" value={kind} onChange={(event) => setKind(event.target.value as "all" | JournalEntry["kind"])} className="min-h-11 w-full px-3 text-sm">
          <option value="all">All kinds of writing</option>
          {Object.entries(KIND_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {entriesQuery.isLoading ? (
        <div className="mt-10 space-y-5" role="status" aria-label="Loading your timeline">
          {[0, 1, 2].map((item) => <div key={item} className="ml-6 h-36 animate-pulse bg-muted" />)}
        </div>
      ) : entriesQuery.isError ? (
        <div className="mt-10 border-l-2 border-destructive bg-secondary/50 p-6" role="alert">
          <h2 className="font-display text-2xl">Your timeline could not be opened.</h2>
          <p className="mt-2 text-sm text-muted-foreground">Nothing has been changed. Check your connection and try again.</p>
          <Button variant="outline" className="mt-4" onClick={() => entriesQuery.refetch()}>Try again</Button>
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-10 border border-dashed border-border px-6 py-14 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-primary" strokeWidth={1.4} />
          <h2 className="mt-4 font-display text-3xl">{(entriesQuery.data?.length ?? 0) > 0 ? "No entries match." : "One sentence is enough to begin."}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted-foreground">{(entriesQuery.data?.length ?? 0) > 0 ? "Try another search or filter." : "Write about a small moment, a difficult day, or something you are grateful for. Only you can see it."}</p>
          {(entriesQuery.data?.length ?? 0) > 0 ? <Button variant="outline" className="mt-6" onClick={() => { setSearch(""); setKind("all"); }}>Clear filters</Button> : <Button className="mt-6" onClick={() => openEditor(null)}><Feather className="h-4 w-4" /> Write your first entry</Button>}
        </div>
      ) : (
        <div className="quiet-timeline relative mt-10 pl-7 sm:pl-10" aria-live="polite">
          {entries.map((entry) => (
            <article key={entry.id} className="quiet-timeline-entry relative mb-8 border-b border-border pb-7 last:mb-0">
              <span className="absolute -left-[31px] top-2 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary sm:-left-[39px]" aria-hidden="true" />
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    <span>{KIND_LABELS[entry.kind]}</span><span aria-hidden="true">·</span>
                    <time dateTime={entry.entry_at}>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.entry_at))}</time>
                  </div>
                  <h2 className="mt-2 font-display text-2xl text-foreground">{entry.title || KIND_LABELS[entry.kind]}</h2>
                </div>
                <div className="flex items-center gap-1">
                  <span className="mr-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground">{entry.visibility === "private" ? <><Lock className="h-3 w-3" /> Private</> : <><Globe2 className="h-3 w-3" /> Shared</>}</span>
                  <Button variant="ghost" size="icon" aria-label={`Edit ${entry.title || KIND_LABELS[entry.kind]}`} onClick={() => openEditor(entry)}><Pencil className="h-4 w-4" /></Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`Delete ${entry.title || KIND_LABELS[entry.kind]}`}><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader><AlertDialogTitle>Delete this journal entry?</AlertDialogTitle><AlertDialogDescription>The writing and its private photo attachments will be permanently removed. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter><AlertDialogCancel>Keep entry</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => remove.mutate(entry.id)}>Delete permanently</AlertDialogAction></AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              {entry.memorial_name && entry.memorial_slug && <Link to="/memorial/$slug" params={{ slug: entry.memorial_slug }} className="mt-2 inline-block text-xs text-primary hover:underline">For {entry.memorial_name}</Link>}
              <p className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-foreground/90">{entry.body}</p>
              {entry.photos.length > 0 && <div className="mt-5"><PhotoGrid label={`Photos for ${entry.title || KIND_LABELS[entry.kind]}`} photos={entry.photos.map((photo) => ({ url: photo.url, alt: photo.caption || entry.title || "Journal memory", caption: photo.caption }))} /></div>}
            </article>
          ))}
        </div>
      )}

      {editorOpen && <JournalEditor key={editorKey} entry={editing} memorials={memorialsQuery.data ?? []} open={editorOpen} onOpenChange={setEditorOpen} onSaved={() => qc.invalidateQueries({ queryKey: ["journal"] })} />}
    </div>
  );
}
