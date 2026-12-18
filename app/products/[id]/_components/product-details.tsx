"use client";

import { useContext, useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import CartSheet from "@/app/_components/cart-sheet";
import DeliveryInfo from "@/app/_components/delivery-info";
import DiscountBadge from "@/app/_components/discount-badge";
import ProductList from "@/app/_components/product-list";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/app/_components/ui/alert-dialog";
import { Button } from "@/app/_components/ui/button";
import { CartContext } from "@/app/_context/cart";
import {
  clampQuantity,
  hasProductsFromOtherRestaurant,
} from "@/app/_helpers/cart";
import {
  calculateProductTotalPrice,
  formatCurrency,
} from "@/app/_helpers/price";
import { MAX_ITEM_QUANTITY } from "@/app/_lib/schemas";
import type { ProductWithRestaurant } from "@/app/_types/product";

interface ProductDetailsProps {
  product: ProductWithRestaurant;
  complementaryProducts: ProductWithRestaurant[];
  complementaryTitle: string;
}

const ProductDetails = ({
  product,
  complementaryProducts,
  complementaryTitle,
}: ProductDetailsProps) => {
  const [quantity, setQuantity] = useState(1);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isConfirmationDialogOpen, setIsConfirmationDialogOpen] =
    useState(false);

  const { addProductToCart, products } = useContext(CartContext);

  const addToCart = () => {
    addProductToCart({ ...product, quantity });
    setIsCartOpen(true);
  };

  const handleAddToCartClick = () => {
    // Só um restaurante por vez: confirma antes de trocar a sacola.
    if (hasProductsFromOtherRestaurant(products, product.restaurantId)) {
      return setIsConfirmationDialogOpen(true);
    }

    addToCart();
  };

  return (
    <>
      <div className="relative z-50 mt-[-1.5rem] rounded-tl-3xl rounded-tr-3xl bg-white py-5">
        <div className="flex items-center gap-[0.375rem] px-5">
          <div className="relative h-6 w-6">
            <Image
              src={product.restaurant.imageUrl}
              alt=""
              fill
              sizes="24px"
              className="rounded-full object-cover"
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {product.restaurant.name}
          </span>
        </div>

        <h1 className="mb-2 mt-1 px-5 text-xl font-semibold">{product.name}</h1>

        <div className="flex justify-between px-5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold">
                {formatCurrency(calculateProductTotalPrice(product))}
              </h2>
              {product.discountPercentage > 0 && (
                <DiscountBadge product={product} />
              )}
            </div>

            {product.discountPercentage > 0 && (
              <p className="text-sm text-muted-foreground">
                De: {formatCurrency(Number(product.price))}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 text-center">
            <Button
              size="icon"
              variant="ghost"
              className="border border-solid border-muted-foreground"
              onClick={() => setQuantity((q) => clampQuantity(q - 1))}
              disabled={quantity <= 1}
              aria-label="Diminuir quantidade"
            >
              <ChevronLeftIcon />
            </Button>
            <span className="w-4" aria-live="polite">
              {quantity}
            </span>
            <Button
              size="icon"
              onClick={() => setQuantity((q) => clampQuantity(q + 1))}
              disabled={quantity >= MAX_ITEM_QUANTITY}
              aria-label="Aumentar quantidade"
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </div>

        <div className="px-5">
          <DeliveryInfo restaurant={product.restaurant} />
        </div>

        <div className="mt-6 space-y-3 px-5">
          <h3 className="font-semibold">Sobre</h3>
          <p className="text-sm text-muted-foreground">{product.description}</p>
        </div>

        {complementaryProducts.length > 0 && (
          <div className="mt-6 space-y-3">
            <h3 className="px-5 font-semibold">{complementaryTitle}</h3>
            <ProductList products={complementaryProducts} />
          </div>
        )}

        <div className="mt-6 px-5">
          <Button
            className="w-full font-semibold"
            onClick={handleAddToCartClick}
          >
            Adicionar à sacola
          </Button>
        </div>
      </div>

      <CartSheet open={isCartOpen} onOpenChange={setIsCartOpen} />

      <AlertDialog
        open={isConfirmationDialogOpen}
        onOpenChange={setIsConfirmationDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Você só pode adicionar itens de um restaurante por vez
            </AlertDialogTitle>
            <AlertDialogDescription>
              Deseja mesmo adicionar esse produto? Isso limpará sua sacola
              atual.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={addToCart}>
              Esvaziar sacola e adicionar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ProductDetails;
