import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { slugify, withRandomSuffix } from "./slug";
import { memorialVisibleTo } from "./visibility";

const OPTIONAL_STR = z.string().max(120).nullable().optional();

const PUBLIC_MEMORIAL_FIELDS = "id, owner_id, slug, pet_name, species, breed, nickname, pronouns, approx_age, birth_date, passing_date, epitaph, story, hero_image_url, transformed_image_url, transform_style, is_public, location_city, location, created_at";

async function optionalViewerId() {
  try {
    const header = getRequest()?.headers.get("authorization");
    if (!header?.startsWith("Bearer ")) return null;
    const { data, error } = await supabaseAdmin.auth.getClaims(header.slice(7).trim());
    return error ? null : data?.claims?.sub ?? null;
  } catch {
    return null;
  }
}

const createSchema = z.object({
  pet_name: z.string().min(1).max(80),
  species: z.enum(["dog", "cat", "other"]),
  birth_date: z.string().nullable().optional(),
  passing_date: z.string().nullable().optional(),
  epitaph: z.string().max(200).nullable().optional(),
  story: z.string().max(5000).nullable().optional(),
  hero_image_url: z.string().url().nullable().optional(),
  transformed_image_url: z.string().url().nullable().optional(),
  transform_style: z.string().nullable().optional(),
  is_public: z.boolean().default(true),
  // New optional fields (added additive; used by AI + Their Sky + gentle copy)
  breed: OPTIONAL_STR,
  nickname: OPTIONAL_STR,
  pronouns: OPTIONAL_STR,
  approx_age: OPTIONAL_STR,
  location: OPTIONAL_STR,
  // Extra gallery photos captured during the create flow.
  gallery_urls: z.array(z.string().url()).max(6).optional(),
});

export const createMemorial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => createSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { gallery_urls, ...fields } = data;
    const slug = withRandomSuffix(slugify(fields.pet_name));
    const { data: row, error } = await supabase
      .from("memorials")
      .insert({ ...fields, owner_id: userId, slug })
      .select("id, slug")
      .single();
    if (error) throw new Error(error.message);

    // Seed the gallery with any uploaded photos so `memorial_photos` reflects reality.
    const photoRows: Array<{ memorial_id: string; image_url: string; caption?: string | null }> = [];
    if (fields.hero_image_url) {
      photoRows.push({ memorial_id: row!.id, image_url: fields.hero_image_url, caption: "Original photo" });
    }
    if (fields.transformed_image_url && fields.transformed_image_url !== fields.hero_image_url) {
      photoRows.push({ memorial_id: row!.id, image_url: fields.transformed_image_url, caption: "Painted portrait" });
    }
    (gallery_urls ?? []).forEach((url) => {
      if (url !== fields.hero_image_url) photoRows.push({ memorial_id: row!.id, image_url: url, caption: null });
    });
    if (photoRows.length) {
      // best-effort — never fail the whole create because of a gallery hiccup
      await supabase.from("memorial_photos").insert(photoRows);
    }

    return row!;
  });

/**
 * Add a single photo to an existing memorial gallery. Owner-only via RLS.
 */
export const addMemorialPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { memorial_id: string; image_url: string; caption?: string | null }) =>
    z
      .object({
        memorial_id: z.string().uuid(),
        image_url: z.string().url(),
        caption: z.string().max(200).nullable().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("memorial_photos").insert({
      memorial_id: data.memorial_id,
      image_url: data.image_url,
      caption: data.caption ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listGardenMemorials = createServerFn({ method: "GET" })
  .inputValidator((input: { species?: string; q?: string } | undefined) => input ?? {})
  .handler(async ({ data }) => {
    let q = supabaseAdmin
      .from("memorials")
      .select("id, slug, pet_name, species, birth_date, passing_date, epitaph, hero_image_url, transformed_image_url, created_at")
      .eq("is_public", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(60);
    if (data.species && data.species !== "all") q = q.eq("species", data.species);
    if (data.q) q = q.ilike("pet_name", `%${data.q}%`);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);

    // attach candle counts
    const ids = (rows ?? []).map((r) => r.id);
    let counts: Record<string, number> = {};
    if (ids.length) {
      const { data: candleRows } = await supabaseAdmin
        .from("candles")
        .select("memorial_id")
        .eq("is_hidden", false)
        .in("memorial_id", ids);
      (candleRows ?? []).forEach((c) => {
        counts[c.memorial_id] = (counts[c.memorial_id] ?? 0) + 1;
      });
    }
    return (rows ?? []).map((r) => ({ ...r, candle_count: counts[r.id] ?? 0 }));
  });

export const getMemorialBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => z.object({ slug: z.string().min(1) }).parse(input))
  .handler(async ({ data }) => {
    const viewerId = await optionalViewerId();
    const { data: memorial, error } = await supabaseAdmin
      .from("memorials")
      .select(`${PUBLIC_MEMORIAL_FIELDS}, deleted_at`)
      .eq("slug", data.slug)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!memorial || !memorialVisibleTo(memorial, viewerId)) return null;
    const { deleted_at: _privateDeletionMarker, ...publicMemorial } = memorial;

    const [{ data: photos }, { data: candles }, { data: messages }] = await Promise.all([
      supabaseAdmin.from("memorial_photos").select("id, memorial_id, image_url, caption, position, created_at").eq("memorial_id", memorial.id).order("position").order("created_at"),
      supabaseAdmin.from("candles").select("id, lit_by_name, message, created_at").eq("memorial_id", memorial.id).eq("is_hidden", false).order("created_at", { ascending: false }),
      supabaseAdmin.from("messages").select("id, body, author_id, created_at").eq("memorial_id", memorial.id).eq("is_hidden", false).order("created_at", { ascending: false }),
    ]);

    // author display names
    const authorIds = Array.from(new Set((messages ?? []).map((m) => m.author_id)));
    let nameMap: Record<string, string> = {};
    if (authorIds.length) {
      const { data: profs } = await supabaseAdmin.from("profiles").select("id, display_name").in("id", authorIds);
      (profs ?? []).forEach((p) => { nameMap[p.id] = p.display_name ?? "A friend"; });
    }

    return {
      memorial: publicMemorial,
      photos: photos ?? [],
      candles: candles ?? [],
      messages: (messages ?? []).map((m) => ({ ...m, author_name: nameMap[m.author_id] ?? "A friend" })),
    };
  });

export const listMyMemorials = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("memorials")
      .select("id, slug, pet_name, species, breed, passing_date, hero_image_url, transformed_image_url, is_public, created_at")
      .eq("owner_id", userId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const softDeleteMemorial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) =>
    z.object({ id: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("memorials")
      // also unpublish so RLS stops serving the row to non-owners
      .update({ deleted_at: new Date().toISOString(), is_public: false })
      .eq("id", data.id)
      .eq("owner_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const updateSchema = z.object({
  slug: z.string().min(1),
  pet_name: z.string().min(1).max(80),
  species: z.enum(["dog", "cat", "other"]),
  birth_date: z.string().nullable().optional(),
  passing_date: z.string().nullable().optional(),
  epitaph: z.string().max(200).nullable().optional(),
  story: z.string().max(5000).nullable().optional(),
  hero_image_url: z.string().url().nullable().optional(),
  is_public: z.boolean(),
  breed: OPTIONAL_STR,
  nickname: OPTIONAL_STR,
  pronouns: OPTIONAL_STR,
  approx_age: OPTIONAL_STR,
  location: OPTIONAL_STR,
});

export const getMyMemorialBySlug = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { slug: string }) =>
    z.object({ slug: z.string().min(1) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("memorials")
      .select("*")
      .eq("slug", data.slug)
      .eq("owner_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return row;
  });

export const updateMemorial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => updateSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { slug, ...patch } = data;
    const { error } = await supabase
      .from("memorials")
      .update(patch)
      .eq("slug", slug)
      .eq("owner_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listArchivedMemorials = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("memorials")
      .select("id, slug, pet_name, species, hero_image_url, deleted_at")
      .eq("owner_id", context.userId)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const restoreMemorial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("memorials")
      .update({ deleted_at: null })
      .eq("id", data.id)
      .eq("owner_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMemorial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) =>
    z.object({ id: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("memorials")
      .delete()
      .eq("id", data.id)
      .eq("owner_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listMyMemorialPhotos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { memorial_id: string }) =>
    z.object({ memorial_id: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Verify ownership first
    const { data: mem } = await supabase
      .from("memorials")
      .select("id")
      .eq("id", data.memorial_id)
      .eq("owner_id", userId)
      .maybeSingle();
    if (!mem) throw new Error("Not your memorial");
    const { data: photos, error } = await supabase
      .from("memorial_photos")
      .select("id, image_url, caption, position, created_at")
      .eq("memorial_id", data.memorial_id)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return photos ?? [];
  });

export const updateMemorialPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    photo_id: z.string().uuid(),
    caption: z.string().max(240).nullable().optional(),
    position: z.number().int().min(0).max(1000),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: updated, error } = await context.supabase
      .from("memorial_photos")
      .update({ caption: data.caption?.trim() || null, position: data.position, updated_at: new Date().toISOString() })
      .eq("id", data.photo_id)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!updated) throw new Error("This photo could not be updated.");
    return { ok: true };
  });

export const deleteMemorialPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { photo_id: string }) =>
    z.object({ photo_id: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase
      .from("memorial_photos")
      .delete()
      .eq("id", data.photo_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
