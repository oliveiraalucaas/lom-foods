import { afterEach, describe, expect, it, vi } from "vitest";

const constructed: unknown[] = [];
vi.mock("@/app/_lib/prisma-client", () => ({
  createPrismaClient: (connectionString: string) => {
    constructed.push(connectionString);
    return {};
  },
}));

const loadDb = async (env: Record<string, string | undefined>) => {
  vi.resetModules();
  constructed.length = 0;
  delete (globalThis as { cachedPrisma?: unknown }).cachedPrisma;
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  await import("@/app/_lib/prisma");
  return constructed[0] as string;
};

afterEach(() => {
  vi.unstubAllEnvs();
  delete (globalThis as { cachedPrisma?: unknown }).cachedPrisma;
});

describe("cliente Prisma do app", () => {
  it("com DATABASE_APP_PASSWORD, conecta com o papel de permissões mínimas", async () => {
    const connectionString = await loadDb({
      DATABASE_URL: "postgresql://dono:segredo@host.exemplo/banco",
      DATABASE_APP_PASSWORD: "x".repeat(48),
    });
    const url = new URL(connectionString);
    expect(url.username).toBe("lom_app");
    expect(url.password).toBe("x".repeat(48));
    expect(url.host).toBe("host.exemplo");
  });

  it("sem a senha, usa a DATABASE_URL padrão", async () => {
    const connectionString = await loadDb({
      DATABASE_URL: "postgresql://dono:segredo@host.exemplo/banco",
      DATABASE_APP_PASSWORD: undefined,
    });
    expect(connectionString).toBe(
      "postgresql://dono:segredo@host.exemplo/banco",
    );
  });
});
