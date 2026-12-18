"use client";

import { Avatar, AvatarImage } from "@/app/_components/ui/avatar";
import { Button } from "@/app/_components/ui/button";
import { Card, CardContent } from "@/app/_components/ui/card";
import { Separator } from "@/app/_components/ui/separator";
import { CartContext } from "@/app/_context/cart";
import { buildCartFromOrder, OrderWithProducts } from "@/app/_helpers/cart";
import { formatCurrency } from "@/app/_helpers/price";
import OrderStatusBadge from "@/app/_components/order-status-badge";
import { canCustomerCancel, canReviewOrder } from "@/app/_helpers/order-status";
import CancelOrderButton from "./cancel-order-button";
import ReviewDialog from "./review-dialog";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useContext } from "react";

interface OrderItemProps {
  order: OrderWithProducts & { review: { rating: number } | null };
}

const OrderItem = ({ order }: OrderItemProps) => {
  const { replaceCart } = useContext(CartContext);

  const router = useRouter();

  const handleRedoOrderClick = () => {
    // Substitui a sacola: nunca mistura itens de restaurantes diferentes.
    replaceCart(buildCartFromOrder(order));
    router.push(`/restaurants/${order.restaurantId}`);
  };
  return (
    <Card data-testid="my-order" data-order-id={order.id}>
      <CardContent className="p-5">
        <OrderStatusBadge status={order.status} />

        <div className="flex items-center justify-between pt-3">
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={order.restaurant.imageUrl} />
            </Avatar>

            <span className="text-sm font-semibold">
              {order.restaurant.name}
            </span>
          </div>

          <Button
            variant="link"
            size="icon"
            className="h-5 w-5 text-black"
            asChild
          >
            <Link
              href={`/restaurants/${order.restaurantId}`}
              aria-label={`Ver ${order.restaurant.name}`}
            >
              <ChevronRightIcon />
            </Link>
          </Button>
        </div>

        <div className="py-3">
          <Separator />
        </div>

        <div className="space-y-2">
          {order.products.map((product) => (
            <div key={product.id} className="flex items-center gap-2">
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-muted-foreground">
                <span className="block text-xs text-white">
                  {product.quantity}
                </span>
              </div>
              <span className="block text-xs text-muted-foreground">
                {product.product.name}
              </span>
            </div>
          ))}
        </div>

        <div className="py-3">
          <Separator />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm">{formatCurrency(Number(order.totalPrice))}</p>
          <div className="flex flex-wrap items-center gap-1">
            {canCustomerCancel(order.status) && (
              <CancelOrderButton orderId={order.id} />
            )}
            {canReviewOrder(order.status) &&
              (order.review ? (
                <span
                  className="text-xs text-muted-foreground"
                  aria-label={`Sua avaliação: ${order.review.rating} de 5`}
                >
                  Sua nota: {"★".repeat(order.review.rating)}
                </span>
              ) : (
                <ReviewDialog
                  orderId={order.id}
                  restaurantName={order.restaurant.name}
                />
              ))}
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-primary"
              onClick={handleRedoOrderClick}
            >
              Refazer pedido
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderItem;
