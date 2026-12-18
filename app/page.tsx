import CategoryList from "./_components/category-list";
import Header from "./_components/header";
import Search from "./_components/search";
import ProductList from "./_components/product-list";
import { Button } from "./_components/ui/button";
import { ChevronRightIcon } from "lucide-react";
import { db } from "./_lib/prisma";
import { FEATURED_CATEGORY_NAMES, findCategoryIdByName } from "./_lib/catalog";
import PromoBanner from "./_components/promo-banner";
import RestaurantList from "./_components/restaurant-list";
import Link from "next/link";

// Os dados vêm do banco a cada requisição (não congelar no build).
export const dynamic = "force-dynamic";

const getHomeData = async () => {
  const getProducts = db.product.findMany({
    where: {
      discountPercentage: {
        gt: 0,
      },
    },
    take: 10,
    include: {
      restaurant: {
        select: {
          name: true,
        },
      },
    },
  });

  const [products, burgersCategoryId, pizzasCategoryId] = await Promise.all([
    getProducts,
    findCategoryIdByName(FEATURED_CATEGORY_NAMES.burgers),
    findCategoryIdByName(FEATURED_CATEGORY_NAMES.pizzas),
  ]);

  return { products, burgersCategoryId, pizzasCategoryId };
};

/** Banner vira link só se a categoria existir (evita /categories/undefined). */
const CategoryBannerLink = ({
  categoryId,
  children,
}: {
  categoryId: string | null;
  children: React.ReactNode;
}) =>
  categoryId ? (
    <Link href={`/categories/${categoryId}/products`}>{children}</Link>
  ) : (
    <>{children}</>
  );

const Home = async () => {
  const { products, burgersCategoryId, pizzasCategoryId } = await getHomeData();

  return (
    <>
      <Header />
      <div className="px-5 pt-6">
        <Search />
      </div>

      <div className="px-5 pt-6">
        <CategoryList />
      </div>

      <div className="px-5 pt-6">
        <CategoryBannerLink categoryId={pizzasCategoryId}>
          <PromoBanner
            src="/promo-banner-01.png"
            alt="Até 30% de desconto em pizzas!"
            priority
          />
        </CategoryBannerLink>
      </div>

      <div className="space-y-4 pt-6">
        <div className="flex items-center justify-between px-5">
          <h2 className="font-semibold">Pedidos Recomendados</h2>

          <Button
            variant="ghost"
            className="h-fit p-0 text-primary hover:bg-transparent"
            asChild
          >
            <Link href="/products/recommended">
              Ver todos
              <ChevronRightIcon size={16} />
            </Link>
          </Button>
        </div>
        <ProductList products={products} />
      </div>

      <div className="px-5 pt-6">
        <CategoryBannerLink categoryId={burgersCategoryId}>
          <PromoBanner
            src="/promo-banner-02.png"
            alt="A partir de R$17,90 em lanches"
          />
        </CategoryBannerLink>
      </div>

      <div className="space-y-4 py-6">
        <div className="flex items-center justify-between px-5">
          <h2 className="font-semibold">Restaurantes Recomendados</h2>

          <Button
            variant="ghost"
            className="h-fit p-0 text-primary hover:bg-transparent"
            asChild
          >
            <Link href="/restaurants/recommended">
              Ver todos
              <ChevronRightIcon size={16} />
            </Link>
          </Button>
        </div>
        <RestaurantList />
      </div>
    </>
  );
};

export default Home;
