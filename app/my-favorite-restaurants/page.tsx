import { redirect } from "next/navigation";
import { getUserFavoriteRestaurantsWithRestaurant } from "../_data/favorites";
import { getSessionUserId } from "../_lib/session";
import Header from "../_components/header";
import RestaurantItem from "../_components/restaurant-item";
import { getRestaurantRatings } from "../_data/reviews";

const MyFavoriteRestaurants = async () => {
  const userId = await getSessionUserId();

  if (!userId) {
    return redirect("/");
  }

  const userFavoriteRestaurants =
    await getUserFavoriteRestaurantsWithRestaurant(userId);
  const ratings = await getRestaurantRatings(
    userFavoriteRestaurants.map(({ restaurantId }) => restaurantId),
  );

  return (
    <>
      <Header />
      <div className="px-5 py-6">
        <h2 className="mb-6 text-lg font-semibold">Restaurantes Favoritos</h2>
        <div className="flex w-full flex-col gap-6">
          {userFavoriteRestaurants.length > 0 ? (
            userFavoriteRestaurants.map(({ restaurant }) => (
              <RestaurantItem
                key={restaurant.id}
                restaurant={restaurant}
                className="max-w-full min-w-full"
                userFavoriteRestaurants={userFavoriteRestaurants}
                rating={ratings[restaurant.id]}
              />
            ))
          ) : (
            <h3 className="font-medium">
              Você ainda não marcou nenhum restaurante como favorito.
            </h3>
          )}
        </div>
      </div>
    </>
  );
};

export default MyFavoriteRestaurants;
