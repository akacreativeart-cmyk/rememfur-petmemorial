import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { journalEntryVisibleOnPublicMemorial } from "./visibility";

export const JOURNAL_KINDS = ["memory", "letter", "difficult_day", "gratitude", "free_writing"] as const;

const kindSchema = z.enum(JOURNAL_KINDS);
const visibilitySchema = z.enum(["private", "public"]);
const photoSchema = z.object({
  path: z.string().min(3).max(500),
  caption: z.string().max(240).nullable().optional(),
});
const entryFields = {
  memorial_id: z.string().uuid().nullable().optional(),
  title: z.string().trim().max(120).nullable().optional(),
  body: z.string().trim().min(1).max(20000),
  kind: kindSchema.default("memory"),
  entry_at: z.string().refine((value) => Number.isFinite(Date.parse(value)), "Choose a valid date and time"),
  visibility: visibilitySchema.default("private"),
  photos: z.array(photoSchema).max(6).default([]),
};
const entrySchema = z.object(entryFields).refine((value) => value.visibility === "private" || !!value.memorial_id, {
  message: "Choose a memorial before sharing an entry publicly",
});

export type JournalPhoto = {
  id: string;
  path: string;
  url: string;
  caption: string | null;
  position: number;
};

export type JournalEntry = {
  id: string;
  memorial_id: string | null;
  memorial_name: string | null;
  memorial_slug: string | null;
  title: string | null;
  body: string;
  kind: (typeof JOURNAL_KINDS)[number];
  entry_at: string;
  visibility: "private" | "public";
  created_at: string;
  updated_at: string;
  photos: JournalPhoto[];
};

type PhotoRow = {
  id: string;
  entry_id: string;
  storage_path: string;
  caption: string | null;
  position: number;
};

async function signPhotos(rows: PhotoRow[]) {
  if (!rows.length) return new Map<string, string>();
  const { data, error } = await supabaseAdmin.storage
    .from("journal-media")
    .createSignedUrls(rows.map((photo) => photo.storage_path), 60 * 60);
  if (error) throw new Error("Your private photos could not be opened. Please try again.");
  return new Map((data ?? []).map((item) => [item.path, item.signedUrl]));
}

function ownedPhotoPaths(paths: string[], userId: string) {
  if (paths.some((path) => !path.startsWith(`${userId}/`) || path.includes(".."))) {
    throw new Error("A photo does not belong to your private space.");
  }
}

async function hydrateEntries(rows: any[]): Promise<JournalEntry[]> {
  if (!rows.length) return [];
  const entryIds = rows.map((row) => row.id as string);
  const memorialIds = Array.from(new Set(rows.map((row) => row.memorial_id).filter(Boolean))) as string[];
  const [{ data: photoRows, error: photoError }, { data: memorialRows }] = await Promise.all([
    supabaseAdmin.from("journal_photos").select("id, entry_id, storage_path, caption, position").in("entry_id", entryIds).order("position"),
    memorialIds.length
      ? supabaseAdmin.from("memorials").select("id, pet_name, slug").in("id", memorialIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);
  if (photoError) throw new Error(photoError.message);
  const signed = await signPhotos((photoRows ?? []) as PhotoRow[]);
  const memorialMap = new Map((memorialRows ?? []).map((row: any) => [row.id, row]));
  return rows.map((row) => ({
    id: row.id,
    memorial_id: row.memorial_id,
    memorial_name: row.memorial_id ? (memorialMap.get(row.memorial_id) as any)?.pet_name ?? null : null,
    memorial_slug: row.memorial_id ? (memorialMap.get(row.memorial_id) as any)?.slug ?? null : null,
    title: row.title,
    body: row.body,
    kind: row.kind,
    entry_at: row.entry_at,
    visibility: row.visibility,
    created_at: row.created_at,
    updated_at: row.updated_at,
    photos: ((photoRows ?? []) as PhotoRow[])
      .filter((photo) => photo.entry_id === row.id)
      .map((photo) => ({
        id: photo.id,
        path: photo.storage_path,
        url: signed.get(photo.storage_path) ?? "",
        caption: photo.caption,
        position: photo.position,
      }))
      .filter((photo) => !!photo.url),
  }));
}

export const listJournal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("journal_entries")
      .select("id, title, body, memorial_id, kind, entry_at, visibility, created_at, updated_at")
      .eq("author_id", context.userId)
      .order("entry_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return hydrateEntries(data ?? []);
  });

export const createJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => entrySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { photos, ...fields } = data;
    ownedPhotoPaths(photos.map((photo) => photo.path), context.userId);
    if (fields.memorial_id) {
      const { data: memorial } = await context.supabase
        .from("memorials")
        .select("id")
        .eq("id", fields.memorial_id)
        .eq("owner_id", context.userId)
        .is("deleted_at", null)
        .maybeSingle();
      if (!memorial) throw new Error("Choose one of your own active memorials.");
    }
    const { data: row, error } = await context.supabase
      .from("journal_entries")
      .insert({ ...fields, author_id: context.userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    if (photos.length) {
      const { error: photoError } = await context.supabase.from("journal_photos").insert(
        photos.map((photo, position) => ({
          entry_id: row.id,
          storage_path: photo.path,
          caption: photo.caption?.trim() || null,
          position,
        })),
      );
      if (photoError) throw new Error(photoError.message);
    }
    return row;
  });

export const updateJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid(), ...entryFields }).refine((value) => value.visibility === "private" || !!value.memorial_id, {
    message: "Choose a memorial before sharing an entry publicly",
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { id, photos, ...fields } = data;
    ownedPhotoPaths(photos.map((photo) => photo.path), context.userId);
    if (fields.memorial_id) {
      const { data: memorial } = await context.supabase
        .from("memorials")
        .select("id")
        .eq("id", fields.memorial_id)
        .eq("owner_id", context.userId)
        .is("deleted_at", null)
        .maybeSingle();
      if (!memorial) throw new Error("Choose one of your own active memorials.");
    }
    const { data: updated, error } = await context.supabase
      .from("journal_entries")
      .update(fields)
      .eq("id", id)
      .eq("author_id", context.userId)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!updated) throw new Error("This journal entry is no longer available.");
    const { data: oldPhotos, error: oldPhotosError } = await context.supabase
      .from("journal_photos")
      .select("id, storage_path")
      .eq("entry_id", id);
    if (oldPhotosError) throw new Error(oldPhotosError.message);

    // Update retained attachments in place so a failed edit never wipes every photo first.
    const existingByPath = new Map((oldPhotos ?? []).map((photo) => [photo.storage_path, photo.id]));
    const retainedIds = new Set<string>();
    for (const [position, photo] of photos.entries()) {
      const existingId = existingByPath.get(photo.path);
      const values = { caption: photo.caption?.trim() || null, position };
      const result = existingId
        ? await context.supabase.from("journal_photos").update(values).eq("id", existingId).eq("entry_id", id)
        : await context.supabase.from("journal_photos").insert({
            entry_id: id,
            storage_path: photo.path,
            ...values,
          });
      if (result.error) throw new Error(result.error.message);
      if (existingId) retainedIds.add(existingId);
    }

    const removedRows = (oldPhotos ?? []).filter((photo) => !retainedIds.has(photo.id));
    if (removedRows.length) {
      const { error: deleteError } = await context.supabase
        .from("journal_photos")
        .delete()
        .in("id", removedRows.map((photo) => photo.id));
      if (deleteError) throw new Error(deleteError.message);
      await context.supabase.storage.from("journal-media").remove(removedRows.map((photo) => photo.storage_path));
    }
    return { ok: true };
  });

export const deleteJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: owned } = await context.supabase
      .from("journal_entries")
      .select("id")
      .eq("id", data.id)
      .eq("author_id", context.userId)
      .maybeSingle();
    if (!owned) throw new Error("This journal entry is no longer available.");
    const { data: photos } = await context.supabase.from("journal_photos").select("storage_path").eq("entry_id", data.id);
    const { error } = await context.supabase.from("journal_entries").delete().eq("id", data.id).eq("author_id", context.userId);
    if (error) throw new Error(error.message);
    const paths = (photos ?? []).map((photo) => photo.storage_path);
    if (paths.length) await context.supabase.storage.from("journal-media").remove(paths);
    return { ok: true };
  });

/** Only explicitly shared entries on a public memorial are exposed here. */
export const listPublicJournalEntries = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ memorial_id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { data: memorial } = await supabaseAdmin
      .from("memorials")
      .select("id, is_public, deleted_at")
      .eq("id", data.memorial_id)
      .eq("is_public", true)
      .is("deleted_at", null)
      .maybeSingle();
    if (!memorial) return [];
    const { data: rows, error } = await supabaseAdmin
      .from("journal_entries")
      .select("id, memorial_id, visibility, title, body, kind, entry_at")
      .eq("memorial_id", data.memorial_id)
      .eq("visibility", "public")
      .order("entry_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    const ids = (rows ?? []).map((row) => row.id);
    const { data: photoRows } = ids.length
      ? await supabaseAdmin.from("journal_photos").select("id, entry_id, storage_path, caption, position").in("entry_id", ids).order("position")
      : { data: [] as any[] };
    const signed = await signPhotos((photoRows ?? []) as PhotoRow[]);
    return (rows ?? []).filter((row) => journalEntryVisibleOnPublicMemorial(row, memorial)).map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      kind: row.kind,
      entry_at: row.entry_at,
      photos: ((photoRows ?? []) as PhotoRow[])
        .filter((photo) => photo.entry_id === row.id)
        .map((photo) => ({
          id: photo.id,
          url: signed.get(photo.storage_path) ?? "",
          caption: photo.caption,
          position: photo.position,
        }))
        .filter((photo) => !!photo.url),
    }));
  });
