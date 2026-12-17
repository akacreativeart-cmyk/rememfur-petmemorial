import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  recipient_name: z.string().trim().max(80).nullable().optional(),
  message: z.string().trim().max(1000).nullable().optional(),
  keepsake_name: z.string().trim().max(160).nullable().optional(),
  source: z.string().trim().min(1).max(80),
});

async function optionalSenderId() {
  try {
    const header = getRequest()?.headers.get("authorization");
    if (!header?.startsWith("Bearer ")) return null;
    const { data, error } = await supabaseAdmin.auth.getClaims(header.slice(7).trim());
    return error ? null : data?.claims?.sub ?? null;
  } catch {
    return null;
  }
}

/** Stores a real request. Email delivery and checkout are intentionally not implied. */
export const requestConsolation = createServerFn({ method: "POST" })
  .inputValidator((input) => requestSchema.parse(input))
  .handler(async ({ data }) => {
    const senderId = await optionalSenderId();
    const { data: row, error } = await supabaseAdmin
      .from("consolation_requests")
      .insert({
        sender_id: senderId,
        email: data.email,
        recipient_name: data.recipient_name || null,
        message: data.message || null,
        keepsake_name: data.keepsake_name || null,
        source: data.source,
      })
      .select("id, status, created_at")
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const listMyConsolationRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("consolation_requests")
      .select("id, email, recipient_name, message, keepsake_name, source, status, created_at")
      .eq("sender_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });
