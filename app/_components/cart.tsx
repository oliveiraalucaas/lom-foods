"use client";

import { useContext, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createOrder } from "../_actions/order";
import { actionErrorMessages } from "../_actions/result";
import { CartContext } from "../_context/cart";
import { formatCurrency } from "../_helpers/price";
import CartItem from "./cart-item";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Separator } from "./ui/separator";

interface CartProps {
  setIsOpen: (isOpen: boolean) => void;
}

const Cart = ({ setIsOpen }: CartProps) => {
  const router = useRouter();
  const { status } = useSession();

  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);

  const {
    products,
    subtotalPrice,
    totalPrice,
    totalDiscounts,
    deliveryFee,
    clearCart,
  } = useContext(CartContext);

  const restaurantId = products[0]?.restaurantId;
  const isAuthenticated = status === "authenticated";

  const handleFinishOrderClick = async () => {
    if (!isAuthenticated || !restaurantId) return;

    try {
      setIsSubmitLoading(true);

      // Só ids e quantidades: preços e totais são calculados no servidor.
      const result = await createOrder({
        restaurantId,
        items: products.map((product) => ({
          productId: product.id,
          quantity: product.quantity,
        })),
      });

      if (!result.success) {
        toast.error(actionErrorMessages[result.error]);
        return;
      }

      clearCart();
      setIsOpen(false);

      toast("Pedido finalizado com sucesso!", {
        description: "Você pode acompanhá-lo na tela dos seus pedidos.",
        action: {
          label: "Meus Pedidos",
          onClick: () => router.push("/my-orders"),
        },
      });
    } catch {
      toast.error("Não foi possível finalizar o pedido. Tente novamente.");
    } finally {
      setIsSubmitLoading(false);
      setIsConfirmDialogOpen(false);
    }
  };

  if (products.length === 0) {
    return (
      <div className="flex h-full flex-col py-5">
        <h2 className="text-left font-medium">Sua sacola está vazia.</h2>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-full flex-col py-5">
        <div className="flex-auto space-y-4 overflow-y-auto">
          {products.map((product) => (
            <CartItem key={product.id} cartProduct={product} />
          ))}
        </div>

        <div className="mt-6">
          <Card>
            <CardContent className="space-y-2 p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(subtotalPrice)}</span>
              </div>

              <Separator />

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Descontos</span>
                <span>- {formatCurrency(totalDiscounts)}</span>
              </div>

              <Separator className="h-[0.5px]" />

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Entrega</span>
                {deliveryFee === 0 ? (
                  <span className="uppercase text-primary">Grátis</span>
                ) : (
                  <span>{formatCurrency(deliveryFee)}</span>
                )}
              </div>

              <Separator />

              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Total</span>
                <span data-testid="cart-total">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {isAuthenticated ? (
          <Button
            className="mt-6 w-full"
            onClick={() => setIsConfirmDialogOpen(true)}
            disabled={isSubmitLoading}
          >
            Finalizar pedido
          </Button>
        ) : (
          <Button
            className="mt-6 w-full"
            onClick={() => signIn()}
            disabled={status === "loading"}
          >
            Entrar para finalizar
          </Button>
        )}
      </div>

      <AlertDialog
        open={isConfirmDialogOpen}
        onOpenChange={setIsConfirmDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deseja finalizar seu pedido?</AlertDialogTitle>
            <AlertDialogDescription>
              Ao finalizar seu pedido, você concorda com os termos e condições
              da nossa plataforma.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitLoading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                // Mantém o diálogo aberto enquanto o pedido é enviado.
                event.preventDefault();
                void handleFinishOrderClick();
              }}
              disabled={isSubmitLoading}
            >
              {isSubmitLoading && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Finalizar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default Cart;
