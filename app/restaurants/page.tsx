import { Suspense } from "react";
import Restaurants from "./_components/restaurants";
import { getUserFavoriteRestaurants } from "../_data/favorites";
import { getSessionUserId } from "../_lib/session";

const RestaurantsPage = async () => {
  const userFavoriteRestaurants = await getUserFavoriteRestaurants(
    await getSessionUserId(),
  );

  return (
    <Suspense>
      <Restaurants userFavoriteRestaurants={userFavoriteRestaurants} />
    </Suspense>
  );
};

export default RestaurantsPage;
