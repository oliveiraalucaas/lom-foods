import { notFound } from "next/navigation";
import { getProductPage } from "@/app/_data/products";
import { FEATURED_CATEGORY_NAMES } from "@/app/_lib/catalog";
import ProductDetails from "./_components/product-details";
import ProductImage from "./_components/product-image";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

const ProductPage = async ({ params }: ProductPageProps) => {
  const { id } = await params;

  const page = await getProductPage(id);

  if (!page) {
    return notFound();
  }
  const { product, juices } = page;

  return (
    <div>
      <ProductImage
        product={{ name: product.name, imageUrl: product.imageUrl }}
      />

      <ProductDetails
        product={product}
        complementaryProducts={juices}
        complementaryTitle={FEATURED_CATEGORY_NAMES.juices}
      />
    </div>
  );
};

export default ProductPage;
