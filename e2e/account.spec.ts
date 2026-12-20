import { expect, loginAsDemo, test } from "./fixtures";

test.describe("privacidade e conta (LGPD)", () => {
  test("política de privacidade é pública e linkada no menu e no login", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.getByRole("link", { name: "Privacidade" }).click();
    await expect(
      page.getByRole("heading", { name: "Política de privacidade" }),
    ).toBeVisible();
    await expect(page.getByText("Lei 13.709/2018")).toBeVisible();

    await page.goto("/login");
    await expect(
      page.getByRole("link", { name: "política de privacidade" }),
    ).toHaveAttribute("href", "/privacy");
  });

  test("minha conta exige login", async ({ page }) => {
    await page.goto("/my-account");
    await expect(page).toHaveURL(/\/login\?callbackUrl=(%2F|\/)my-account/);
  });

  test("conta demo baixa os próprios dados e não pode ser excluída", async ({
    page,
  }) => {
    await loginAsDemo(page, "cliente", "/my-account");
    await page.waitForURL(/\/my-account$/);
    await expect(
      page.getByRole("heading", { name: "Minha conta" }),
    ).toBeVisible();
    await expect(page.getByText("cliente.demo@lomfoods.example")).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Baixar meus dados" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("lom-foods-meus-dados.json");
    expect(new URL(download.url()).pathname).toBe("/api/account/export");
    // Conteúdo lido pela mesma sessão (salvar o arquivo depende do ambiente).
    const response = await page.request.get("/api/account/export");
    expect(response.headers()["content-disposition"]).toContain("attachment");
    const data = await response.json();
    expect(data.conta.email).toBe("cliente.demo@lomfoods.example");
    expect(data.pedidos.length).toBeGreaterThan(0);
    expect(JSON.stringify(data)).not.toContain("restaurante.demo@");

    await expect(
      page.getByText("conta de demonstração compartilhada"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Excluir minha conta" }),
    ).toHaveCount(0);
  });
});
