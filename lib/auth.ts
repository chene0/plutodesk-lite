import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { getDb } from "@/db";
import { accounts, sessions, users, verificationTokens } from "@/db/schema";

function buildAdapter() {
  return DrizzleAdapter(getDb(), {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  });
}

export const { handlers, signIn, signOut, auth } = NextAuth(() => ({
  adapter: buildAdapter(),
  providers: [GitHub],
  callbacks: {
    async signIn({ account }) {
      const allowed = process.env.ALLOWED_GITHUB_ID;
      if (!allowed) return true; // dev: no restriction when env unset
      return account?.providerAccountId === allowed;
    },
    async session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
    async authorized({ request, auth: session }) {
      const { nextUrl } = request;
      const isPublic =
        nextUrl.pathname.startsWith("/api/auth") ||
        nextUrl.pathname === "/sign-in";
      if (!session && !isPublic) {
        const signIn = new URL("/sign-in", nextUrl.origin);
        signIn.searchParams.set("callbackUrl", nextUrl.pathname);
        return Response.redirect(signIn);
      }
      return true;
    },
  },
  pages: {
    signIn: "/sign-in",
  },
}));
