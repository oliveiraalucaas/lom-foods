import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id?: string;
      /** O usuário é dono de pelo menos um restaurante (acessa o painel). */
      ownsRestaurant?: boolean;
    } & DefaultSession["user"];
  }
}
