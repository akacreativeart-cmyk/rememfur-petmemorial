ALTER TABLE public.journal_entries
  ADD COLUMN kind text NOT NULL DEFAULT 'memory',
  ADD COLUMN entry_at timestamp with time zone NOT NULL DEFAULT now(),
  ADD COLUMN visibility text NOT NULL DEFAULT 'private';

UPDATE public.journal_entries SET entry_at = created_at WHERE entry_at IS NULL;

ALTER TABLE public.journal_entries
  ADD CONSTRAINT journal_entries_kind_check CHECK (kind IN ('memory', 'letter', 'difficult_day', 'gratitude', 'free_writing')),
  ADD CONSTRAINT journal_entries_visibility_check CHECK (visibility IN ('private', 'public')),
  ADD CONSTRAINT journal_entries_public_memorial_check CHECK (visibility = 'private' OR memorial_id IS NOT NULL);

CREATE INDEX journal_entries_author_entry_at_idx ON public.journal_entries (author_id, entry_at DESC);
CREATE INDEX journal_entries_memorial_visibility_idx ON public.journal_entries (memorial_id, visibility, entry_at DESC);

ALTER TABLE public.memorial_photos
  ADD COLUMN position integer NOT NULL DEFAULT 0,
  ADD COLUMN updated_at timestamp with time zone NOT NULL DEFAULT now();
CREATE INDEX memorial_photos_memorial_position_idx ON public.memorial_photos (memorial_id, position, created_at);

CREATE TABLE public.journal_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL REFERENCES public.journal_entries(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  caption text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.journal_photos TO authenticated;
GRANT ALL ON public.journal_photos TO service_role;
ALTER TABLE public.journal_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authors view own journal photos" ON public.journal_photos
  FOR SELECT TO authenticated
  USING (entry_id IN (SELECT id FROM public.journal_entries WHERE author_id = (select auth.uid())));
CREATE POLICY "Authors add own journal photos" ON public.journal_photos
  FOR INSERT TO authenticated
  WITH CHECK (entry_id IN (SELECT id FROM public.journal_entries WHERE author_id = (select auth.uid())) AND storage_path LIKE ((select auth.uid())::text || '/%'));
CREATE POLICY "Authors update own journal photos" ON public.journal_photos
  FOR UPDATE TO authenticated
  USING (entry_id IN (SELECT id FROM public.journal_entries WHERE author_id = (select auth.uid())))
  WITH CHECK (entry_id IN (SELECT id FROM public.journal_entries WHERE author_id = (select auth.uid())) AND storage_path LIKE ((select auth.uid())::text || '/%'));
CREATE POLICY "Authors delete own journal photos" ON public.journal_photos
  FOR DELETE TO authenticated
  USING (entry_id IN (SELECT id FROM public.journal_entries WHERE author_id = (select auth.uid())));
CREATE INDEX journal_photos_entry_position_idx ON public.journal_photos (entry_id, position);

CREATE TABLE public.saved_keepsakes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_key text NOT NULL,
  item_name text NOT NULL,
  section text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_key)
);
GRANT SELECT, INSERT, DELETE ON public.saved_keepsakes TO authenticated;
GRANT ALL ON public.saved_keepsakes TO service_role;
ALTER TABLE public.saved_keepsakes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own saved keepsakes" ON public.saved_keepsakes
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users save own keepsakes" ON public.saved_keepsakes
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users remove own saved keepsakes" ON public.saved_keepsakes
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX saved_keepsakes_user_created_idx ON public.saved_keepsakes (user_id, created_at DESC);

CREATE POLICY "Owners read private journal media" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'journal-media' AND (select auth.uid())::text = (storage.foldername(name))[1]);
CREATE POLICY "Owners upload private journal media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'journal-media' AND (select auth.uid())::text = (storage.foldername(name))[1]);
CREATE POLICY "Owners update private journal media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'journal-media' AND (select auth.uid())::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'journal-media' AND (select auth.uid())::text = (storage.foldername(name))[1]);
CREATE POLICY "Owners delete private journal media" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'journal-media' AND (select auth.uid())::text = (storage.foldername(name))[1]);