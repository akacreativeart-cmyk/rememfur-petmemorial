CREATE POLICY "Owners manage photos update" ON public.memorial_photos
  FOR UPDATE TO authenticated
  USING (memorial_id IN (SELECT id FROM public.memorials WHERE owner_id = (select auth.uid())))
  WITH CHECK (memorial_id IN (SELECT id FROM public.memorials WHERE owner_id = (select auth.uid())));