import { describe, expect, it } from "vitest";
import { errorText } from "@/i18n/format";
import { messages } from "@/i18n/messages";
import { MemoryRoomStore } from "./memory-store";
import { joinRoom, listLobbyRooms } from "./service";
import type { Identity } from "./types";

const alice: Identity = { key: "alice", displayName: "Alice", image: null, isGuest: false };
const bob: Identity = { key: "bob", displayName: "Bob", image: null, isGuest: false };
const carol: Identity = { key: "carol", displayName: "Carol", image: null, isGuest: true };

describe("liste des salles", () => {
  it("place les salles joignables d'abord, puis l'ordre de création", async () => {
    const store = new MemoryRoomStore();
    await store.createRoom("AAAAAA", alice, false);
    await store.createRoom("BBBBBB", bob, false);
    await store.createRoom("CCCCCC", carol, false);
    store.rooms.get("AAAAAA")!.status = "EN_COURSE";
    store.rooms.get("BBBBBB")!.status = "DECOMPTE";
    const rooms = await listLobbyRooms(store);
    expect(rooms.map((r) => r.code)).toEqual(["CCCCCC", "AAAAAA", "BBBBBB"]);
  });

  it("rejoindre par code une salle en course renvoie un message clair", async () => {
    const store = new MemoryRoomStore();
    await store.createRoom("AAAAAA", alice, false);
    store.rooms.get("AAAAAA")!.status = "EN_COURSE";
    const result = await joinRoom(store, "AAAAAA", bob);
    expect(result).toEqual({ ok: false, error: "roomNotWaiting" });
    expect(errorText(messages.fr, "roomNotWaiting")).toBe("Une course est en cours dans cette salle, réessaie dans un moment.");
  });
});
