import { toast } from "sonner";
import { toggleFavoriteRestaurant } from "../_actions/restaurant";
import { actionErrorMessages } from "../_actions/result";
import { UserFavoriteRestaurant } from "@prisma/client";
import { useRouter } from "next/navigation";

interface UseToggleFavoriteRestaurantProps {
  userId?: string;
  userFavoriteRestaurants?: UserFavoriteRestaurant[];
  restaurantId: string;
}

const useToggleFavoriteRestaurant = ({
  userId,
  restaurantId,
}: UseToggleFavoriteRestaurantProps) => {
  const router = useRouter();

  const handleFavoriteClick = async () => {
    if (!userId) {
      toast.error(actionErrorMessages.UNAUTHENTICATED);
      return;
    }

    try {
      const result = await toggleFavoriteRestaurant(restaurantId);
      if (!result.success) {
        toast.error(actionErrorMessages[result.error]);
        return;
      }

      toast(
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
    }
  };

  return { handleFavoriteClick };
};

export default useToggleFavoriteRestaurant;
