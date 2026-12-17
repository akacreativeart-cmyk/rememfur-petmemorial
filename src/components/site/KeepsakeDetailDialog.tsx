import { useState, type ReactNode } from "react";
import { Heart } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WaitlistDialog } from "@/components/site/WaitlistDialog";

export type KeepsakeCatalogItem = { name: string; tag: string; price?: string; note?: string; img: string };

export function KeepsakeDetailDialog({ item, section, saved, onToggleSaved, trigger }: {
  item: KeepsakeCatalogItem;
  section: string;
  saved: boolean;
  onToggleSaved: () => void;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] max-w-xl overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-3xl">{item.name}</DialogTitle><DialogDescription>{item.tag}{item.note ? ` · ${item.note}` : ""}</DialogDescription></DialogHeader>
        <img src={item.img} alt={item.name} loading="lazy" className="aspect-[4/3] w-full bg-muted object-cover" />
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <p className="font-display text-xl text-foreground">{item.price ?? "Details coming soon"}</p>
          <Button type="button" variant="outline" onClick={onToggleSaved} aria-pressed={saved}><Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />{saved ? "Saved" : "Save keepsake"}</Button>
        </div>
        <div className="border-l-2 border-primary bg-secondary/60 p-4 text-sm leading-6 text-muted-foreground" role="note">
          <strong className="font-medium text-foreground">Catalog preview.</strong> This is a request list, not a live shop. No payment details are collected and no charge is made.
        </div>
        <WaitlistDialog itemName={item.name} section={section} trigger={<Button className="min-h-11 w-full">Request availability</Button>} />
      </DialogContent>
    </Dialog>
  );
}
