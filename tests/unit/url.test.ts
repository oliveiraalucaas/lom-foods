import { describe, expect, it } from "vitest";
import { safeCallbackPath } from "@/app/_helpers/url";

const SITE = "https://lomfoods.example";

describe("safeCallbackPath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/restaurants/1?x=2", "/restaurants/1?x=2"],
    [`${SITE}/my-orders?a=1`, "/my-orders?a=1"],
  ])("aceita destino interno %s", (raw, expected) => {
    expect(safeCallbackPath(raw, SITE)).toBe(expected);
  });

  it.each([
    [undefined],
    [null],
    [""],
    ["//evil.example/x"],
    ["/\\evil.example"],
    ["https://evil.example/dashboard"],
    ["https://lomfoods.example.evil.example/dashboard"],
    ["http://lomfoods.example/dashboard"],
    ["javascript:alert(1)"],
    ["dashboard"],
  ])("recusa destino externo ou inválido %s", (raw) => {
    expect(safeCallbackPath(raw, SITE)).toBe("/");
  });

  it("sem siteUrl recusa qualquer URL absoluta", () => {
    expect(safeCallbackPath(`${SITE}/x`)).toBe("/");
  });
});
