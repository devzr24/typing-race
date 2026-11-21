import { describe, expect, it } from "vitest";
import { selectDispatches, type FinishedRace } from "./dispatches";

const race = (kind: "UTILISATEUR" | "INVITE" | "BOT", name: string, wpm = 50): FinishedRace => ({
  results: [{ rank: 2, kind: "UTILISATEUR", displayName: "second", wpm: 10 }, { rank: 1, kind, displayName: name, wpm }],
});

describe("selectDispatches", () => {
  it("exclut les invités et les bots, sans toucher à la numérotation des autres courses", () => {
    expect(selectDispatches([race("BOT", "Onyx"), race("UTILISATEUR", "Ada", 72.6), race("INVITE", "anon"), race("UTILISATEUR", "Linus", 40.2)], 4))
      .toEqual([{ number: "0003", name: "Ada", wpm: 73 }, { number: "0001", name: "Linus", wpm: 40 }]);
  });

  it("garde 8 dépêches au plus, les plus récentes", () => {
    const races = Array.from({ length: 12 }, (_, i) => race("UTILISATEUR", `joueur-${i}`));
    const result = selectDispatches(races, 12);
    expect(result).toHaveLength(8);
    expect(result[0]).toMatchObject({ number: "0012", name: "joueur-0" });
    expect(result[7]).toMatchObject({ number: "0005", name: "joueur-7" });
  });

  it("ne laisse sortir aucun code de salle", () => {
    const withRoomCode = { roomCode: "ABC234", ...race("UTILISATEUR", "Ada") };
    expect(JSON.stringify(selectDispatches([withRoomCode], 1))).not.toContain("ABC234");
    expect(Object.keys(selectDispatches([withRoomCode], 1)[0]).sort()).toEqual(["name", "number", "wpm"]);
  });

  it("ignore une course sans vainqueur et renvoie une liste vide sans course", () => {
    expect(selectDispatches([{ results: [{ rank: 2, kind: "UTILISATEUR", displayName: "x", wpm: 1 }] }], 1)).toEqual([]);
    expect(selectDispatches([], 0)).toEqual([]);
  });
});
