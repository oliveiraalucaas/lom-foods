"use client";

import { HeartIcon } from "lucide-react";
import useToggleFavoriteRestaurant from "../_hooks/use-toggle-favorite-restaurant";
import { cn } from "../_lib/utils";
import { Button } from "./ui/button";

interface FavoriteButtonProps {
  restaurantId: string;
  restaurantName: string;
  isFavorite: boolean;
  /** Esconde o botão para visitantes sem login. */
  hideWhenLoggedOut?: boolean;
  className?: string;
  iconSize?: number;
}

const FavoriteButton = ({
  restaurantId,
  restaurantName,
  isFavorite,
  hideWhenLoggedOut = false,
  className,
  iconSize = 16,
}: FavoriteButtonProps) => {
  const { handleFavoriteClick, isPending, isAuthenticated } =
    useToggleFavoriteRestaurant(restaurantId);

  if (hideWhenLoggedOut && !isAuthenticated) return null;

  return (
    <Button
      size="icon"
      className={cn(
        "rounded-full bg-gray-700",
        isFavorite && "bg-primary hover:bg-gray-700",
        className,
      )}
      onClick={handleFavoriteClick}
      disabled={isPending}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite
          ? `Remover ${restaurantName} dos favoritos`
          : `Favoritar ${restaurantName}`
      }
    >
      <HeartIcon size={iconSize} className="fill-white" />
    </Button>
  );
};

export default FavoriteButton;
