export function memorialVisibleTo(
  memorial: { is_public: boolean; deleted_at: string | null; owner_id: string | null },
  viewerId: string | null,
) {
  if (memorial.deleted_at !== null) return false;
  return memorial.is_public || (!!viewerId && memorial.owner_id === viewerId);
}

export function journalEntryVisibleOnPublicMemorial(
  entry: { memorial_id: string | null; visibility: string },
  memorial: { id: string; is_public: boolean; deleted_at: string | null },
) {
  return memorial.is_public && memorial.deleted_at === null && entry.memorial_id === memorial.id && entry.visibility === "public";
}
