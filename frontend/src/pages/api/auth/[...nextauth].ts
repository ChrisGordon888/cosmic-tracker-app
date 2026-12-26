import NextAuth from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { anonymousStaging } from "@/server/anonymousStaging";
import { backendAccessToken } from "@/server/backendAccessToken";

const nextAuthSecret = process.env.NEXTAUTH_SECRET;

if (!nextAuthSecret) {
  throw new Error("NEXTAUTH_SECRET is not defined");
}

// Only the isolated delivery launcher supplies this public list of provider names.
const deliveryProviders = process.env.NEXT_PUBLIC_DELIVERY_OAUTH?.split(",");
const google = !deliveryProviders || (deliveryProviders.includes("google") &&
  process.env.GOOGLE_ID?.trim() && process.env.GOOGLE_SECRET?.trim());
const github = !deliveryProviders || (deliveryProviders.includes("github") &&
  process.env.GITHUB_ID?.trim() && process.env.GITHUB_SECRET?.trim());
if (!google && !github) throw new Error("Delivery sandbox requires a configured OAuth provider");

export default NextAuth({
  providers: anonymousStaging(process.env) ? [] : [
    ...(google ? [GoogleProvider({
      clientId: process.env.GOOGLE_ID!,
      clientSecret: process.env.GOOGLE_SECRET!,
    })] : []),
    ...(github ? [GitHubProvider({
      clientId: process.env.GITHUB_ID!,
      clientSecret: process.env.GITHUB_SECRET!,
    })] : []),
  ],

  secret: nextAuthSecret,

  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60,
  },

  jwt: {
    maxAge: 24 * 60 * 60,
  },

  callbacks: {
    async jwt({ token }) {
      token.accessToken = backendAccessToken(token, nextAuthSecret);

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub;
      }

      session.accessToken = token.accessToken;

      return session;
    },
  },
});