import Image from "next/image";
import { useContext } from "react";
import { ChevronLeftIcon, ChevronRightIcon, TrashIcon } from "lucide-react";
import { CartContext, CartProduct } from "../_context/cart";
import { calculateCartItemTotal, formatCurrency } from "../_helpers/price";
import { MAX_ITEM_QUANTITY } from "../_lib/schemas";
import { Button } from "./ui/button";

interface CartItemProps {
  cartProduct: CartProduct;
}

const CartItem = ({ cartProduct }: CartItemProps) => {
  const {
    decreaseProductQuantity,
    increaseProductQuantity,
    removeProductFromCart,
  } = useContext(CartContext);

  const total = calculateCartItemTotal(cartProduct);
  const totalWithoutDiscount = Number(cartProduct.price) * cartProduct.quantity;

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="relative h-20 w-20 shrink-0">
          <Image
            src={cartProduct.imageUrl}
            alt={cartProduct.name}
            fill
            sizes="80px"
            className="rounded-lg object-cover"
          />
        </div>

        <div className="space-y-1">
          <h3 className="text-xs">{cartProduct.name}</h3>

          <div className="flex items-center gap-1">
            <h4 className="text-sm font-semibold">{formatCurrency(total)}</h4>
            {cartProduct.discountPercentage > 0 && (
              <span className="text-xs text-muted-foreground line-through">
                {formatCurrency(totalWithoutDiscount)}
              </span>
            )}
          </div>

          <div className="flex items-center text-center">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 border border-solid border-muted-foreground"
              onClick={() => decreaseProductQuantity(cartProduct.id)}
              disabled={cartProduct.quantity <= 1}
              aria-label={`Diminuir quantidade de ${cartProduct.name}`}
            >
              <ChevronLeftIcon size={16} />
            </Button>
            <p className="block w-8 text-xs" aria-live="polite">
              {cartProduct.quantity}
            </p>
            <Button
              size="icon"
              className="h-7 w-7"
              onClick={() => increaseProductQuantity(cartProduct.id)}
              disabled={cartProduct.quantity >= MAX_ITEM_QUANTITY}
              aria-label={`Aumentar quantidade de ${cartProduct.name}`}
            >
              <ChevronRightIcon size={16} />
            </Button>
          </div>
        </div>
      </div>

      <Button
        size="icon"
        variant="ghost"
        className="h-7 w-7 border border-solid border-muted-foreground"
        onClick={() => removeProductFromCart(cartProduct.id)}
        aria-label={`Remover ${cartProduct.name} da sacola`}
      >
        <TrashIcon size={16} />
      </Button>
    </div>
  );
};

export default CartItem;
