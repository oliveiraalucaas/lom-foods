import { test as base, expect, type Page } from "@playwright/test";

/**
 * Falha o teste se a página tiver erro de JavaScript ou erro no console.
 * Respostas 404 esperadas (páginas inexistentes) são ignoradas, e um teste
 * pode declarar outros erros esperados com `allowedConsoleErrors`.
 */
const watchPage = (page: Page, problems: string[]) => {
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !/404/.test(message.text())) {
      problems.push(`console: ${message.text()}`);
    }
  });
};

export const test = base.extend<{
  allowedConsoleErrors: RegExp[];
  consoleGuard: void;
}>({
  allowedConsoleErrors: [[], { option: true }],
  consoleGuard: [
    async ({ page, context, allowedConsoleErrors }, use) => {
      const problems: string[] = [];
      watchPage(page, problems);
      context.on("page", (other) => watchPage(other, problems));
      await use();
      const unexpected = problems.filter(
        (problem) => !allowedConsoleErrors.some((re) => re.test(problem)),
      );
      expect(unexpected, "erros de console/página").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export type DemoAccount = "cliente" | "restaurante";

/** Entra por um dos botões de demonstração da página /login. */
export const loginAsDemo = async (
  page: Page,
  account: DemoAccount,
  callbackUrl?: string,
) => {
  const query = callbackUrl
    ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "";
  await page.goto(`/login${query}`);
  await page
    .getByRole("button", { name: `Entrar como ${account} demo` })
    .click();
};

/** Adiciona o primeiro produto da página do restaurante e finaliza o pedido. */
export const placeOrderFromRestaurantPage = async (page: Page) => {
  await page.locator('a[href^="/products/"]').first().click();
  await page.waitForURL(/\/products\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Adicionar à sacola" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Finalizar pedido" })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Finalizar" })
    .click();
  await expect(page.getByText("Pedido finalizado com sucesso!")).toBeVisible();
};
