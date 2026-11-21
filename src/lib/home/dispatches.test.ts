import { describe, expect, it } from "vitest";
import { selectDispatches, type FinishedRace } from "./dispatches";

type Kind = "UTILISATEUR" | "INVITE" | "BOT";
const race = (number: number, kind: Kind, name: string, wpm = 50, outcome: "TERMINE" | "TEMPS_ECOULE" | "ABANDON" = "TERMINE"): FinishedRace => ({
  number,
  results: [{ rank: 2, kind: "UTILISATEUR", outcome: "TERMINE", displayName: "second", wpm: 10 }, { rank: 1, kind, outcome, displayName: name, wpm }],
});

describe("selectDispatches", () => {
  it("exclut les invités et les bots, sans toucher à la numérotation des autres courses", () => {
    expect(selectDispatches([race(4, "BOT", "Onyx"), race(3, "UTILISATEUR", "Ada", 72.6), race(2, "INVITE", "anon"), race(1, "UTILISATEUR", "Linus", 40.2)]))
      .toEqual([{ number: "0003", name: "Ada", wpm: 73 }, { number: "0001", name: "Linus", wpm: 40 }]);
  });

  it("n'annonce pas de vainqueur sans arrivée (temps écoulé, abandon)", () => {
    expect(selectDispatches([race(2, "UTILISATEUR", "Ada", 50, "TEMPS_ECOULE"), race(1, "UTILISATEUR", "Linus", 50, "ABANDON")])).toEqual([]);
  });

  it("garde 8 dépêches au plus, les plus récentes", () => {
    const result = selectDispatches(Array.from({ length: 12 }, (_, i) => race(12 - i, "UTILISATEUR", `joueur-${i}`)));
    expect(result).toHaveLength(8);
    expect(result[0]).toMatchObject({ number: "0012", name: "joueur-0" });
    expect(result[7]).toMatchObject({ number: "0005", name: "joueur-7" });
  });

  it("ne laisse sortir aucun code de salle", () => {
    const withRoomCode = { roomCode: "ABC234", ...race(1, "UTILISATEUR", "Ada") };
    expect(JSON.stringify(selectDispatches([withRoomCode]))).not.toContain("ABC234");
    expect(Object.keys(selectDispatches([withRoomCode])[0]).sort()).toEqual(["name", "number", "wpm"]);
  });

  it("renvoie une liste vide sans vainqueur ni course", () => {
    expect(selectDispatches([{ number: 1, results: [{ rank: 2, kind: "UTILISATEUR", outcome: "TERMINE", displayName: "x", wpm: 1 }] }])).toEqual([]);
    expect(selectDispatches([])).toEqual([]);
  });
});
