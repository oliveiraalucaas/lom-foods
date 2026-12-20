import { defineConfig, devices } from "@playwright/test";
import { getE2eDatabaseUrl } from "./e2e/database-url.mts";

// Carrega o .env local, se existir (no CI as variáveis vêm do workflow).
try {
  process.loadEnvFile(".env");
} catch {
  // sem .env: segue com o ambiente atual
}

// Com E2E_BASE_URL, testa um site já publicado (ex.: produção), sem subir
// servidor nem mexer em banco. Sem ela, sobe o build local num banco _e2e.
const externalBaseUrl = process.env.E2E_BASE_URL;
const port = Number(process.env.E2E_PORT ?? 3217);
const baseURL = externalBaseUrl ?? `http://localhost:${port}`;
const databaseUrl = externalBaseUrl
  ? undefined
  : getE2eDatabaseUrl(process.env);

export default defineConfig({
  testDir: "./e2e",
  // Os fluxos mudam o mesmo banco (pedidos, avaliações): um por vez.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        // Recria o banco E2E (migrations + seed com contas demo) e sobe o build
        // de produção. Rode `npm run build` antes. O DATABASE_URL abaixo já foi
        // validado: só bancos terminados em "_e2e". O app roda com o papel de
        // permissões mínimas, como em produção.
        command: `npx prisma migrate reset --force && npx prisma db seed && node scripts/provision-app-role.mjs && npx next start -p ${port}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
        env: {
          DATABASE_URL: databaseUrl as string,
          NEXTAUTH_URL: baseURL,
          NEXTAUTH_SECRET:
            process.env.NEXTAUTH_SECRET || "e2e-secret-somente-para-testes",
          DATABASE_APP_ROLE: "lom_app_e2e",
          DATABASE_APP_PASSWORD: "e2eSomenteParaTestesLocais0123456789",
          DEMO_LOGIN_ENABLED: "true",
          // Sem Google no E2E: o login é pelas contas demo.
          GOOGLE_CLIENT_ID: "",
          GOOGLE_CLIENT_SECRET: "",
        },
      },
});
