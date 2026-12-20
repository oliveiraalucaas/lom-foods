import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { buildAppRoleSql, withCredentials } from "@/scripts/app-role.mjs";
import { createFixtures, db, resetDatabase } from "../helpers/db";

const ROLE = "lom_app_test";
const PASSWORD = "a".repeat(16) + "B".repeat(16) + "1234";
let app: PrismaClient;

const dropRole = async () => {
  const exists = await db.$queryRawUnsafe<unknown[]>(
    `SELECT 1 FROM pg_roles WHERE rolname = '${ROLE}'`,
  );
  if (exists.length === 0) return;
  await db.$executeRawUnsafe(`DROP OWNED BY "${ROLE}"`);
  await db.$executeRawUnsafe(`DROP ROLE "${ROLE}"`);
};

beforeAll(async () => {
  await resetDatabase();
  await createFixtures();
  await dropRole();

  const url = new URL(process.env.DATABASE_URL!);
  for (const statement of buildAppRoleSql({
    role: ROLE,
    password: PASSWORD,
    owner: decodeURIComponent(url.username),
    database: url.pathname.slice(1),
  })) {
    await db.$executeRawUnsafe(statement);
  }

  app = new PrismaClient({
    datasourceUrl: withCredentials(process.env.DATABASE_URL!, ROLE, PASSWORD),
  });
});

afterAll(async () => {
  await app?.$disconnect();
  await dropRole();
});

const denied = (promise: Promise<unknown>) =>
  expect(promise).rejects.toThrow(/permission denied|must be owner/i);

describe("papel do app (permissões mínimas)", () => {
  it("lê e grava dados normalmente", async () => {
    expect(await app.restaurant.count()).toBe(2);
    const user = await app.user.create({ data: { name: "Via papel do app" } });
    await app.user.update({
      where: { id: user.id },
      data: { name: "Editado" },
    });
    await app.user.delete({ where: { id: user.id } });
    await app.$executeRawUnsafe(
      `INSERT INTO "rate_limits" ("key", "window_start", "count") VALUES ('x', now(), 1)
       ON CONFLICT ("key") DO UPDATE SET "count" = "rate_limits"."count" + 1`,
    );
  });

  it("não cria, altera nem apaga tabelas", async () => {
    await denied(app.$executeRawUnsafe(`CREATE TABLE "invasor" (id int)`));
    await denied(app.$executeRawUnsafe(`DROP TABLE "Review"`));
    await denied(
      app.$executeRawUnsafe(
        `ALTER TABLE "Order" DROP CONSTRAINT IF EXISTS "x"`,
      ),
    );
  });

  it("não usa TRUNCATE nem mexe no histórico de migrations", async () => {
    await denied(app.$executeRawUnsafe(`TRUNCATE "rate_limits"`));
    await denied(
      app.$queryRawUnsafe(`SELECT count(*) FROM "_prisma_migrations"`),
    );
  });

  it("não tem atributos de superusuário", async () => {
    const [role] = await db.$queryRawUnsafe<
      { rolsuper: boolean; rolcreatedb: boolean; rolcreaterole: boolean }[]
    >(
      `SELECT rolsuper, rolcreatedb, rolcreaterole FROM pg_roles WHERE rolname = '${ROLE}'`,
    );
    expect(role).toEqual({
      rolsuper: false,
      rolcreatedb: false,
      rolcreaterole: false,
    });
  });

  it("SQL recusa nomes e senhas fora do formato (sem injeção)", () => {
    const base = { role: ROLE, password: PASSWORD, owner: "o", database: "d" };
    expect(() =>
      buildAppRoleSql({ ...base, role: 'x"; DROP TABLE "User' }),
    ).toThrow();
    expect(() => buildAppRoleSql({ ...base, password: "curta" })).toThrow();
    expect(() =>
      buildAppRoleSql({ ...base, password: "a".repeat(40) + "'" }),
    ).toThrow();
  });
});
