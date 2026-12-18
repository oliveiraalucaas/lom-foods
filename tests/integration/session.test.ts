import { beforeEach, describe, expect, it } from "vitest";
import type { Session, User } from "next-auth";
import { authOptions } from "@/app/_lib/auth";
import { createFixtures, db, Fixtures, resetDatabase } from "../helpers/db";

let f: Fixtures;

const buildSession = (userId: string) =>
  authOptions.callbacks!.session!({
    session: { user: { name: "x" }, expires: "2100-01-01" } as Session,
    user: { id: userId } as User,
  } as never) as Promise<Session>;

beforeEach(async () => {
  await resetDatabase();
  f = await createFixtures();
});

describe("callback de sessão", () => {
  it("inclui o id e marca quem é dono de restaurante", async () => {
    await db.restaurant.update({
      where: { id: f.restaurantA.id },
      data: { ownerId: f.bob.id },
    });

    const owner = await buildSession(f.bob.id);
    const customer = await buildSession(f.alice.id);

    expect(owner.user).toMatchObject({ id: f.bob.id, ownsRestaurant: true });
    expect(customer.user).toMatchObject({
      id: f.alice.id,
      ownsRestaurant: false,
    });
  });
});
