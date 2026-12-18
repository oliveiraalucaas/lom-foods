"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { toggleFavoriteRestaurant } from "../_actions/restaurant";
import { actionErrorMessages } from "../_actions/result";

/**
 * Favoritar/desfavoritar um restaurante. O usuário é lido da sessão no
 * servidor; aqui só usamos a sessão para pedir login antes.
 */
const useToggleFavoriteRestaurant = (restaurantId: string) => {
  const router = useRouter();
  const { status } = useSession();
  const [isPending, setIsPending] = useState(false);

  const handleFavoriteClick = async () => {
    if (status !== "authenticated") {
      toast.error(actionErrorMessages.UNAUTHENTICATED);
      return;
    }
    if (isPending) return;

    setIsPending(true);
    try {
      const result = await toggleFavoriteRestaurant(restaurantId);
      if (!result.success) {
        toast.error(actionErrorMessages[result.error]);
        return;
      }

      toast.success(
        result.data.isFavorite
          ? "Restaurante favoritado."
          : "Restaurante removido dos favoritos.",
        {
          action: {
            label: "Ver Favoritos",
            onClick: () => router.push("/my-favorite-restaurants"),
          },
        },
      );
    } catch {
      toast.error("Erro ao favoritar restaurante.");
    } finally {
      setIsPending(false);
    }
  };

  return {
    handleFavoriteClick,
    isPending,
    isAuthenticated: status === "authenticated",
  };
};

export default useToggleFavoriteRestaurant;
