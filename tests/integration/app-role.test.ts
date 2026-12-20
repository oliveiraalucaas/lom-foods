import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/prisma/generated/client";
import { createPrismaClient } from "@/app/_lib/prisma-client";
import {
  appDatabaseUrl,
  buildAppRoleSql,
  buildRoleSql,
} from "@/scripts/app-role.mjs";
import { provisionAppRole, safeError } from "@/scripts/provision-app-role.mjs";
import { createFixtures, db, resetDatabase } from "../helpers/db";

const ROLE = "lom_app_test";
const PASSWORD = "a".repeat(16) + "B".repeat(16) + "1234";
let app: PrismaClient;
const env = (extra: Record<string, string | undefined> = {}) => ({
  DATABASE_URL: process.env.DATABASE_URL,
  DATABASE_APP_ROLE: ROLE,
  DATABASE_APP_PASSWORD: PASSWORD,
  ...extra,
});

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

  expect(await provisionAppRole(process.env.DATABASE_URL!, env())).toBe(true);
  app = createPrismaClient(appDatabaseUrl(env())!);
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

  it("cria e atualiza o papel com um dono sem SUPERUSER (como no Neon)", async () => {
    const dono = "dono_sem_super_test";
    const papel = "lom_app_neon_test";
    const limpar = async () => {
      for (const nome of [papel, dono]) {
        await db.$executeRawUnsafe(`DROP ROLE IF EXISTS "${nome}"`);
      }
    };
    await limpar();
    await db.$executeRawUnsafe(
      `CREATE ROLE "${dono}" NOLOGIN CREATEROLE CREATEDB NOSUPERUSER`,
    );
    const comoDono = (password: string) =>
      db.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL ROLE "${dono}"`);
        for (const statement of buildRoleSql({ role: papel, password })) {
          await tx.$executeRawUnsafe(statement);
        }
      });
    try {
      await comoDono(PASSWORD); // cria
      await comoDono("D".repeat(40)); // atualiza (rotação a cada build)
      const [attrs] = await db.$queryRawUnsafe<
        { rolsuper: boolean; rolcanlogin: boolean; rolcreaterole: boolean }[]
      >(
        `SELECT rolsuper, rolcanlogin, rolcreaterole FROM pg_roles WHERE rolname = '${papel}'`,
      );
      expect(attrs).toEqual({
        rolsuper: false,
        rolcanlogin: true,
        rolcreaterole: false,
      });
    } finally {
      await limpar();
    }
  });

  it("recusa um papel que já existe com atributos a mais", async () => {
    const papel = "lom_app_inflado_test";
    await db.$executeRawUnsafe(`DROP ROLE IF EXISTS "${papel}"`);
    await db.$executeRawUnsafe(`CREATE ROLE "${papel}" LOGIN BYPASSRLS`);
    try {
      await expect(
        (async () => {
          for (const statement of buildRoleSql({
            role: papel,
            password: PASSWORD,
          })) {
            await db.$executeRawUnsafe(statement);
          }
        })(),
      ).rejects.toThrow(/atributos além do mínimo/);
    } finally {
      await db.$executeRawUnsafe(`DROP ROLE IF EXISTS "${papel}"`);
    }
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

  it("sem DATABASE_APP_PASSWORD, nada é criado e o app usa a DATABASE_URL", async () => {
    const semSenha = env({ DATABASE_APP_PASSWORD: undefined });
    expect(appDatabaseUrl(semSenha)).toBeUndefined();
    expect(await provisionAppRole(process.env.DATABASE_URL!, semSenha)).toBe(
      false,
    );
  });

  it("URL do app troca só usuário e senha da DATABASE_URL", () => {
    const url = new URL(
      appDatabaseUrl({
        DATABASE_URL:
          "postgresql://dono:segredo@host.exemplo:5432/banco?sslmode=require",
        DATABASE_APP_PASSWORD: PASSWORD,
      })!,
    );
    expect(url.username).toBe("lom_app");
    expect(url.password).toBe(PASSWORD);
    expect(url.host).toBe("host.exemplo:5432");
    expect(url.pathname).toBe("/banco");
    expect(url.searchParams.get("sslmode")).toBe("require");
    expect(() =>
      appDatabaseUrl(env({ DATABASE_APP_PASSWORD: "curta" })),
    ).toThrow();
    expect(() =>
      appDatabaseUrl(env({ DATABASE_APP_ROLE: 'x"; DROP ROLE "y' })),
    ).toThrow();
  });

  it("falha o build se o app não conecta com o papel", async () => {
    const semBanco = new URL(process.env.DATABASE_URL!);
    semBanco.pathname = "/banco_que_nao_existe";
    await expect(
      provisionAppRole(
        process.env.DATABASE_URL!,
        env({ DATABASE_URL: semBanco.toString() }),
      ),
    ).rejects.toThrow(/^Falha ao preparar o papel do app/);
  });

  it("mensagem de erro mascara senha e connection strings", () => {
    const masked = String(
      safeError(
        {
          meta: {
            message: `falhou: ALTER ROLE x PASSWORD '${PASSWORD}' em postgresql://u:${PASSWORD}@h/db`,
          },
        },
        PASSWORD,
      ),
    );
    expect(masked).not.toContain(PASSWORD);
    expect(masked).not.toContain("postgresql://");
    expect(masked).toContain("PASSWORD '***'");
  });

  it("erro do banco não expõe a senha nem a URL", async () => {
    const error = await provisionAppRole(
      process.env.DATABASE_URL!,
      env({ DATABASE_APP_ROLE: "pg_proibido" }),
    ).catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).toMatch(/Falha ao preparar o papel do app/);
    expect(String(error)).not.toContain(PASSWORD);
    expect(String(error)).not.toMatch(/postgres(ql)?:\/\//);
  });

  it("rodar de novo (todo build) é idempotente e troca a senha", async () => {
    const nova = "C".repeat(40);
    expect(
      await provisionAppRole(
        process.env.DATABASE_URL!,
        env({ DATABASE_APP_PASSWORD: nova }),
      ),
    ).toBe(true);
    const comNova = createPrismaClient(
      appDatabaseUrl(env({ DATABASE_APP_PASSWORD: nova }))!,
    );
    const comAntiga = createPrismaClient(appDatabaseUrl(env())!);
    try {
      expect(await comNova.restaurant.count()).toBe(2);
      await expect(comAntiga.$queryRawUnsafe("SELECT 1")).rejects.toThrow();
    } finally {
      await comNova.$disconnect();
      await comAntiga.$disconnect();
    }
    await provisionAppRole(process.env.DATABASE_URL!, env());
    await app.$disconnect();
    app = createPrismaClient(appDatabaseUrl(env())!);
  });
});
