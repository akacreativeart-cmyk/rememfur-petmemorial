import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export type LightboxPhoto = { url: string; alt: string; caption?: string | null };

export function PhotoLightbox({ photos, startIndex = 0, open, onOpenChange, label = "Photo gallery" }: {
  photos: LightboxPhoto[];
  startIndex?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label?: string;
}) {
  const [index, setIndex] = useState(startIndex);
  useEffect(() => { if (open) setIndex(Math.min(startIndex, Math.max(0, photos.length - 1))); }, [open, startIndex, photos.length]);
  const photo = photos[index];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") setIndex((current) => (current - 1 + photos.length) % photos.length);
      if (event.key === "ArrowRight") setIndex((current) => (current + 1) % photos.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] max-w-5xl overflow-hidden border-border bg-background p-3 sm:p-5" showCloseButton={false}>
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <DialogDescription className="sr-only">Use the left and right arrow keys to browse photos.</DialogDescription>
        {photo && (
          <figure>
            <div className="relative flex max-h-[75svh] items-center justify-center bg-muted">
              <img src={photo.url} alt={photo.alt} className="max-h-[75svh] w-full object-contain" />
              <button type="button" aria-label="Close photo viewer" onClick={() => onOpenChange(false)} className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/65 text-white transition duration-500 hover:bg-black/80"><X className="h-5 w-5" /></button>
              {photos.length > 1 && (
                <>
                  <button type="button" aria-label="Previous photo" onClick={() => setIndex((index - 1 + photos.length) % photos.length)} className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition duration-500 hover:bg-black/75"><ChevronLeft className="h-5 w-5" /></button>
                  <button type="button" aria-label="Next photo" onClick={() => setIndex((index + 1) % photos.length)} className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition duration-500 hover:bg-black/75"><ChevronRight className="h-5 w-5" /></button>
                </>
              )}
            </div>
            <figcaption className="flex items-start justify-between gap-4 px-1 pt-3 text-sm text-muted-foreground">
              <span>{photo.caption || photo.alt}</span>
              {photos.length > 1 && <span className="shrink-0 tabular-nums">{index + 1} / {photos.length}</span>}
            </figcaption>
          </figure>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function PhotoGrid({ photos, label = "Photo gallery" }: { photos: LightboxPhoto[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((photo, photoIndex) => (
          <button key={`${photo.url}-${photoIndex}`} type="button" onClick={() => { setIndex(photoIndex); setOpen(true); }} className="group aspect-square overflow-hidden bg-muted text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label={`Open photo ${photoIndex + 1}: ${photo.alt}`}>
            <img src={photo.url} alt={photo.alt} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
          </button>
        ))}
      </div>
      <PhotoLightbox photos={photos} startIndex={index} open={open} onOpenChange={setOpen} label={label} />
    </>
  );
}
