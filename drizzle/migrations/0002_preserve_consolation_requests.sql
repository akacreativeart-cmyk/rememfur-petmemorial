CREATE TABLE public.consolation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  email text NOT NULL,
  recipient_name text,
  message text,
  keepsake_name text,
  source text NOT NULL,
  status text NOT NULL DEFAULT 'requested',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT INSERT ON public.consolation_requests TO anon, authenticated;
GRANT SELECT ON public.consolation_requests TO authenticated;
GRANT ALL ON public.consolation_requests TO service_role;
ALTER TABLE public.consolation_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Guests can leave consolation requests" ON public.consolation_requests
  FOR INSERT TO anon
  WITH CHECK (
    sender_id IS NULL
    AND status = 'requested'
    AND length(email) <= 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND (recipient_name IS NULL OR length(recipient_name) <= 80)
    AND (message IS NULL OR length(message) <= 1000)
    AND (keepsake_name IS NULL OR length(keepsake_name) <= 160)
    AND length(source) <= 80
  );
CREATE POLICY "Members can leave consolation requests" ON public.consolation_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (select auth.uid())
    AND status = 'requested'
    AND length(email) <= 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND (recipient_name IS NULL OR length(recipient_name) <= 80)
    AND (message IS NULL OR length(message) <= 1000)
    AND (keepsake_name IS NULL OR length(keepsake_name) <= 160)
    AND length(source) <= 80
  );
CREATE POLICY "Members read their own consolation requests" ON public.consolation_requests
  FOR SELECT TO authenticated
  USING (sender_id = (select auth.uid()));
CREATE INDEX consolation_requests_sender_created_idx ON public.consolation_requests (sender_id, created_at DESC);