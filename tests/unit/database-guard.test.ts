import { describe, expect, it } from "vitest";
import {
  neonEndpointId,
  previewDatabaseError,
} from "@/scripts/database-guard.mjs";

const PROD_HOST = "ep-prod-123.sa-east-1.aws.neon.tech";
const prodPooled = `postgresql://u:p@ep-prod-123-pooler.sa-east-1.aws.neon.tech/neondb`;
const prodDirect = `postgresql://u:p@${PROD_HOST}/neondb`;
const branchPooled = `postgresql://u:p@ep-branch-9-pooler.sa-east-1.aws.neon.tech/neondb`;
const branchDirect = `postgresql://u:p@ep-branch-9.sa-east-1.aws.neon.tech/neondb`;

describe("neonEndpointId", () => {
  it("normaliza host com e sem pooler, e URL", () => {
    expect(neonEndpointId(PROD_HOST)).toBe("ep-prod-123");
    expect(neonEndpointId(prodPooled)).toBe("ep-prod-123");
    expect(neonEndpointId(undefined)).toBeNull();
  });
});

describe("previewDatabaseError", () => {
  it("recusa preview que usa o banco de produção (pool ou direto)", () => {
    for (const databaseUrls of [
      [prodPooled, prodDirect],
      [branchPooled, prodDirect],
      [prodPooled, branchDirect],
    ]) {
      expect(
        previewDatabaseError({
          vercelEnv: "preview",
          databaseUrls,
          productionHost: PROD_HOST,
        }),
      ).toMatch(/PRODUÇÃO/);
    }
  });

  it("aceita preview num branch próprio", () => {
    expect(
      previewDatabaseError({
        vercelEnv: "preview",
        databaseUrls: [branchPooled, branchDirect],
        productionHost: PROD_HOST,
      }),
    ).toBeNull();
  });

  it("preview sem o host de produção configurado falha (não arrisca)", () => {
    expect(
      previewDatabaseError({
        vercelEnv: "preview",
        databaseUrls: [branchPooled],
        productionHost: undefined,
      }),
    ).toMatch(/PRODUCTION_DATABASE_HOST/);
  });

  it("produção e ambiente local não são afetados", () => {
    for (const vercelEnv of ["production", undefined]) {
      expect(
        previewDatabaseError({
          vercelEnv,
          databaseUrls: [prodPooled],
          productionHost: PROD_HOST,
        }),
      ).toBeNull();
    }
  });
});
