import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const lightCandle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      memorial_id: z.string().uuid(),
      message: z.string().max(500).nullable().optional(),
      lit_by_name: z.string().max(80).nullable().optional(),
    }).parse(input)
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("candles").insert({
      memorial_id: data.memorial_id,
      lit_by: userId,
      message: data.message ?? null,
      lit_by_name: data.lit_by_name ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const postMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      memorial_id: z.string().uuid(),
      body: z.string().min(1).max(2000),
    }).parse(input)
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("messages").insert({
      memorial_id: data.memorial_id,
      author_id: userId,
      body: data.body,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listMyCandles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("candles")
      .select("id, message, created_at, memorial_id, memorials!inner(slug, pet_name)")
      .eq("lit_by", context.userId)
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row: any) => ({
      id: row.id as string,
      message: row.message as string | null,
      created_at: row.created_at as string,
      memorial_id: row.memorial_id as string,
      memorial_slug: row.memorials?.slug as string,
      pet_name: row.memorials?.pet_name as string,
    }));
  });

export const leaveFlower = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      memorial_id: z.string().uuid(),
      flower: z.enum(["rose", "lily", "daisy", "sunflower", "tulip", "forgetmenot", "stone", "star"]).default("rose"),
      message: z.string().max(300).nullable().optional(),
    }).parse(input)
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: prof } = await supabase
      .from("profiles").select("display_name").eq("id", userId).maybeSingle();
    const { error } = await supabase.from("memorial_flowers").insert({
      memorial_id: data.memorial_id,
      left_by: userId,
      left_by_name: prof?.display_name ?? null,
      flower: data.flower,
      message: data.message?.trim() || null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
