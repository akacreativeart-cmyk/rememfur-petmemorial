import { createFileRoute, useNavigate, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Archive, ArrowDown, ArrowLeft, ArrowUp, ImagePlus, Loader2, Save, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { addMemorialPhoto, deleteMemorial, deleteMemorialPhoto, getMyMemorialBySlug, listMyMemorialPhotos, softDeleteMemorial, updateMemorial, updateMemorialPhoto } from "@/lib/memorials.functions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PhotoLightbox } from "@/components/site/PhotoLightbox";

export const Route = createFileRoute("/_authenticated/memorial/$slug/edit")({
  component: EditMemorialPage,
  loader: async ({ params }) => {
    const memorial = await getMyMemorialBySlug({ data: { slug: params.slug } });
    if (!memorial) throw notFound();
    return memorial;
  },
  errorComponent: ({ error }: ErrorComponentProps) => <div role="alert" className="border-l-2 border-destructive p-5"><h1 className="font-display text-2xl">This memorial could not be opened.</h1><p className="mt-2 text-sm text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p><Link to="/dashboard" className="mt-4 inline-block text-primary underline">Return to your home</Link></div>,
  notFoundComponent: () => <div><h1 className="font-display text-3xl">Memorial not found.</h1><Link to="/dashboard" className="mt-4 inline-block text-primary underline">Return to your home</Link></div>,
  head: ({ loaderData }) => ({ meta: [
    { title: `Edit ${loaderData?.pet_name ?? "memorial"} — Rememfur` },
    { name: "description", content: "Edit your pet memorial, portrait, gallery and visibility." },
    { property: "og:title", content: `Edit ${loaderData?.pet_name ?? "memorial"} — Rememfur` },
    { property: "og:description", content: "Care for your pet's memorial and photographs." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});

function EditMemorialPage() {
  const memorial = Route.useLoaderData();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const updateFn = useServerFn(updateMemorial);
  const archiveFn = useServerFn(softDeleteMemorial);
  const permanentDeleteFn = useServerFn(deleteMemorial);
  const photosFn = useServerFn(listMyMemorialPhotos);
  const addPhotoFn = useServerFn(addMemorialPhoto);
  const updatePhotoFn = useServerFn(updateMemorialPhoto);
  const deletePhotoFn = useServerFn(deleteMemorialPhoto);

  const [petName, setPetName] = useState(memorial.pet_name);
  const [species, setSpecies] = useState<"dog" | "cat" | "other">((memorial.species ?? "other") as "dog" | "cat" | "other");
  const [breed, setBreed] = useState(memorial.breed ?? "");
  const [birthDate, setBirthDate] = useState(memorial.birth_date ?? "");
  const [passingDate, setPassingDate] = useState(memorial.passing_date ?? "");
  const [epitaph, setEpitaph] = useState(memorial.epitaph ?? "");
  const [story, setStory] = useState(memorial.story ?? "");
  const [heroUrl, setHeroUrl] = useState(memorial.hero_image_url ?? "");
  const [isPublic, setIsPublic] = useState(!!memorial.is_public);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [portraitUploading, setPortraitUploading] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const photosQuery = useQuery({ queryKey: ["mine-photos", memorial.id], queryFn: () => photosFn({ data: { memorial_id: memorial.id } }) });
  const photos = photosQuery.data ?? [];

  const refreshPhotos = () => qc.invalidateQueries({ queryKey: ["mine-photos", memorial.id] });
  const addPhoto = useMutation({ mutationFn: (imageUrl: string) => addPhotoFn({ data: { memorial_id: memorial.id, image_url: imageUrl } }) });
  const updatePhoto = useMutation({
    mutationFn: (input: { photoId: string; caption: string | null; position: number }) => updatePhotoFn({ data: { photo_id: input.photoId, caption: input.caption, position: input.position } }),
    onSuccess: refreshPhotos,
    onError: (error: Error) => toast.error(error.message),
  });
  const deletePhoto = useMutation({
    mutationFn: (photoId: string) => deletePhotoFn({ data: { photo_id: photoId } }),
    onSuccess: () => { toast.success("Photo removed from the gallery."); refreshPhotos(); },
    onError: (error: Error) => toast.error(error.message),
  });

  async function uploadToGallery(file: File) {
    if (!user) throw new Error("Please sign in again.");
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error("Choose an image under 10 MB.");
    const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${user.id}/${memorial.id}-${crypto.randomUUID()}.${extension || "jpg"}`;
    const { error } = await supabase.storage.from("gallery").upload(path, file, { contentType: file.type });
    if (error) throw new Error(error.message);
    return supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
  }

  async function handlePhotoUpload(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files).slice(0, 8);
    setUploadingCount(selected.length);
    const results = await Promise.all(selected.map(async (file) => {
      try {
        const url = await uploadToGallery(file);
        await addPhoto.mutateAsync(url);
        return { name: file.name };
      } catch (error) {
        return { name: file.name, error: error instanceof Error ? error.message : "Upload failed" };
      }
    }));
    setUploadingCount(0);
    results.forEach((result) => { if (result.error) toast.error(`${result.name}: ${result.error}`); });
    if (results.some((result) => !result.error)) toast.success("Your photos are now in the gallery.");
    refreshPhotos();
  }

  async function handlePortrait(file: File | undefined) {
    if (!file) return;
    setPortraitUploading(true);
    try {
      setHeroUrl(await uploadToGallery(file));
      toast.success("Portrait ready. Save your changes to keep it.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The portrait could not be uploaded.");
    } finally {
      setPortraitUploading(false);
    }
  }

  const save = useMutation({
    mutationFn: () => updateFn({ data: {
      slug: memorial.slug,
      pet_name: petName.trim(),
      species,
      breed: breed.trim() || null,
      birth_date: birthDate || null,
      passing_date: passingDate || null,
      epitaph: epitaph.trim() || null,
      story: story.trim() || null,
      hero_image_url: heroUrl || null,
      is_public: isPublic,
    } }),
    onSuccess: () => {
      toast.success("Memorial updated.");
      qc.invalidateQueries({ queryKey: ["my-memorials"] });
      qc.invalidateQueries({ queryKey: ["memorial", memorial.slug] });
      navigate({ to: "/memorial/$slug", params: { slug: memorial.slug } });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const archive = useMutation({
    mutationFn: () => archiveFn({ data: { id: memorial.id } }),
    onSuccess: () => {
      toast.success(`${memorial.pet_name}'s memorial is archived. You can restore it from your home.`);
      qc.invalidateQueries({ queryKey: ["my-memorials"] });
      qc.invalidateQueries({ queryKey: ["archived-memorials"] });
      navigate({ to: "/dashboard" });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const permanentDelete = useMutation({
    mutationFn: () => permanentDeleteFn({ data: { id: memorial.id } }),
    onSuccess: () => {
      toast.success("The memorial and its connected content were permanently deleted.");
      qc.invalidateQueries({ queryKey: ["my-memorials"] });
      navigate({ to: "/dashboard", replace: true });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  async function movePhoto(index: number, direction: -1 | 1) {
    const target = index + direction;
    const current = photos[index];
    const swap = photos[target];
    if (!current || !swap) return;
    try {
      await Promise.all([
        updatePhoto.mutateAsync({ photoId: current.id, caption: current.caption, position: target }),
        updatePhoto.mutateAsync({ photoId: swap.id, caption: swap.caption, position: index }),
      ]);
      refreshPhotos();
    } catch { /* The mutation reports the actual error. */ }
  }

  return (
    <div className="animate-fade-in">
      <Link to="/memorial/$slug" params={{ slug: memorial.slug }} className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back to memorial</Link>
      <header className="mt-3 border-b border-border pb-6">
        <p className="eyebrow">Your memorial</p>
        <h1 className="mt-2 font-display text-4xl text-foreground">Care for {memorial.pet_name}'s page</h1>
        <p className="mt-2 text-sm text-muted-foreground">Nothing changes publicly until you save.</p>
      </header>

      <form className="mt-8 space-y-8" onSubmit={(event) => { event.preventDefault(); if (petName.trim()) save.mutate(); }}>
        <section aria-labelledby="memorial-details-heading">
          <h2 id="memorial-details-heading" className="font-display text-2xl">Their story</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div><Label htmlFor="pn">Their name</Label><Input id="pn" required maxLength={80} value={petName} onChange={(event) => setPetName(event.target.value)} className="mt-1 min-h-11" /></div>
            <div><Label htmlFor="sp">Species</Label><select id="sp" value={species} onChange={(event) => setSpecies(event.target.value as "dog" | "cat" | "other")} className="mt-1 min-h-11 w-full px-3 text-sm"><option value="dog">Dog</option><option value="cat">Cat</option><option value="other">Other</option></select></div>
            <div><Label htmlFor="breed">Breed or description <span className="font-normal text-muted-foreground">(optional)</span></Label><Input id="breed" maxLength={120} value={breed} onChange={(event) => setBreed(event.target.value)} className="mt-1 min-h-11" /></div>
            <div className="hidden md:block" aria-hidden="true" />
            <div><Label htmlFor="bd">Birth date</Label><Input id="bd" type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} className="mt-1 min-h-11" /></div>
            <div><Label htmlFor="pd">Passing date</Label><Input id="pd" type="date" value={passingDate} onChange={(event) => setPassingDate(event.target.value)} className="mt-1 min-h-11" /></div>
            <div className="md:col-span-2"><Label htmlFor="ep">A short remembrance</Label><Input id="ep" maxLength={200} value={epitaph} onChange={(event) => setEpitaph(event.target.value)} className="mt-1 min-h-11" /></div>
            <div className="md:col-span-2"><Label htmlFor="st">Their obituary and story</Label><Textarea id="st" rows={8} maxLength={5000} value={story} onChange={(event) => setStory(event.target.value)} placeholder="Who they were, what you loved, the life you shared…" className="mt-1 leading-7" /></div>
          </div>
        </section>

        <section className="border-t border-border pt-7" aria-labelledby="portrait-heading">
          <h2 id="portrait-heading" className="font-display text-2xl">Portrait and cover</h2>
          <div className="mt-4 grid items-end gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
            <div className="flex aspect-square items-center justify-center overflow-hidden bg-muted">{heroUrl ? <img src={heroUrl} alt={`Current portrait of ${petName}`} className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7 text-muted-foreground" />}</div>
            <label className="btn-quiet min-h-12 cursor-pointer self-end"><Upload className="h-4 w-4" />{portraitUploading ? "Uploading portrait…" : heroUrl ? "Replace portrait" : "Add a portrait"}<input type="file" accept="image/*" className="sr-only" onChange={(event) => handlePortrait(event.target.files?.[0])} disabled={portraitUploading} /></label>
          </div>
        </section>

        <section className="flex items-center justify-between gap-4 border-y border-border py-5">
          <div><Label htmlFor="memorial-public" className="text-base">Public memorial</Label><p className="mt-1 text-xs leading-5 text-muted-foreground">Public pages can be shared and may receive candles and condolences. Private pages are visible only to you.</p></div>
          <Switch id="memorial-public" checked={isPublic} onCheckedChange={setIsPublic} aria-label="Make this memorial public" />
        </section>

        <section className="border-t border-border pt-7" aria-labelledby="gallery-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 id="gallery-heading" className="font-display text-2xl">Gallery</h2><p className="mt-1 text-xs text-muted-foreground">Add captions, arrange the order, or open a photo full screen.</p></div>
            <label className="btn-quiet min-h-11 cursor-pointer"><Upload className="h-4 w-4" />{uploadingCount ? `Uploading ${uploadingCount}…` : "Add photos"}<input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => handlePhotoUpload(event.target.files)} disabled={uploadingCount > 0} /></label>
          </div>
          {photosQuery.isLoading ? <div className="mt-5 h-40 animate-pulse bg-muted" role="status" aria-label="Loading gallery" /> : photosQuery.isError ? <div className="mt-5 border-l-2 border-destructive p-4" role="alert"><p className="text-sm">The gallery could not be loaded.</p><Button variant="outline" className="mt-3" onClick={() => photosQuery.refetch()}>Try again</Button></div> : photos.length === 0 ? (
            <div className="mt-5 border border-dashed border-border p-10 text-center"><ImagePlus className="mx-auto h-6 w-6 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">No gallery photos yet. Add a favourite moment when you're ready.</p></div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo, index) => (
                <article key={photo.id} className="min-w-0 border border-border bg-card p-2">
                  <button type="button" className="relative block aspect-square w-full overflow-hidden bg-muted" onClick={() => setLightboxIndex(index)} aria-label={`Open gallery photo ${index + 1}`}><img src={photo.image_url} alt={photo.caption ?? `${petName}, gallery photo ${index + 1}`} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]" /></button>
                  <Label htmlFor={`caption-${photo.id}`} className="mt-2 text-xs">Caption and alt text</Label>
                  <Input id={`caption-${photo.id}`} defaultValue={photo.caption ?? ""} maxLength={240} onBlur={(event) => { if (event.target.value !== (photo.caption ?? "")) updatePhoto.mutate({ photoId: photo.id, caption: event.target.value.trim() || null, position: index }); }} className="mt-1 min-h-10 text-xs" />
                  <div className="mt-1 flex items-center justify-between">
                    <div className="flex"><Button type="button" variant="ghost" size="icon" disabled={index === 0 || updatePhoto.isPending} onClick={() => movePhoto(index, -1)} aria-label={`Move photo ${index + 1} up`}><ArrowUp className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" disabled={index === photos.length - 1 || updatePhoto.isPending} onClick={() => movePhoto(index, 1)} aria-label={`Move photo ${index + 1} down`}><ArrowDown className="h-4 w-4" /></Button></div>
                    <Button type="button" variant="ghost" size="icon" disabled={deletePhoto.isPending} onClick={() => deletePhoto.mutate(photo.id)} aria-label={`Remove gallery photo ${index + 1}`}><X className="h-4 w-4" /></Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <div className="flex flex-wrap gap-2">
            <AlertDialog><AlertDialogTrigger asChild><Button type="button" variant="outline"><Archive className="h-4 w-4" /> Archive</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Archive {memorial.pet_name}'s memorial?</AlertDialogTitle><AlertDialogDescription>It will become private and disappear from your active memorials. You can restore it from your personal home at any time.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep active</AlertDialogCancel><AlertDialogAction onClick={() => archive.mutate()}>Archive memorial</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
            <AlertDialog><AlertDialogTrigger asChild><Button type="button" variant="outline" className="border-destructive/40 text-destructive"><Trash2 className="h-4 w-4" /> Delete permanently</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Permanently delete this memorial?</AlertDialogTitle><AlertDialogDescription>This removes the memorial and its connected candles, messages, gallery records and tributes. This cannot be undone. Consider archiving instead.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" disabled={permanentDelete.isPending} onClick={() => permanentDelete.mutate()}>Delete permanently</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
          </div>
          <div className="flex gap-2"><Link to="/memorial/$slug" params={{ slug: memorial.slug }} className="btn-quiet">Cancel</Link><Button type="submit" disabled={save.isPending || !petName.trim() || uploadingCount > 0 || portraitUploading} className="min-h-11"><Save className="h-4 w-4" />{save.isPending ? "Saving…" : "Save changes"}</Button></div>
        </div>
      </form>

      <PhotoLightbox photos={photos.map((photo, index) => ({ url: photo.image_url, alt: photo.caption ?? `${petName}, gallery photo ${index + 1}`, caption: photo.caption }))} startIndex={lightboxIndex ?? 0} open={lightboxIndex !== null} onOpenChange={(open) => { if (!open) setLightboxIndex(null); }} label={`${petName}'s gallery`} />
    </div>
  );
}
