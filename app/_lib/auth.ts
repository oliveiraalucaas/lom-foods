import { PrismaAdapter } from "@auth/prisma-adapter";
import { AuthOptions } from "next-auth";
import { Adapter } from "next-auth/adapters";
import GoogleProvider from "next-auth/providers/google";
import { shouldUseSecureCookies } from "./auth-cookies";
import { db } from "./prisma";

export const isGoogleLoginConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(db) as Adapter,
  providers: isGoogleLoginConfigured()
    ? [
        GoogleProvider({
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        }),
      ]
    : [],
  pages: { signIn: "/login" },
  useSecureCookies: shouldUseSecureCookies(),
  callbacks: {
    async session({ session, user }) {
      const ownedRestaurants = await db.restaurant.count({
        where: { ownerId: user.id },
      });
      session.user = {
        ...session.user,
        id: user.id,
        ownsRestaurant: ownedRestaurants > 0,
      };
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
