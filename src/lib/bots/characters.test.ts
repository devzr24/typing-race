import { describe, expect, it } from "vitest";
import type { RoomBot } from "@/lib/rooms/types";
import { botCharacters, botImageId, characterImage } from "./characters";

const bot = (id: string, level: RoomBot["level"]): RoomBot => ({ id, name: id, level });

describe("botCharacters", () => {
  it("associe les cinq niveaux à leur personnage et leur camp", () => {
    const bots = [bot("1", "NOOB"), bot("2", "BEGINNER"), bot("3", "INTERMEDIATE"), bot("4", "EXPERT"), bot("5", "IMPOSSIBLE")];
    expect([...botCharacters(bots).values()]).toEqual([
      { character: "pepin", camp: "cercle", sidekick: false },
      { character: "bourdon", camp: "agence", sidekick: false },
      { character: "doc-vega", camp: "agence", sidekick: false },
      { character: "onyx", camp: "cercle", sidekick: false },
      { character: "fantome", camp: "cercle", sidekick: false },
    ]);
  });

  it.each(["NOOB", "BEGINNER", "INTERMEDIATE", "EXPERT", "IMPOSSIBLE"] as const)("numérote les sbires %s du bon camp dans l'ordre reçu", (level) => {
    const bots = [bot("z", level), bot("a", level), bot("b", level)];
    const characters = botCharacters(bots);
    expect([...characters.keys()]).toEqual(["z", "a", "b"]);
    expect(characters.get("z")?.sidekick).toBe(false);
    expect(characters.get("a")).toMatchObject({ sidekick: true, sidekickNumber: 2, camp: characters.get("z")?.camp });
    expect(characters.get("b")).toMatchObject({ sidekick: true, sidekickNumber: 3 });
    expect(botImageId(characters.get("a")!)).toBe(characters.get("z")?.camp === "agence" ? "recrue" : "complice");
    expect([...characters.values()].some((c) => String(c.character) === "corbeau")).toBe(false);
    expect(botCharacters(bots)).toEqual(characters);
  });

  it("compte séparément les niveaux entrelacés sans modifier les bots", () => {
    const bots = Object.freeze([bot("a", "EXPERT"), bot("b", "NOOB"), bot("c", "EXPERT"), bot("d", "NOOB")]);
    const characters = botCharacters(bots);
    expect([...characters.keys()]).toEqual(["a", "b", "c", "d"]);
    expect(characters.get("c")).toMatchObject({ character: "onyx", sidekickNumber: 2 });
    expect(characters.get("d")).toMatchObject({ character: "pepin", sidekickNumber: 2 });
    expect(botCharacters([]).size).toBe(0);
  });

  it("utilise les images disponibles, y compris pour Corbeau", () => {
    expect(characterImage("pepin", "icone")).toBe("/characters/pepin-icone.webp");
    expect(characterImage("recrue", "defaite")).toBe("/characters/recrue-defaite.webp");
    expect(characterImage("corbeau", "victoire")).toBe("/characters/corbeau-neutre.webp");
  });
});
