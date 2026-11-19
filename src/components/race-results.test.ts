import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { messages } from "@/i18n/messages";
import type { ResultRow } from "@/lib/race/results-visuals";
import { RaceResults } from "./race-results";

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
