import { describe, expect, it } from "vitest";
import { assertProductionEnv, missingVariables } from "./env";

const local = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://u:p@h:5432/db",
  AUTH_SECRET: "secret",
};
const deployed = {
  ...local,
  DEPLOYED: "1",
  AUTH_URL: "https://keyclue.duckdns.org",
};

describe("missingVariables", () => {
  it("liste les variables absentes ou vides", () => {
    expect(missingVariables({ A: "1", B: "", C: "  " }, ["A", "B", "C", "D"])).toEqual(["B", "C", "D"]);
  });
});

describe("assertProductionEnv", () => {
  it("accepte une configuration déployée complète", () => {
    expect(() => assertProductionEnv(deployed)).not.toThrow();
  });

  it("plante clairement si DATABASE_URL manque en production", () => {
    expect(() => assertProductionEnv({ ...deployed, DATABASE_URL: undefined })).toThrow(
      /manquantes : DATABASE_URL/,
    );
  });

  it("exige AUTH_URL quand DEPLOYED=1", () => {
    expect(() => assertProductionEnv({ ...deployed, AUTH_URL: "" })).toThrow(/manquantes : AUTH_URL/);
  });

  it("n'exige pas AUTH_URL pour un npm start local", () => {
    expect(() => assertProductionEnv(local)).not.toThrow();
  });

  it.each(["", "0", "true"])("n'exige pas AUTH_URL avec DEPLOYED=%s", (DEPLOYED) => {
    expect(() => assertProductionEnv({ ...local, DEPLOYED })).not.toThrow();
  });

  it("liste toutes les variables manquantes", () => {
    expect(() => assertProductionEnv({ NODE_ENV: "production", DEPLOYED: "1" })).toThrow(
      /DATABASE_URL, AUTH_SECRET, AUTH_URL/,
    );
  });

  it("ne vérifie rien en développement", () => {
    expect(() => assertProductionEnv({ NODE_ENV: "development", DEPLOYED: "1" })).not.toThrow();
  });
});
