import { expect, test } from "./fixtures";

const cspNonce = (csp: string | undefined) =>
  csp?.match(/'nonce-([^']+)'/)?.[1];

test.describe("cabeçalhos de segurança", () => {
  test("páginas têm CSP com nonce e cabeçalhos de proteção", async ({
    page,
  }) => {
    const response = await page.goto("/");
    const headers = response!.headers();

    const csp = headers["content-security-policy"];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(cspNonce(csp)).toBeTruthy();

    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("o nonce muda a cada requisição e está em todos os scripts", async ({
    page,
    request,
  }) => {
    const first = cspNonce(
      (await request.get("/")).headers()["content-security-policy"],
    );
    const response = await page.goto("/");
    const second = cspNonce(response!.headers()["content-security-policy"]);
    expect(first).toBeTruthy();
    expect(second).not.toBe(first);

    const scripts = await page
      .locator("script")
      .evaluateAll((elements) =>
        elements.map((el) => (el as HTMLScriptElement).nonce),
      );
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.every((nonce) => nonce === second)).toBe(true);
  });

  test.describe("XSS", () => {
    // O bloqueio gera, de propósito, um aviso de CSP no console.
    test.use({ allowedConsoleErrors: [/Content Security Policy/] });

    test("HTML injetado com handler inline (XSS) é bloqueado", async ({
      page,
    }) => {
      await page.goto("/");

      // Simula um XSS armazenado: HTML vindo de dado do usuário inserido na
      // página. O handler inline (onerror) não pode executar.
      const result = await page.evaluate(
        () =>
          new Promise<{ ran: boolean; violated: string | null }>((resolve) => {
            let violated: string | null = null;
            document.addEventListener("securitypolicyviolation", (event) => {
              violated = event.violatedDirective;
            });
            const container = document.createElement("div");
            container.innerHTML =
              '<img src="/nao-existe.png" onerror="window.__injected = true">';
            document.body.appendChild(container);
            setTimeout(
              () =>
                resolve({
                  ran: Boolean((window as { __injected?: boolean }).__injected),
                  violated,
                }),
              1000,
            );
          }),
      );

      expect(result.ran).toBe(false);
      expect(result.violated).toMatch(/^script-src/);
    });
  });

  test("404 de rota desconhecida também funciona com o CSP", async ({
    page,
  }) => {
    const response = await page.goto("/rota-que-nao-existe");
    expect(response?.status()).toBe(404);
    await page.getByRole("link", { name: "Voltar ao início" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
