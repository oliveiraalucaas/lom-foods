import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "../_components/header";
import { Button } from "../_components/ui/button";
import { getAccountSummary } from "../_data/account";
import { isDemoUserId } from "../_lib/demo";
import { getSessionUserId } from "../_lib/session";
import DeleteAccountForm from "./_components/delete-account-form";

export const metadata: Metadata = { title: "Minha conta" };

const MyAccountPage = async () => {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login?callbackUrl=/my-account");

  const account = await getAccountSummary(userId);
  if (!account) redirect("/login?callbackUrl=/my-account");

  const isDemo = isDemoUserId(userId);

  return (
    <>
      <Header />
      <div className="mx-auto max-w-md space-y-8 px-5 py-6">
        <section className="space-y-1">
          <h1 className="text-lg font-semibold">Minha conta</h1>
          <p className="text-sm">{account.name}</p>
          <p className="text-sm text-muted-foreground">{account.email}</p>
          <p className="text-xs text-muted-foreground">
            {account._count.orders} pedidos ·{" "}
            {account._count.favoriteRestaurants} favoritos ·{" "}
            {account._count.reviews} avaliações
          </p>
        </section>

        <section className="space-y-2" aria-labelledby="export-title">
          <h2 id="export-title" className="font-semibold">
            Seus dados
          </h2>
          <p className="text-sm text-muted-foreground">
            Baixe tudo o que guardamos sobre você (conta, pedidos, favoritos e
            avaliações) em um arquivo JSON.
          </p>
          <Button asChild variant="outline">
            {/* Download direto: não é navegação do app. */}
            <a href="/api/account/export" download>
              Baixar meus dados
            </a>
          </Button>
        </section>

        <section className="space-y-2" aria-labelledby="delete-title">
          <h2 id="delete-title" className="font-semibold">
            Excluir conta
          </h2>
          <p className="text-sm text-muted-foreground">
            Apaga sua conta e todos os seus pedidos, avaliações e favoritos. Não
            dá para desfazer.
          </p>
          {isDemo ? (
            <p className="text-sm text-muted-foreground">
              Esta é uma conta de demonstração compartilhada e não pode ser
              excluída.
            </p>
          ) : (
            <DeleteAccountForm />
          )}
        </section>

        <p className="text-xs text-muted-foreground">
          Saiba como tratamos seus dados na{" "}
          <Link href="/privacy" className="underline">
            política de privacidade
          </Link>
          .
        </p>
      </div>
    </>
  );
};

export default MyAccountPage;
