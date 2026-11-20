import { loginPath } from "@/lib/routes";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { AdapterError, OAuthAccountNotLinked } from "@auth/core/errors";
import NextAuth, { CredentialsSignin } from "next-auth";
import type { Adapter, AdapterUser } from "next-auth/adapters";
import Credentials from "next-auth/providers/credentials";
import Discord from "next-auth/providers/discord";
import GitHub from "next-auth/providers/github";
import { randomUUID } from "node:crypto";
import { Prisma, type User } from "@/generated/prisma/client";
import { credentialsSchema, guestSchema } from "@/lib/auth/schemas";
import { canLinkAccount } from "@/lib/auth/account-linking";
import { hashPassword, ScryptQueueFullError, verifyPassword } from "@/lib/auth/password";
import { authRateLimiter, clientIp } from "@/lib/auth/rate-limit";
import {
  findAvailableUsername,
  usernameFromProvider,
} from "@/lib/auth/username";
import { prisma } from "@/lib/prisma";

class InvalidLoginError extends CredentialsSignin {
  code = "invalid_login";
}

class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

// Hachage factice : on vérifie quand même un mot de passe si le nom n'existe pas,
// pour que le temps de réponse ne révèle pas quels noms sont inscrits.
// Calculé au premier besoin (pas au chargement du module, qui a lieu pendant le pré-rendu).
let dummyHashPromise: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword(randomUUID()).catch((error) => {
    dummyHashPromise = undefined;
    throw error;
  });
  return dummyHashPromise;
}

// Auth.js attend un courriel sur l'utilisateur ; nous n'en stockons pas (ADR 0004).
function toAdapterUser(user: User): AdapterUser {
  return { ...user, email: "", emailVerified: null };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

const baseAdapter = PrismaAdapter(prisma as unknown as Parameters<typeof PrismaAdapter>[0]);

const adapter: Adapter = {
  ...baseAdapter,
  // Premier passage par GitHub/Discord : nom unique avec suffixe numérique si pris (ADR 0005).
  async createUser(data) {
    const base = usernameFromProvider(data.username ?? data.name ?? "");
    const isTaken = async (candidate: string) =>
      (await prisma.user.count({ where: { username: candidate } })) > 0;
    // Plusieurs tentatives au cas où deux inscriptions simultanées visent le même nom.
    for (let attempt = 0; attempt < 5; attempt++) {
      const username = await findAvailableUsername(base, isTaken);
      try {
        const user = await prisma.user.create({
          data: { username, name: data.name ?? null, image: data.image ?? null },
        });
        return toAdapterUser(user);
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
      }
    }
    throw new Error("Impossible de créer un nom d'utilisateur unique.");
  },
  // On ne conserve pas les jetons d'accès GitHub/Discord : on n'appelle pas leurs API.
  async linkAccount({ userId, type, provider, providerAccountId }) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { passwordHash: true, _count: { select: { accounts: true } } },
    });
    if (!canLinkAccount(user.passwordHash, user._count.accounts)) {
      throw new OAuthAccountNotLinked();
    }
    await prisma.account.create({ data: { userId, type, provider, providerAccountId } });
  },
};

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  adapter,
  logger: {
    error(error) {
      // Auth.js enveloppe les erreurs d'adaptateur : conserver le code public attendu.
      // Dépend de l'ordre interne d'Auth.js : le logger précède la lecture d'error.type.
      // auth.test.ts vérifie cet ordre à chaque mise à jour d'@auth/core.
      if (error instanceof AdapterError && error.cause?.err instanceof OAuthAccountNotLinked) {
        error.type = error.cause.err.type;
      }
      console.error(error);
    },
  },
  // Les connexions par mot de passe imposent des sessions JWT (cookie chiffré).
  session: { strategy: "jwt" },
  // L'application tourne derrière un proxy (Caddy) : on fait confiance à l'en-tête Host transmis.
  trustHost: true,
  pages: { signIn: loginPath(), error: loginPath() },
  providers: [
    GitHub({
      authorization: { params: { scope: "read:user" } },
      profile(profile) {
        return {
          id: String(profile.id),
          username: profile.login,
          name: profile.name ?? profile.login,
          email: null,
          image: profile.avatar_url,
        };
      },
    }),
    Discord({
      // Discord renvoie `iss=https://discord.com` au retour (RFC 9207) : sans émetteur déclaré,
      // Auth.js le compare à « https://authjs.dev » et refuse la connexion (OAUTH_INVALID_RESPONSE).
      issuer: "https://discord.com",
      authorization: { params: { scope: "identify" } },
      profile(profile) {
        const image = profile.avatar
          ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.${profile.avatar.startsWith("a_") ? "gif" : "png"}`
          : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(profile.id) >> BigInt(22)) % 6}.png`;
        return {
          id: profile.id,
          username: profile.username,
          name: profile.global_name ?? profile.username,
          email: null,
          image,
        };
      },
    }),
    Credentials({
      id: "credentials",
      credentials: { username: {}, password: {} },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!authRateLimiter.consume(`login:ip:${clientIp(request.headers)}`, 20, 10 * 60_000)) {
          throw new RateLimitedError();
        }
        if (!parsed.success) {
          throw new InvalidLoginError();
        }
        const { username, password } = parsed.data;
        const usernameKey = `login:username:${username}`;
        if (authRateLimiter.isLimited(usernameKey, 10)) {
          throw new RateLimitedError();
        }
        const user = await prisma.user.findUnique({ where: { username } });
        let valid: boolean;
        try {
          valid = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
        } catch (error) {
          if (error instanceof ScryptQueueFullError) throw new RateLimitedError();
          throw error;
        }
        if (!user?.passwordHash || !valid) {
          authRateLimiter.consume(usernameKey, 10, 10 * 60_000);
          throw new InvalidLoginError();
        }
        authRateLimiter.reset(usernameKey);
        return { id: user.id, username: user.username, name: user.name, image: user.image };
      },
    }),
    // Invité : aucune donnée en base, tout tient dans le jeton de session.
    Credentials({
      id: "guest",
      credentials: { pseudo: {} },
      authorize(credentials) {
        const parsed = guestSchema.safeParse(credentials);
        if (!parsed.success) throw new CredentialsSignin();
        const { pseudo } = parsed.data;
        return { id: `guest-${randomUUID()}`, username: pseudo, name: pseudo, isGuest: true };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.sub = user.id;
        token.username = user.username;
        token.name = user.name ?? user.username;
        token.picture = user.image ?? null;
        token.isGuest = user.isGuest ?? false;
      }
      // Les données envoyées par le client ne sont jamais une source d'identité.
      if (trigger === "update" && token.sub && !token.isGuest) {
        const current = await prisma.user.findUnique({ where: { id: token.sub } });
        if (!current) return null;
        token.username = current.username;
        token.name = current.name ?? current.username;
        token.picture = current.image;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.username = token.username ?? "";
      session.user.name = token.name ?? token.username ?? "";
      session.user.image = token.picture ?? null;
      session.user.isGuest = token.isGuest ?? false;
      return session;
    },
  },
});
