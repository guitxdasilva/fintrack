import type { NextAuthConfig } from "next-auth";
import { isProtectedPath } from "@/lib/routes";

/**
 * Edge-safe Auth.js config (no Prisma / Node.js imports).
 * Shared between the full auth module and the Edge middleware.
 */
export const authConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;

      if (isProtectedPath(nextUrl.pathname) && !isLoggedIn) {
        return false; // → redirect to pages.signIn
      }

      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  providers: [], // Credentials provider added in auth.ts (needs Prisma)
} satisfies NextAuthConfig;
