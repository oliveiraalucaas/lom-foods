"use client";

import Image from "next/image";
import Link from "next/link";
import { Restaurant, UserFavoriteRestaurant } from "@/prisma/generated/browser";
import { BikeIcon, TimerIcon } from "lucide-react";
import { formatCurrency } from "../_helpers/price";
import { isRestaurantFavorited } from "../_helpers/restaurant";
import { cn } from "../_lib/utils";
import FavoriteButton from "./favorite-button";
import RestaurantRatingBadge from "./restaurant-rating-badge";
import type { RestaurantRating } from "../_data/reviews";

interface RestaurantItemProps {
  restaurant: Restaurant;
  className?: string;
  userFavoriteRestaurants: UserFavoriteRestaurant[];
  rating?: RestaurantRating;
}

const RestaurantItem = ({
  restaurant,
  className,
  userFavoriteRestaurants,
  rating,
}: RestaurantItemProps) => {
  const isFavorite = isRestaurantFavorited(
    restaurant.id,
    userFavoriteRestaurants,
  );
  const href = `/restaurants/${restaurant.id}`;

  return (
    <div className={cn("max-w-[266px] min-w-[266px]", className)}>
      <div className="w-full space-y-3">
        <div className="relative h-[136px] w-full">
          <Link
            href={href}
            className="relative block h-full w-full"
            aria-label={restaurant.name}
          >
            <Image
              src={restaurant.imageUrl}
              fill
              sizes="(max-width: 768px) 100vw, 266px"
              className="rounded-lg object-cover"
              alt=""
            />
          </Link>

          <RestaurantRatingBadge
            rating={rating}
            className="pointer-events-none absolute top-2 left-2"
          />

          <FavoriteButton
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
            isFavorite={isFavorite}
            hideWhenLoggedOut
            className="absolute top-2 right-2 h-7 w-7"
          />
        </div>

        <div>
          <h3 className="text-sm font-semibold">
            <Link href={href}>{restaurant.name}</Link>
          </h3>

          <div className="flex gap-3">
            <div className="flex items-center gap-1">
              <BikeIcon className="text-primary" size={14} aria-hidden />
              <span className="text-xs text-muted-foreground">
                {Number(restaurant.deliveryFee) === 0
                  ? "Entrega grátis"
                  : formatCurrency(Number(restaurant.deliveryFee))}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <TimerIcon className="text-primary" size={14} aria-hidden />
              <span className="text-xs text-muted-foreground">
                {restaurant.deliveryTimeMinutes} min
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantItem;
