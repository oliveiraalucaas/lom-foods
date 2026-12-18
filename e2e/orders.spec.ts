import { type Browser, type Page } from "@playwright/test";
import {
  expect,
  loginAsDemo,
  placeOrderFromRestaurantPage,
  test,
} from "./fixtures";

const openCustomer = async (browser: Browser) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await loginAsDemo(page, "cliente");
  await page.waitForURL("/");
  return page;
};

const openOwner = async (browser: Browser) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await loginAsDemo(page, "restaurante");
  await page.waitForURL("/dashboard");
  return page;
};

const goToBrasaBurger = async (page: Page) => {
  await page.goto("/restaurants?search=Brasa");
  await page.getByRole("link", { name: "Brasa Burger" }).first().click();
  await page.waitForURL(/\/restaurants\/[0-9a-f-]{36}$/);
  return page.url();
};

/** Faz um pedido no Brasa Burger e devolve o id (o mais recente da lista). */
const placeBrasaOrder = async (page: Page) => {
  await goToBrasaBurger(page);
  await placeOrderFromRestaurantPage(page);
  await page.goto("/my-orders");
  const orderId = await page
    .getByTestId("my-order")
    .first()
    .getAttribute("data-order-id");
  expect(orderId).toBeTruthy();
  return orderId as string;
};

test.describe("pedido do começo ao fim", () => {
  test("cliente não acessa o painel nem vê o link", async ({ browser }) => {
    const page = await openCustomer(browser);
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect(page.getByText("Cliente Demo")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Painel do restaurante" }),
    ).toHaveCount(0);

    const response = await page.goto("/dashboard");
    expect(response?.status()).toBe(404);
  });

  test("dono avança o status, cliente avalia e a nota aparece", async ({
    browser,
  }) => {
    const customer = await openCustomer(browser);
    const orderId = await placeBrasaOrder(customer);
    const myOrder = customer.locator(`[data-order-id="${orderId}"]`);
    await expect(myOrder.getByText("Confirmado")).toBeVisible();
    await expect(
      myOrder.getByRole("button", { name: "Cancelar pedido" }),
    ).toBeVisible();

    const owner = await openOwner(browser);
    await owner.getByRole("button", { name: "Abrir menu" }).click();
    await expect(
      owner.getByRole("link", { name: "Painel do restaurante" }),
    ).toBeVisible();
    await owner.keyboard.press("Escape");

    const card = owner.locator(`[data-order-id="${orderId}"]`);
    // Do cliente, o painel mostra só o primeiro nome (sem e-mail).
    await expect(card).toContainText("Cliente");
    await expect(card).not.toContainText("@");

    const steps = [
      ["Começar preparo", "Preparando"],
      ["Saiu para entrega", "Em transporte"],
      ["Marcar como entregue", "Finalizado"],
    ] as const;
    for (const [button, label] of steps) {
      await card.getByRole("button", { name: button }).click();
      await expect(card.getByText(label, { exact: true })).toBeVisible();

      if (label === "Preparando") {
        await customer.reload();
        await expect(myOrder.getByText("Preparando")).toBeVisible();
        await expect(
          myOrder.getByRole("button", { name: "Cancelar pedido" }),
        ).toHaveCount(0);
      }
    }
    await expect(card.getByRole("button")).toHaveCount(0);

    await customer.reload();
    await myOrder.getByRole("button", { name: "Avaliar" }).click();
    const dialog = customer.getByRole("alertdialog");
    const submit = dialog.getByRole("button", { name: "Enviar avaliação" });
    await expect(submit).toBeDisabled();
    await dialog.getByRole("radio", { name: "4 de 5" }).click();
    await dialog
      .getByLabel("Comentário (opcional)")
      .fill("Teste E2E: chegou quentinho.");
    await submit.click();
    await expect(customer.getByText("Obrigado pela avaliação!")).toBeVisible();
    await expect(myOrder.getByLabel("Sua avaliação: 4 de 5")).toBeVisible();
    await expect(myOrder.getByRole("button", { name: "Avaliar" })).toHaveCount(
      0,
    );

    await goToBrasaBurger(customer);
    await expect(
      customer.getByText("Teste E2E: chegou quentinho."),
    ).toBeVisible();
    await expect(
      customer.getByTestId("restaurant-rating").first(),
    ).toHaveAttribute("aria-label", /^Nota \d,\d de 5, \d+ avaliaç/);
    const review = customer.getByTestId("restaurant-review").first();
    await expect(review).toContainText("Cliente");
    await expect(review).not.toContainText("Demo");
  });

  test("cliente cancela pedido confirmado e o painel reflete", async ({
    browser,
  }) => {
    const customer = await openCustomer(browser);
    const orderId = await placeBrasaOrder(customer);
    const myOrder = customer.locator(`[data-order-id="${orderId}"]`);

    await myOrder.getByRole("button", { name: "Cancelar pedido" }).click();
    await customer
      .getByRole("alertdialog")
      .getByRole("button", { name: "Cancelar pedido" })
      .click();
    await expect(customer.getByText("Pedido cancelado.")).toBeVisible();
    await expect(myOrder.getByText("Cancelado")).toBeVisible();

    const owner = await openOwner(browser);
    const card = owner.locator(`[data-order-id="${orderId}"]`);
    await expect(card.getByText("Cancelado", { exact: true })).toBeVisible();
    await expect(card.getByRole("button")).toHaveCount(0);
  });

  test("logout encerra a sessão demo", async ({ browser }) => {
    const page = await openCustomer(browser);
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.getByRole("button", { name: "Sair da conta" }).click();
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  });
});
