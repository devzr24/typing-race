import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { botCharacters } from "@/lib/bots/characters";
import type { ResultRow } from "@/lib/race/results-visuals";
import type { RoomBot } from "@/lib/rooms/types";
import { rememberBots, revealOutcome } from "./reveal";

const human: ResultRow = {
  id: "human", name: "Detective", image: null, isBot: false, rank: 1,
  netMpm: 50, grossMpm: 55, accuracy: 98, errors: 3, elapsedMs: 60_000,
  status: "finished", bonuses: [], series: [], missedKeys: {}, raceId: undefined, isPersonalBest: false,
};
const bot = (id: string, level: RoomBot["level"]): RoomBot => ({ id, level, name: id });
const botResult = (id: string, rank = 1): ResultRow => ({ ...human, id, name: id, isBot: true, rank });

describe("révélation de l'affaire", () => {
  it("garde le vainqueur du Cercle et son personnage après son retrait", () => {
    const winner = bot("winner", "EXPERT");
    const bots = rememberBots(rememberBots([], [winner]), []);
    expect(revealOutcome([botResult(winner.id), { ...human, rank: 2 }], bots, human.id)).toMatchObject({
      title: "escaped", winner: botResult(winner.id), impactImage: "/characters/onyx-victoire.webp",
    });
  });

  it("garde le nom des sbires et ajoute les nouveaux bots après les bots mémorisés", () => {
    const first = bot("first", "NOOB");
    const second = bot("second", "NOOB");
    const third = bot("third", "NOOB");
    const previous = rememberBots([], [first, second, third]);
    const newcomer = bot("new", "NOOB");
    const bots = rememberBots(previous, [third, second, newcomer]);
    expect(bots).toEqual([first, second, third, newcomer]);
    expect(previous).toEqual([first, second, third]);
    expect(botCharacters(bots).get(second.id)).toEqual(botCharacters(previous).get(second.id));
    expect(botCharacters(bots).get(third.id)).toEqual(botCharacters(previous).get(third.id));
    expect(revealOutcome([botResult(second.id)], bots, human.id).impactImage).toBe("/characters/complice-victoire.webp");
  });

  it("célèbre un humain avec Kei et félicite seulement le joueur local gagnant", () => {
    expect(revealOutcome([human], [], human.id)).toMatchObject({
      title: "solved", winner: human,
      impactImage: "/characters/kei-victoire.webp", reactionImage: "/characters/kei-surpris.webp",
    });
    expect(revealOutcome([human], [], "observer")).toMatchObject({
      title: "solved", reactionImage: "/characters/kei-reflexion.webp",
    });
  });

  it.each([
    ["BEGINNER", "solved", "bourdon"], ["INTERMEDIATE", "solved", "doc-vega"],
    ["NOOB", "escaped", "pepin"], ["EXPERT", "escaped", "onyx"], ["IMPOSSIBLE", "escaped", "fantome"],
  ] as const)("choisit le titre et la victoire du bot %s", (level, title, character) => {
    expect(revealOutcome([botResult("bot"), { ...human, rank: 2 }], [bot("bot", level)], human.id)).toMatchObject({
      title, impactImage: `/characters/${character}-victoire.webp`,
    });
  });

  it.each([["NOOB", "escaped", "complice"], ["BEGINNER", "solved", "recrue"]] as const)("utilise le sbire gagnant de %s", (level, title, character) => {
    const outcome = revealOutcome([botResult("second"), botResult("first", 2)], [bot("first", level), bot("second", level)], human.id);
    expect(outcome.title).toBe(title);
    expect(outcome.impactImage).toBe(`/characters/${character}-victoire.webp`);
    expect(outcome.others.find(({ result }) => result.id === "second")?.image).toBe(`/characters/${character}-victoire.webp`);
    expect(outcome.others.find(({ result }) => result.id === "first")?.image).toContain("-defaite.webp");
  });

  it("ne déclare aucun vainqueur si tous ont abandonné ou dépassé le temps", () => {
    const outcome = revealOutcome([{ ...human, status: "abandoned" }, { ...botResult("bot", 2), status: "timeout" }], [bot("bot", "EXPERT")], human.id);
    expect(outcome).toMatchObject({ title: "unsolved", winner: undefined, impactImage: "/characters/kei-reflexion.webp" });
    expect(revealOutcome([], [], human.id).title).toBe("unsolved");
  });

  it("limite les autres à six puis compte tous les portraits restants", () => {
    const bots = Array.from({ length: 8 }, (_, index) => bot(`bot-${index}`, "IMPOSSIBLE"));
    const outcome = revealOutcome([human, ...bots.map((b, index) => botResult(b.id, index + 2))], bots, human.id);
    expect(outcome.others).toHaveLength(6);
    expect(outcome.remainingOthers).toBe(2);
    expect(outcome.others[0].image).toBe("/characters/fantome-defaite.webp");
    expect(outcome.others.slice(1).every((other) => other.image === "/characters/complice-defaite.webp")).toBe(true);
  });

  it.each([
    [1, "finished", "won"], [2, "finished", "beaten"],
    [2, "abandoned", "abandoned"], [2, "timeout", "timeout"],
  ] as const)("adapte la case Toi au rang %s et au statut %s", (rank, status, reaction) => {
    const local = { ...human, rank, status };
    const outcome = revealOutcome([local, botResult("bot", rank === 1 ? 2 : 1)], [bot("bot", "EXPERT")], human.id);
    expect(outcome.local).toEqual({ result: local, reaction });
  });

  it("omet la case Toi pour un spectateur ou un joueur non classé", () => {
    expect(revealOutcome([human], [], "observer").local).toBeUndefined();
    expect(revealOutcome([], [], human.id).local).toBeUndefined();
  });

  it("inclut tous les humains et bots hors toi, vainqueur compris, dans l'ordre des rangs", () => {
    const winner = { ...human, id: "winner" };
    const local = { ...human, rank: 3 };
    const otherHuman = { ...human, id: "other", rank: 4, status: "abandoned" as const };
    const results = [otherHuman, local, botResult("bot", 2), winner];
    const outcome = revealOutcome(results, [bot("bot", "NOOB")], human.id);
    expect(outcome.others.map(({ result }) => result.id)).toEqual(["winner", "bot", "other"]);
    expect(outcome.others.map(({ image }) => image)).toEqual([undefined, "/characters/pepin-defaite.webp", undefined]);
    expect(outcome.remainingOthers).toBe(0);
    expect(results.map((result) => result.rank)).toEqual([4, 3, 2, 1]);
  });

  it("compte aussi les humains au-delà du plafond et conserve un bot inconnu", () => {
    const results = Array.from({ length: 8 }, (_, index) => ({ ...human, id: `human-${index}`, rank: index + 1 }));
    const outcome = revealOutcome([...results, botResult("unknown", 9)], [], "observer");
    expect(outcome.others).toHaveLength(6);
    expect(outcome.remainingOthers).toBe(3);
    expect(revealOutcome([botResult("unknown")], [], human.id).others[0].result.id).toBe("unknown");
  });

  it("identifie le camp du verdict sans attribuer de camp à un bot inconnu", () => {
    expect(revealOutcome([human], [], human.id).winnerCamp).toBe("agence");
    expect(revealOutcome([botResult("bot")], [bot("bot", "EXPERT")], human.id).winnerCamp).toBe("cercle");
    expect(revealOutcome([botResult("unknown")], [], human.id).winnerCamp).toBeUndefined();
    expect(revealOutcome([], [], human.id).winnerCamp).toBeUndefined();
  });

  it("ne renvoie jamais Corbeau ni une image inexistante", () => {
    const levels: RoomBot["level"][] = ["NOOB", "BEGINNER", "INTERMEDIATE", "EXPERT", "IMPOSSIBLE"];
    const bots = levels.flatMap((level) => [bot(level, level), bot(`${level}-sidekick`, level)]);
    const results = [human, ...bots.map((b, index) => botResult(b.id, index + 2))];
    for (const racer of results) {
      const outcome = revealOutcome(results.map((r) => ({ ...r, rank: r.id === racer.id ? 1 : 2 })), bots, human.id);
      for (const image of [outcome.impactImage, outcome.reactionImage, ...outcome.others.flatMap((d) => d.image ? [d.image] : [])]) {
        expect(image).not.toContain("corbeau");
        expect(existsSync(join(process.cwd(), "public", image))).toBe(true);
      }
    }
  });
});
