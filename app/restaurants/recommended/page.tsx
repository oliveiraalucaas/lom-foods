import Header from "@/app/_components/header";
import RestaurantItem from "@/app/_components/restaurant-item";
import { getUserFavoriteRestaurants } from "@/app/_data/favorites";
import { db } from "@/app/_lib/prisma";
import { getSessionUserId } from "@/app/_lib/session";

const RecommendedRestaurants = async () => {
  const userFavoriteRestaurants = await getUserFavoriteRestaurants(
    await getSessionUserId(),
  );
  const restaurants = await db.restaurant.findMany({});

  return (
    <>
      <Header />
      <div className="px-5 py-6">
        <h2 className="mb-6 text-lg font-semibold">
          Restaurantes Recomendados
        </h2>
        <div className="flex w-full flex-col gap-6">
          {restaurants.map((restaurant) => (
            <RestaurantItem
              key={restaurant.id}
              restaurant={restaurant}
              className="min-w-full max-w-full"
              userFavoriteRestaurants={userFavoriteRestaurants}
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default RecommendedRestaurants;
