import Header from "@/app/_components/header";
import RestaurantItem from "@/app/_components/restaurant-item";
import { getUserFavoriteRestaurants } from "@/app/_data/favorites";
import { getRestaurants } from "@/app/_data/restaurants";
import { getSessionUserId } from "@/app/_lib/session";
import { getRestaurantRatings } from "@/app/_data/reviews";

const RecommendedRestaurants = async () => {
  const userFavoriteRestaurants = await getUserFavoriteRestaurants(
    await getSessionUserId(),
  );
  const restaurants = await getRestaurants();
  const ratings = await getRestaurantRatings(restaurants.map(({ id }) => id));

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
              className="max-w-full min-w-full"
              userFavoriteRestaurants={userFavoriteRestaurants}
              rating={ratings[restaurant.id]}
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default RecommendedRestaurants;
