/** Adresses de l'application : une fonction par page, utilisée partout à la place des chaînes en dur. */
export const homePath = (notice?: string) => notice ? `/?notice=${encodeURIComponent(notice)}` : "/";
export const roomsPath = (notice?: string) => notice ? `/rooms?notice=${encodeURIComponent(notice)}` : "/rooms";
export const roomPath = (code: string) => `/rooms/${encodeURIComponent(code)}`;
export const invitePath = (token: string) => `/invite/${encodeURIComponent(token)}`;
export const racePath = (id: string) => `/races/${encodeURIComponent(id)}`;
export const historyPath = (page?: number) => page ? `/dossier/archives?page=${page}` : "/dossier/archives";
export const profilePath = () => "/dossier";
export const loginPath = (next?: string) => next ? `/login?next=${encodeURIComponent(next)}` : "/login";
export const registerPath = (next?: string) => next ? `/register?next=${encodeURIComponent(next)}` : "/register";

/** Une salle ou une invitation attend après la connexion (chemin déjà validé). */
export function hasPendingInvitation(next: string): boolean {
  const pathname = next.split(/[?#]/, 1)[0];
  return [invitePath(""), roomPath("")].some((prefix) => pathname.startsWith(prefix) && pathname.length > prefix.length);
}

/** Retour local uniquement, vérifié aussi après décodage des caractères encodés. */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return homePath();
  let decoded = value;
  try {
    while (true) {
      if (!decoded.startsWith("/") || decoded.includes("//") || decoded.includes("\\") ||
        Array.from(decoded).some((char) => char.charCodeAt(0) < 32 || (char.charCodeAt(0) >= 127 && char.charCodeAt(0) <= 159))) {
        return homePath();
      }
      const next = decodeURIComponent(decoded);
      if (next === decoded) return value;
      decoded = next;
    }
  } catch {
    return homePath();
  }
}
