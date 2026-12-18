"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signInAsDemo } from "@/app/_actions/demo";
import { actionErrorMessages } from "@/app/_actions/result";
import { Button } from "@/app/_components/ui/button";

interface LoginButtonsProps {
  googleEnabled: boolean;
  demoEnabled: boolean;
  callbackUrl: string;
}

const LoginButtons = ({
  googleEnabled,
  demoEnabled,
  callbackUrl,
}: LoginButtonsProps) => {
  const [pending, setPending] = useState<string | null>(null);

  const handleDemo = async (account: "customer" | "owner") => {
    setPending(account);
    try {
      const result = await signInAsDemo(account);
      if (!result.success) {
        toast.error(actionErrorMessages[result.error]);
        return;
      }
      // Recarrega para o SessionProvider ler o novo cookie de sessão.
      window.location.assign(
        account === "customer" ? callbackUrl : result.data.redirectTo,
      );
    } catch {
      toast.error("Não foi possível entrar. Tente novamente.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="space-y-6">
      {googleEnabled && (
        <Button
          className="w-full"
          variant="outline"
          onClick={() => {
            setPending("google");
            void signIn("google", { callbackUrl });
          }}
          disabled={pending !== null}
        >
          {pending === "google" && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          Entrar com Google
        </Button>
      )}

      {demoEnabled && (
        <div className="space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">Testar sem conta</h2>
          <p className="text-xs text-muted-foreground">
            Contas de demonstração <strong>compartilhadas</strong> com outros
            visitantes. Não escreva dados pessoais em pedidos ou avaliações.
          </p>
          <Button
            className="w-full"
            onClick={() => handleDemo("customer")}
            disabled={pending !== null}
          >
            {pending === "customer" && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Entrar como cliente demo
          </Button>
          <Button
            className="w-full"
            variant="secondary"
            onClick={() => handleDemo("owner")}
            disabled={pending !== null}
          >
            {pending === "owner" && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Entrar como restaurante demo
          </Button>
        </div>
      )}

      {!googleEnabled && !demoEnabled && (
        <p className="text-sm text-muted-foreground">
          Nenhuma forma de login está configurada neste ambiente.
        </p>
      )}
    </div>
  );
};

export default LoginButtons;
