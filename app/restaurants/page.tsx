import type { Metadata } from "next";
import Header from "../_components/header";
import RestaurantItem from "../_components/restaurant-item";
import { getUserFavoriteRestaurants } from "../_data/favorites";
import { searchRestaurants } from "../_data/restaurants";
import { getRestaurantRatings } from "../_data/reviews";
import { getSessionUserId } from "../_lib/session";

export const metadata: Metadata = { title: "Buscar restaurantes" };

interface RestaurantsPageProps {
  searchParams: Promise<{ search?: string | string[] }>;
}

const RestaurantsPage = async ({ searchParams }: RestaurantsPageProps) => {
  const { search } = await searchParams;
  const term = Array.isArray(search) ? search[0] : search;

  const [result, userFavoriteRestaurants] = await Promise.all([
    searchRestaurants(term),
    getSessionUserId().then(getUserFavoriteRestaurants),
  ]);
  const ratings = await getRestaurantRatings(
    result.status === "ok" ? result.restaurants.map(({ id }) => id) : [],
  );

  return (
    <>
      <Header />
      <div className="px-5 py-6">
        {result.status === "invalid" && (
          <h2 className="text-lg font-semibold">
            Digite o nome de um restaurante para buscar.
          </h2>
        )}

        {result.status === "rate_limited" && (
          <h2 className="text-lg font-semibold">
            Muitas buscas em pouco tempo. Aguarde um minuto e tente de novo.
          </h2>
        )}

        {result.status === "ok" && (
          <>
            <h2 className="mb-6 text-lg font-semibold">
              Resultados para &quot;{result.term}&quot;
            </h2>
            {result.restaurants.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum restaurante encontrado.
              </p>
            ) : (
              <div className="flex w-full flex-col gap-6">
                {result.restaurants.map((restaurant) => (
                  <RestaurantItem
                    key={restaurant.id}
                    restaurant={restaurant}
                    className="min-w-full max-w-full"
                    userFavoriteRestaurants={userFavoriteRestaurants}
                    rating={ratings[restaurant.id]}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default RestaurantsPage;
