import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { messages } from "@/i18n/messages";
import type { ResultRow } from "@/lib/race/results-visuals";
import { groupBonuses, ordinal, RaceAnalysis, RaceReport, RaceResults } from "./race-results";

vi.mock("@/i18n/client", () => ({ useI18n: vi.fn() }));

const result: ResultRow = {
  id: "human", name: "Runner", image: null, isBot: false, rank: 1,
  netMpm: 50, grossMpm: 55, accuracy: 98, errors: 3, elapsedMs: 60_000,
  status: "finished", bonuses: [], series: [], missedKeys: { a: 1, b: 2 }, raceId: "saved-race", isPersonalBest: false,
};

function render(locale: Locale, canOpen?: boolean, raceId = result.raceId, props: Partial<ComponentProps<typeof RaceResults>> = {}) {
  vi.mocked(useI18n).mockReturnValue({ locale, m: messages[locale] });
  return renderToStaticMarkup(createElement(RaceResults, { results: [{ ...result, raceId }], selfId: result.id, canOpen, ...props }));
}

describe("résultats de course", () => {
  it.each(["fr", "en"] as const)("présente le rapport, le numéro d'affaire et le record en %s", (locale) => {
    const html = render(locale, true, result.raceId, { results: [{ ...result, isPersonalBest: true }], caseNumber: "ABCDEF" });
    const m = messages[locale];
    expect(html).toMatch(new RegExp(`<h2[^>]*>${m.results.report.replaceAll("'", "&#x27;")}</h2>`));
    expect(html).toContain(m.results.caseNumber.replace("{number}", "ABCDEF"));
    expect(html).toContain(m.results.filed);
    expect(html).toContain(m.results.personalBest);
  });

  it("conserve le classement complet, le graphique et le clavier sélectionnable dans l'archive", () => {
    const results = Array.from({ length: 4 }, (_, index) => ({ ...result, id: `racer-${index}`, name: `Runner ${index}`, rank: index + 1 }));
    const html = render("fr", true, result.raceId, { results, selfId: results[0].id, selectable: true });
    expect(html).toMatch(/<h1[^>]*>Rapport d&#x27;enquête<\/h1>/);
    expect(html).toContain('tabindex="0" role="region" aria-label="Classement complet"');
    expect(html.match(/scope="row"/g)).toHaveLength(4);
    expect(html.match(/<polyline/g)).toHaveLength(4);
    expect(html).toContain('stroke-dasharray="8 4"');
    expect(html).toContain('stroke-dasharray="2 4"');
    expect(html).toContain('aria-label="Légende des participants"');
    expect(html.match(/<option/g)).toHaveLength(4);
    expect(html).toContain('selected=""');
    expect(html).toContain("Touches manquées — Runner 0");
    expect(html).toContain('<span class="sr-only"> : 1 erreur</span>');
    expect(html.match(/class="paper-card /g)).toHaveLength(1);
    const uid = html.match(/aria-labelledby="([^"]+)-title"/)![1];
    for (const suffix of ["title", "podium", "chart", "chart-title", "chart-desc", "keyboard"]) {
      expect(html).toContain(`id="${uid}-${suffix}"`);
    }
    expect(html).not.toContain("<h3");
  });

  it("sépare le rapport de l'analyse sans ajouter de cadre papier", () => {
    vi.mocked(useI18n).mockReturnValue({ locale: "fr", m: messages.fr });
    const props = { results: [result], selfId: result.id };
    const report = renderToStaticMarkup(createElement(RaceReport, props));
    const analysis = renderToStaticMarkup(createElement(RaceAnalysis, props));
    expect(report).toContain("Rapport d&#x27;enquête");
    expect(report).not.toContain('href="/races/saved-race"');
    expect(report).toContain("<table");
    expect(report).not.toContain("<figure");
    expect(report).not.toContain("Touches manquées");
    expect(analysis).toContain("<figure");
    expect(analysis).toContain("Touches manquées — Runner");
    expect(analysis).toMatch(/<h2[^>]*>Touches manquées/);
    expect(analysis).not.toContain("<table");
    expect(analysis).not.toContain("<header");
    expect(report + analysis).not.toContain("paper-card");
  });

  it("montre l'icône connue d'un bot dans la salle et une icône générique dans les archives", () => {
    const props = { results: [{ ...result, id: "bot", isBot: true }] };
    const icon = "/characters/pepin-icone.webp";
    const room = render("fr", false, undefined, { ...props, botIcons: { bot: icon } });
    expect(room).toContain("pepin-icone.webp");
    expect(room).toContain('alt=""');
    const archived = render("fr", false, undefined, props);
    expect(archived).toContain("lucide-bot");
    expect(archived).not.toContain("/characters/");
  });

  it.each([undefined, false, true])("affiche le lien enregistré uniquement avec canOpen=true (%s)", (canOpen) => {
    expect(render("fr", canOpen).includes('href="/races/saved-race"')).toBe(canOpen === true);
  });

  it("attend un identifiant enregistré avant d'afficher le lien", () => {
    expect(render("fr", true, "")).not.toContain('href="/races/');
  });

  it.each([
    ["fr", "a : 1 erreur", "b : 2 erreurs"],
    ["en", "a: 1 error", "b: 2 errors"],
  ] as const)("accorde le nombre d'erreurs en %s", (locale, one, other) => {
    const html = render(locale);
    expect(html).toContain(`title="${one}"`);
    expect(html).toContain(`title="${other}"`);
    expect(html).toContain(`<span class="sr-only">${one.slice(1)}</span>`);
    expect(html).toContain(`<span class="sr-only">${other.slice(1)}</span>`);
  });
});


describe("groupBonuses", () => {
  it("regroupe les occurrences sans modifier la liste et conserve le premier ordre", () => {
    const bonuses = [{ type: "fog" }, { type: "plus3" }, { type: "fog" }, { type: "minus3" }, { type: "fog" }] as const;
    const before = bonuses.map((bonus) => ({ ...bonus }));
    expect(groupBonuses(bonuses)).toEqual([
      { type: "fog", count: 3 }, { type: "plus3", count: 1 }, { type: "minus3", count: 1 },
    ]);
    expect(bonuses).toEqual(before);
  });

  it("ne produit aucun groupe sans bonus", () => {
    expect(groupBonuses([])).toEqual([]);
  });
});

describe("ordinal", () => {
  it.each([
    ["fr", 1, "1er"], ["fr", 100, "100e"],
    ["en", 1, "1st"], ["en", 2, "2nd"], ["en", 3, "3rd"],
    ["en", 11, "11th"], ["en", 111, "111th"], ["en", 123, "123rd"],
  ] as const)("formate %s %s", (locale, rank, expected) => {
    expect(ordinal(rank, locale, messages[locale].race.ordinals)).toBe(expected);
  });
});
