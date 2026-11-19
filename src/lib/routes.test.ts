import { describe, expect, it } from "vitest";
import { hasPendingInvitation, historyPath, homePath, invitePath, loginPath, profilePath, racePath, registerPath, roomPath, roomsPath, safeNextPath } from "./routes";

describe("routes", () => {
  it("renvoie les adresses fixes", () => {
    expect(roomsPath()).toBe("/rooms");
    expect(profilePath()).toBe("/dossier");
    expect(loginPath()).toBe("/login");
    expect(registerPath()).toBe("/register");
  });

  it("ajoute l'avis à l'accueil seulement s'il existe, encodé", () => {
    expect(homePath()).toBe("/");
    expect(homePath("roomKicked")).toBe("/?notice=roomKicked");
    expect(homePath("a&b")).toBe("/?notice=a%26b");
  });

  it("encode le code, le jeton et l'identifiant", () => {
    expect(roomPath("ABC123")).toBe("/rooms/ABC123");
    expect(roomPath("a/b?c")).toBe("/rooms/a%2Fb%3Fc");
    expect(invitePath("tok_-1")).toBe("/invite/tok_-1");
    expect(invitePath("a/b")).toBe("/invite/a%2Fb");
    expect(racePath("id 1")).toBe("/races/id%201");
  });

  it("ajoute la page à l'historique seulement s'il y en a une", () => {
    expect(historyPath()).toBe("/dossier/archives");
    expect(historyPath(3)).toBe("/dossier/archives?page=3");
  });

  it("encode les avis et les retours après connexion", () => {
    expect(roomsPath("roomKicked")).toBe("/rooms?notice=roomKicked");
    expect(roomsPath("a&b")).toBe("/rooms?notice=a%26b");
    const next = "/dossier/archives?page=3&sort=date";
    expect(loginPath(next)).toBe(`/login?next=${encodeURIComponent(next)}`);
    expect(registerPath(next)).toBe(`/register?next=${encodeURIComponent(next)}`);
  });
});

describe("hasPendingInvitation", () => {
  it.each([invitePath("token"), roomPath("ABC234"), `${roomPath("ABC234")}?spectator=true`, `${invitePath("token")}#join`])("annonce la convocation pour %s", (next) => {
    expect(hasPendingInvitation(safeNextPath(next))).toBe(true);
  });

  it.each([homePath(), roomsPath(), profilePath(), invitePath(""), roomPath(""), "/rooms-other/ABC234", "https://evil.test/invite/token", "//evil.test/rooms/ABC234"])("n'annonce pas de convocation pour %s", (next) => {
    expect(hasPendingInvitation(safeNextPath(next))).toBe(false);
  });
});

describe("safeNextPath", () => {
  it.each([
    undefined, null, 42, ["/rooms"], "", "https://evil.test", "//evil.test",
    "/\\evil.test", "javascript:alert(1)", "%2F%2Fevil.test", "/%2Fevil.test",
    "/rooms//evil", "/rooms\\evil", "/rooms\n", "/rooms\u007f", "/%0a", "/%0D", "/%00", "/%C2%85",
    "/%250a", "/%255cevil", "/%zz",
  ])("refuse un retour non local ou dangereux : %j", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });

  it.each(["/", "/rooms/ABC123", "/dossier/archives?page=3&sort=date", "/invite/token%20test?mode=1"])("conserve le retour valide %s", (value) => {
    expect(safeNextPath(value)).toBe(value);
  });
});
