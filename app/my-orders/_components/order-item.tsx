"use client";

import { Avatar, AvatarImage } from "@/app/_components/ui/avatar";
import { Button } from "@/app/_components/ui/button";
import { Card, CardContent } from "@/app/_components/ui/card";
import { Separator } from "@/app/_components/ui/separator";
import { CartContext } from "@/app/_context/cart";
import { buildCartFromOrder, OrderWithProducts } from "@/app/_helpers/cart";
import { formatCurrency } from "@/app/_helpers/price";
import { cn } from "@/app/_lib/utils";
import { OrderStatus } from "@prisma/client";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useContext } from "react";

interface OrderItemProps {
  order: OrderWithProducts;
}

const ORDER_STATUS: Record<OrderStatus, { label: string; className: string }> =
  {
    CONFIRMED: { label: "Confirmado", className: "bg-green-500 text-white" },
    PREPARING: { label: "Preparando", className: "bg-amber-500 text-white" },
    DELIVERING: { label: "Em transporte", className: "bg-blue-500 text-white" },
    COMPLETED: {
      label: "Finalizado",
      className: "bg-[#EEEEEE] text-muted-foreground",
    },
    CANCELED: {
      label: "Cancelado",
      className: "bg-red-100 text-red-700",
    },
  };

const OrderItem = ({ order }: OrderItemProps) => {
  const { replaceCart } = useContext(CartContext);

  const router = useRouter();

  const handleRedoOrderClick = () => {
    // Substitui a sacola: nunca mistura itens de restaurantes diferentes.
    replaceCart(buildCartFromOrder(order));
    router.push(`/restaurants/${order.restaurantId}`);
  };
  return (
    <Card>
      <CardContent className="p-5">
        <div
          className={cn(
            "w-fit rounded-full px-2 py-1",
            ORDER_STATUS[order.status].className,
          )}
        >
          <span className="block text-xs font-semibold">
            {ORDER_STATUS[order.status].label}
          </span>
        </div>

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

        <div className="flex items-center justify-between">
          <p className="text-sm">{formatCurrency(Number(order.totalPrice))}</p>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-primary"
            onClick={handleRedoOrderClick}
          >
            Refazer pedido
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderItem;
