import { db } from "../_lib/prisma";
import RestaurantItem from "./restaurant-item";
import { getUserFavoriteRestaurants } from "../_data/favorites";
import { getSessionUserId } from "../_lib/session";

const RestaurantList = async () => {
  // TODO: pegar restaurantes com maior número de pedidos
  const restaurants = await db.restaurant.findMany({ take: 10 });
  const userFavoriteRestaurants = await getUserFavoriteRestaurants(
    await getSessionUserId(),
  );

  return (
    <div className="flex gap-4 overflow-x-scroll px-5 [&::-webkit-scrollbar]:hidden">
      {restaurants.map((restaurant) => (
        <RestaurantItem
          key={restaurant.id}
          restaurant={restaurant}
          userFavoriteRestaurants={userFavoriteRestaurants}
        />
      ))}
    </div>
  );
};

export default RestaurantList;
