import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Header from "../_components/header";
import { safeCallbackPath } from "../_helpers/url";
import { isGoogleLoginConfigured } from "../_lib/auth";
import { isDemoLoginEnabled } from "../_lib/demo";
import { getSessionUserId } from "../_lib/session";
import LoginButtons from "./_components/login-buttons";

export const metadata: Metadata = { title: "Entrar" };

interface LoginPageProps {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

const LoginPage = async ({ searchParams }: LoginPageProps) => {
  const { callbackUrl } = await searchParams;
  const target = safeCallbackPath(
    Array.isArray(callbackUrl) ? callbackUrl[0] : callbackUrl,
    process.env.NEXTAUTH_URL,
  );

  if (await getSessionUserId()) redirect(target);

  return (
    <>
      <Header />
      <div className="mx-auto max-w-sm space-y-6 px-5 py-10">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Entrar</h1>
          <p className="text-sm text-muted-foreground">
            Faça login para finalizar pedidos e salvar favoritos.
          </p>
        </div>

        <LoginButtons
          googleEnabled={isGoogleLoginConfigured()}
          demoEnabled={isDemoLoginEnabled()}
          callbackUrl={target}
        />

        <p className="text-xs text-muted-foreground">
          Ao entrar, você concorda com a{" "}
          <Link href="/privacy" className="underline">
            política de privacidade
          </Link>
          .
        </p>
      </div>
    </>
  );
};

export default LoginPage;
