import Header from "@/app/_components/header";
import ProductItem from "@/app/_components/product-item";
import { getDiscountedProducts } from "@/app/_data/products";

// Os dados vêm do banco a cada requisição (não congelar no build).
export const dynamic = "force-dynamic";

const RecommendedProductsPage = async () => {
  const products = await getDiscountedProducts(20);

  // TODO: pegar produtos com mais pedidos
  return (
    <>
      <Header />
      <div className="px-5 py-6">
        <h2 className="mb-6 text-lg font-semibold">Pedidos Recomendados</h2>
        <div className="grid grid-cols-2 gap-6">
          {products.map((product) => (
            <ProductItem
              key={product.id}
              product={product}
              className="min-w-full"
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default RecommendedProductsPage;
