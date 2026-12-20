"use client";

import { FormEvent, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { deleteAccount } from "@/app/_actions/account";
import { actionErrorMessages } from "@/app/_actions/result";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import { DELETE_ACCOUNT_CONFIRMATION } from "@/app/_lib/schemas";

const DeleteAccountForm = () => {
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const confirmed = confirmation === DELETE_ACCOUNT_CONFIRMATION;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!confirmed) return;
    setIsSubmitting(true);
    try {
      const result = await deleteAccount({ confirmation });
      if (!result.success) {
        toast.error(actionErrorMessages[result.error]);
        return;
      }
      // Recarregamento completo de propósito: zera o estado de sessão do
      // NextAuth no navegador (a sessão já foi apagada no servidor).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch {
      toast.error("Não foi possível excluir a conta.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="delete-confirmation" className="block text-sm">
        Digite <strong>{DELETE_ACCOUNT_CONFIRMATION}</strong> para confirmar
      </label>
      <Input
        id="delete-confirmation"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        autoComplete="off"
      />
      <Button
        type="submit"
        variant="destructive"
        disabled={!confirmed || isSubmitting}
      >
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Excluir minha conta
      </Button>
    </form>
  );
};

export default DeleteAccountForm;
