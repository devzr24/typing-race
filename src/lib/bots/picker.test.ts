import { describe, expect, it } from "vitest";
import type { RoomBot } from "@/lib/rooms/types";
import { botPickerState } from "./picker";

const bot = (id: string, level: RoomBot["level"]): RoomBot => ({ id, name: id, level });

describe("botPickerState", () => {
  it("compte chaque niveau et retient son dernier id dans l'ordre reçu", () => {
    const bots = Object.freeze([bot("z", "EXPERT"), bot("b", "NOOB"), bot("a", "EXPERT"), bot("c", "BEGINNER"), bot("d", "INTERMEDIATE"), bot("e", "IMPOSSIBLE")]);
    expect(botPickerState(bots, [], 8).levels).toEqual({
      NOOB: { count: 1, lastId: "b" },
      BEGINNER: { count: 1, lastId: "c" },
      INTERMEDIATE: { count: 1, lastId: "d" },
      EXPERT: { count: 2, lastId: "a" },
      IMPOSSIBLE: { count: 1, lastId: "e" },
    });
  });

  it("initialise les niveaux absents à zéro sans id", () => {
    for (const level of Object.values(botPickerState([], [], 4).levels)) {
      expect(level).toEqual({ count: 0, lastId: null });
    }
  });

  it("exclut les spectateurs des places occupées", () => {
    expect(botPickerState([bot("a", "EXPERT")], [{ isSpectator: false }, { isSpectator: true }], 4))
      .toMatchObject({ occupied: 2, freePlaces: 2 });
  });

  it.each([2, 1])("ne renvoie aucune place libre si la capacité %i est atteinte ou dépassée", (capacity) => {
    expect(botPickerState([bot("a", "EXPERT")], [{ isSpectator: false }], capacity).freePlaces).toBe(0);
  });
});
