import { describe, expect, it } from "vitest";
import { getE2eDatabaseUrl } from "@/e2e/database-url.mts";

const DEV = "postgresql://u:p@localhost:5433/lomfoods?schema=public";

describe("getE2eDatabaseUrl", () => {
  it("deriva <banco>_e2e da DATABASE_URL", () => {
    expect(getE2eDatabaseUrl({ DATABASE_URL: DEV })).toBe(
      "postgresql://u:p@localhost:5433/lomfoods_e2e?schema=public",
    );
  });

  it("aceita E2E_DATABASE_URL terminada em _e2e", () => {
    const url = "postgresql://u:p@db:5432/outro_e2e";
    expect(
      getE2eDatabaseUrl({ DATABASE_URL: DEV, E2E_DATABASE_URL: url }),
    ).toBe(url);
  });

  it("recusa banco que não termina em _e2e (nunca apaga dev/produção)", () => {
    expect(() => getE2eDatabaseUrl({ E2E_DATABASE_URL: DEV })).toThrow(/_e2e/);
  });

  it("exige alguma URL", () => {
    expect(() => getE2eDatabaseUrl({})).toThrow();
  });
});
