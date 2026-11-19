import { describe, expect, it } from "vitest";
import { historyPath, homePath, invitePath, loginPath, profilePath, racePath, registerPath, roomPath, roomsPath } from "./routes";

describe("routes", () => {
  it("renvoie les adresses fixes", () => {
    expect(roomsPath()).toBe("/salles");
    expect(profilePath()).toBe("/profile");
    expect(loginPath()).toBe("/login");
    expect(registerPath()).toBe("/register");
  });

  it("ajoute l'avis à l'accueil seulement s'il existe, encodé", () => {
    expect(homePath()).toBe("/");
    expect(homePath("roomKicked")).toBe("/?notice=roomKicked");
    expect(homePath("a&b")).toBe("/?notice=a%26b");
  });

  it("encode le code, le jeton et l'identifiant", () => {
    expect(roomPath("ABC123")).toBe("/room/ABC123");
    expect(roomPath("a/b?c")).toBe("/room/a%2Fb%3Fc");
    expect(invitePath("tok_-1")).toBe("/invite/tok_-1");
    expect(invitePath("a/b")).toBe("/invite/a%2Fb");
    expect(racePath("id 1")).toBe("/races/id%201");
  });

  it("ajoute la page à l'historique seulement s'il y en a une", () => {
    expect(historyPath()).toBe("/history");
    expect(historyPath(3)).toBe("/history?page=3");
  });
});
