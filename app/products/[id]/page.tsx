import { notFound } from "next/navigation";
import { FEATURED_CATEGORY_NAMES } from "@/app/_lib/catalog";
import { db } from "@/app/_lib/prisma";
import ProductDetails from "./_components/product-details";
import ProductImage from "./_components/product-image";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

const ProductPage = async ({ params }: ProductPageProps) => {
  const { id } = await params;

  const product = await db.product.findUnique({
    where: { id },
    include: { restaurant: true },
  });

  if (!product) {
    return notFound();
  }

  // Sugestões: sucos do mesmo restaurante (sem repetir o próprio produto).
  const juices = await db.product.findMany({
    where: {
      id: { not: product.id },
      restaurantId: product.restaurantId,
      category: { name: FEATURED_CATEGORY_NAMES.juices },
    },
    include: { restaurant: true },
    take: 10,
  });

  return (
    <div>
      <ProductImage product={product} />

      <ProductDetails
        product={product}
        complementaryProducts={juices}
        complementaryTitle={FEATURED_CATEGORY_NAMES.juices}
      />
    </div>
  );
};

export default ProductPage;
