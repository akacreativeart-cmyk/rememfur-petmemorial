import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const itemSchema = z.object({
  item_key: z.string().trim().min(1).max(180),
  item_name: z.string().trim().min(1).max(160),
  section: z.string().trim().min(1).max(80),
});

export const listSavedKeepsakes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("saved_keepsakes")
      .select("item_key, item_name, section, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const toggleSavedKeepsake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => itemSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: existing, error: readError } = await context.supabase
      .from("saved_keepsakes")
      .select("id")
      .eq("user_id", context.userId)
      .eq("item_key", data.item_key)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (existing) {
      const { error } = await context.supabase.from("saved_keepsakes").delete().eq("id", existing.id).eq("user_id", context.userId);
      if (error) throw new Error(error.message);
      return { saved: false };
    }
    const { error } = await context.supabase.from("saved_keepsakes").insert({ ...data, user_id: context.userId });
    if (error) throw new Error(error.message);
    return { saved: true };
  });
