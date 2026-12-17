import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type PrivatePhotoValue = { path: string; url: string; caption: string };

export function PrivatePhotoUpload({
  value,
  onChange,
  max = 6,
}: {
  value: PrivatePhotoValue[];
  onChange: (photos: PrivatePhotoValue[]) => void;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pending, setPending] = useState<string[]>([]);
  const remaining = Math.max(0, max - value.length);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) {
      toast.error("Please sign in before adding a photo.");
      return;
    }
    const selected = Array.from(files).slice(0, remaining);
    const invalid = selected.find((file) => !file.type.startsWith("image/") || file.size > 10 * 1024 * 1024);
    if (invalid) {
      toast.error(`${invalid.name}: choose an image under 10 MB.`);
      return;
    }
    if (files.length > remaining) toast.info(`Up to ${max} photos can be kept with one entry.`);
    setPending(selected.map((file) => file.name));
    const results = await Promise.all(
      selected.map(async (file) => {
        const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `${userId}/${crypto.randomUUID()}.${extension || "jpg"}`;
        const { error } = await supabase.storage.from("journal-media").upload(path, file, {
          contentType: file.type,
          cacheControl: "3600",
        });
        if (error) return { name: file.name, error: error.message };
        const { data: signed, error: signError } = await supabase.storage.from("journal-media").createSignedUrl(path, 60 * 60);
        if (signError) return { name: file.name, error: signError.message };
        return { name: file.name, photo: { path, url: signed.signedUrl, caption: "" } };
      }),
    );
    setPending([]);
    const added = results.flatMap((result) => ("photo" in result && result.photo ? [result.photo] : []));
    results.forEach((result) => {
      if ("error" in result && result.error) toast.error(`${result.name}: ${result.error}`);
    });
    if (added.length) onChange([...value, ...added].slice(0, max));
    if (inputRef.current) inputRef.current.value = "";
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) return;
    next[index] = swap;
    next[target] = current;
    onChange(next);
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        {value.map((photo, index) => (
          <div key={photo.path} className="min-w-0 border border-border bg-background p-2">
            <div className="relative aspect-[4/3] overflow-hidden bg-muted">
              <img src={photo.url} alt={photo.caption || "Private journal attachment"} className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
                className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white transition duration-500 hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="mt-2 block text-xs text-muted-foreground">
              Caption or alt text
              <input
                value={photo.caption}
                maxLength={240}
                onChange={(event) => onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, caption: event.target.value } : item))}
                className="mt-1 min-h-10 w-full px-3 text-sm"
                placeholder="What are we seeing?"
              />
            </label>
            <div className="mt-1 flex justify-end gap-1">
              <button type="button" aria-label={`Move photo ${index + 1} left`} disabled={index === 0} onClick={() => move(index, -1)} className="flex h-9 w-9 items-center justify-center disabled:opacity-30"><ArrowLeft className="h-4 w-4" /></button>
              <button type="button" aria-label={`Move photo ${index + 1} right`} disabled={index === value.length - 1} onClick={() => move(index, 1)} className="flex h-9 w-9 items-center justify-center disabled:opacity-30"><ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
        {pending.map((name) => (
          <div key={name} className="flex min-h-32 items-center justify-center gap-2 border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground" role="status">
            <Loader2 className="h-4 w-4 animate-spin" /> Uploading {name}
          </div>
        ))}
      </div>
      {remaining > 0 && (
        <label className="mt-3 flex min-h-12 cursor-pointer items-center justify-center gap-2 border border-dashed border-input bg-secondary/50 px-4 text-sm text-foreground transition duration-500 hover:bg-secondary focus-within:outline-2 focus-within:outline-ring">
          <ImagePlus className="h-4 w-4" /> Add private photos
          <input ref={inputRef} type="file" accept="image/*" multiple className="sr-only" onChange={(event) => handleFiles(event.target.files)} disabled={pending.length > 0} />
        </label>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Stored privately. Up to {max} images, 10 MB each. Public sharing is always your choice.</p>
    </div>
  );
}
