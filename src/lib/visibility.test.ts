import { describe, expect, it } from "vitest";
import { journalEntryVisibleOnPublicMemorial, memorialVisibleTo } from "./visibility";

const publicMemorial = { id: "memorial-1", is_public: true, deleted_at: null, owner_id: "owner-1" };

describe("memorial visibility", () => {
  it("allows only the owner to open a private memorial", () => {
    const privateMemorial = { ...publicMemorial, is_public: false };
    expect(memorialVisibleTo(privateMemorial, "owner-1")).toBe(true);
    expect(memorialVisibleTo(privateMemorial, "someone-else")).toBe(false);
    expect(memorialVisibleTo(privateMemorial, null)).toBe(false);
  });

  it("never exposes an archived memorial", () => {
    expect(memorialVisibleTo({ ...publicMemorial, deleted_at: "2026-01-01" }, "owner-1")).toBe(false);
  });
});

describe("journal public sharing", () => {
  it("never exposes a private diary entry on a public memorial", () => {
    expect(journalEntryVisibleOnPublicMemorial({ memorial_id: "memorial-1", visibility: "private" }, publicMemorial)).toBe(false);
  });

  it("exposes only an explicitly shared entry on the matching public memorial", () => {
    expect(journalEntryVisibleOnPublicMemorial({ memorial_id: "memorial-1", visibility: "public" }, publicMemorial)).toBe(true);
    expect(journalEntryVisibleOnPublicMemorial({ memorial_id: "memorial-1", visibility: "public" }, { ...publicMemorial, is_public: false })).toBe(false);
    expect(journalEntryVisibleOnPublicMemorial({ memorial_id: "another", visibility: "public" }, publicMemorial)).toBe(false);
  });
});
