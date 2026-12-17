import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { updatePost, type FeedPost } from "@/lib/feed.functions";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MultiPhotoUpload } from "@/components/site/MultiPhotoUpload";

export function EditPostDialog({ post }: { post: FeedPost }) {
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState(post.caption ?? "");
  const [images, setImages] = useState(post.images.length ? post.images : post.image_url ? [post.image_url] : []);
  const updateFn = useServerFn(updatePost);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: () => updateFn({ data: { id: post.id, caption: caption.trim() || null, image_urls: images } }),
    onSuccess: () => {
      toast.success("Your post has been updated.");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["profile-posts"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Edit post" className="h-9 w-9"><Pencil className="h-4 w-4" /></Button></DialogTrigger>
      <DialogContent className="max-h-[90svh] max-w-xl overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-2xl">Edit your memory</DialogTitle><DialogDescription>Your changes will appear wherever this post is shown.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (caption.trim() || images.length) save.mutate(); }}>
          <div><Label htmlFor={`edit-caption-${post.id}`}>Your words</Label><Textarea id={`edit-caption-${post.id}`} rows={5} maxLength={2000} value={caption} onChange={(event) => setCaption(event.target.value)} className="mt-1" /></div>
          <div><Label>Photos</Label><MultiPhotoUpload className="mt-2" value={images} onChange={setImages} bucket="gallery" max={6} /></div>
          <Button type="submit" disabled={save.isPending || (!caption.trim() && !images.length)} className="min-h-11 w-full">{save.isPending ? "Saving…" : "Save changes"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
