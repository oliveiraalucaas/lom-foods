"use client";

import { Button } from "@/app/_components/ui/button";
import { Product } from "@/prisma/generated/browser";
import { ChevronLeftIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface ProductImageProps {
  product: Pick<Product, "name" | "imageUrl">;
}

const ProductImage = ({ product }: ProductImageProps) => {
  const router = useRouter();

  const handleBackClick = () => router.back();

  return (
    <div className="relative h-[360px] w-full">
      <Image
        src={product.imageUrl}
        alt={product.name}
        fill
        sizes="100vw"
        priority
        className="object-cover"
      />

      <Button
        className="absolute top-4 left-4 rounded-full bg-white text-foreground hover:text-white"
        size="icon"
        onClick={handleBackClick}
        aria-label="Voltar"
      >
        <ChevronLeftIcon />
      </Button>
    </div>
  );
};

export default ProductImage;
