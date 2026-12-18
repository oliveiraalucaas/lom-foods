import { expect, test } from "./fixtures";

test.describe("visitante anônimo", () => {
  test("home com marca, idioma e notas dos restaurantes", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle("LOM Foods");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(page.getByText("Restaurantes Recomendados")).toBeVisible();
    // O seed avalia o Sakura Sushi (5) e o Forno Napoli (4); o resto é "Novo".
    await expect(page.getByTestId("restaurant-rating").first()).toBeVisible();
    await expect(
      page.getByTestId("restaurant-rating").filter({ hasText: "Novo" }).first(),
    ).toBeVisible();
  });

  test("link do restaurante tem área clicável real", async ({ page }) => {
    await page.goto("/");
    const box = await page
      .locator('a[aria-label][href^="/restaurants/"]')
      .first()
      .boundingBox();
    expect(box?.width).toBeGreaterThan(100);
    expect(box?.height).toBeGreaterThan(100);
  });

  test("busca com caracteres especiais e mensagens de vazio", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("searchbox", { name: "Buscar restaurantes" })
      .fill("Pizza & Cia");
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(
      page.getByRole("heading", { name: 'Resultados para "Pizza & Cia"' }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Pizza & Cia" }).first(),
    ).toBeVisible();

    await page.goto("/restaurants?search=xyzinexistente");
    await expect(
      page.getByText("Nenhum restaurante encontrado."),
    ).toBeVisible();

    await page.goto("/restaurants");
    await expect(
      page.getByText("Digite o nome de um restaurante para buscar."),
    ).toBeVisible();
  });

  test("página inexistente responde 404 de verdade", async ({ page }) => {
    const response = await page.goto("/products/nao-existe");
    expect(response?.status()).toBe(404);
    await expect(page.getByText("Página não encontrada")).toBeVisible();
  });

  test("sacola persiste ao recarregar e pede login para finalizar", async ({
    page,
  }) => {
    await page.goto("/restaurants?search=Brasa");
    await page.getByRole("link", { name: "Brasa Burger" }).first().click();
    await page.waitForURL(/\/restaurants\/[0-9a-f-]{36}$/);
    const restaurantUrl = page.url();

    await page.locator('a[href^="/products/"]').first().click();
    await page.waitForURL(/\/products\/[0-9a-f-]{36}$/);
    const productName = await page.locator("h1").innerText();
    await page.getByRole("button", { name: "Aumentar quantidade" }).click();
    await page.getByRole("button", { name: "Adicionar à sacola" }).click();

    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText(productName)).toBeVisible();
    await expect(
      sheet.getByRole("button", { name: "Entrar para finalizar" }),
    ).toBeVisible();

    await page.goto(restaurantUrl);
    await page.reload();
    await page.getByRole("button", { name: "Ver sacola" }).click();
    await expect(page.getByRole("dialog").getByText(productName)).toBeVisible();

    const decrease = page
      .getByRole("dialog")
      .getByRole("button", { name: `Diminuir quantidade de ${productName}` });
    await decrease.click();
    await expect(decrease).toBeDisabled();
  });

  test("painel exige login e callbackUrl externo é ignorado", async ({
    page,
    baseURL,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?callbackUrl=(%2F|\/)dashboard/);

    await page.goto(
      "/login?callbackUrl=" + encodeURIComponent("https://evil.example/x"),
    );
    await page
      .getByRole("button", { name: "Entrar como cliente demo" })
      .click();
    // Depois do login, fica no próprio site (na home), nunca no domínio externo.
    await page.waitForURL(
      (url) => url.origin === new URL(baseURL!).origin && url.pathname === "/",
    );
  });
});
