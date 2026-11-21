/** Variables sans lesquelles l'application ne doit pas démarrer en production. */
export const REQUIRED_IN_PRODUCTION = ["DATABASE_URL", "AUTH_SECRET"] as const;
/** En déploiement, derrière le proxy, Auth.js a besoin de l'URL publique. */
export const REQUIRED_WHEN_DEPLOYED = ["AUTH_URL"] as const;

export function missingVariables(
  env: Record<string, string | undefined>,
  names: readonly string[],
): string[] {
  return names.filter((name) => !env[name]?.trim());
}

/**
 * En production, lève une erreur claire si une variable obligatoire manque, plutôt que
 * de laisser une bibliothèque se rabattre sur une valeur par défaut (ex. localhost:5432).
 * DEPLOYED=1 active la vérification de l'URL publique ; `npm start` en local ne l'exige pas.
 */
export function assertProductionEnv(env: Record<string, string | undefined> = process.env): void {
  if (env.NODE_ENV !== "production") return;
  const required: string[] = [...REQUIRED_IN_PRODUCTION];
  if (env.DEPLOYED === "1") required.push(...REQUIRED_WHEN_DEPLOYED);
  const missing = missingVariables(env, required);
  if (missing.length > 0) {
    throw new Error(
      `Variables d'environnement manquantes : ${missing.join(", ")}. ` +
        "Ajoute-les dans le fichier .env du serveur.",
    );
  }
}
