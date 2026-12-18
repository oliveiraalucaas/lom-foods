import { describe, expect, it } from "vitest";
import { getTestDatabaseUrl } from "../test-database-url.mts";

describe("getTestDatabaseUrl (trava contra apagar banco real)", () => {
  it("deriva <banco>_test a partir da DATABASE_URL", () => {
    const url = getTestDatabaseUrl({
      DATABASE_URL: "postgresql://u:p@localhost:5433/lomfoods?schema=public",
    });
    expect(new URL(url).pathname).toBe("/lomfoods_test");
    expect(new URL(url).searchParams.get("schema")).toBe("public");
  });

  it("recusa TEST_DATABASE_URL que não termina em _test", () => {
    expect(() =>
      getTestDatabaseUrl({
        TEST_DATABASE_URL: "postgresql://u:p@db.example.com:5432/producao",
      }),
    ).toThrow(/_test/);
  });

  it("exige alguma URL", () => {
    expect(() => getTestDatabaseUrl({})).toThrow(/DATABASE_URL/);
  });
});
