import { describe, expect, it } from "vitest";
import { isAuthorizedCronRequest } from "@/app/_lib/cron-auth";

const SECRET = "s".repeat(40);

describe("isAuthorizedCronRequest", () => {
  it("aceita o Bearer com o segredo exato", () => {
    expect(isAuthorizedCronRequest(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it.each([
    [null],
    [""],
    [SECRET],
    [`Bearer ${SECRET}x`],
    [`bearer ${SECRET}`],
    [`Bearer ${"t".repeat(40)}`],
  ])("recusa cabeçalho inválido %s", (authorization) => {
    expect(isAuthorizedCronRequest(authorization, SECRET)).toBe(false);
  });

  it("falha fechada sem segredo ou com segredo curto", () => {
    expect(isAuthorizedCronRequest("Bearer undefined", undefined)).toBe(false);
    expect(isAuthorizedCronRequest("Bearer ", "")).toBe(false);
    expect(isAuthorizedCronRequest("Bearer curto", "curto")).toBe(false);
  });
});
