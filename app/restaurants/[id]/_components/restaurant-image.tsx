"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Restaurant, UserFavoriteRestaurant } from "@prisma/client";
import { ChevronLeftIcon } from "lucide-react";
import FavoriteButton from "@/app/_components/favorite-button";
import { Button } from "@/app/_components/ui/button";
import { isRestaurantFavorited } from "@/app/_helpers/restaurant";

interface RestaurantImageProps {
  restaurant: Pick<Restaurant, "id" | "name" | "imageUrl">;
  userFavoriteRestaurants: UserFavoriteRestaurant[];
}

const RestaurantImage = ({
  restaurant,
  userFavoriteRestaurants,
}: RestaurantImageProps) => {
  const router = useRouter();

  const isFavorite = isRestaurantFavorited(
    restaurant.id,
    userFavoriteRestaurants,
  );

  return (
    <div className="relative h-[250px] w-full">
      <Image
        src={restaurant.imageUrl}
        alt=""
        fill
        sizes="100vw"
        priority
        className="object-cover"
      />

      <Button
        className="absolute left-4 top-4 rounded-full bg-white text-foreground hover:text-white"
        size="icon"
        onClick={() => router.back()}
        aria-label="Voltar"
      >
        <ChevronLeftIcon />
      </Button>

      <FavoriteButton
        restaurantId={restaurant.id}
        restaurantName={restaurant.name}
        isFavorite={isFavorite}
        iconSize={20}
        className="absolute right-4 top-4"
      />
    </div>
  );
};

export default RestaurantImage;
