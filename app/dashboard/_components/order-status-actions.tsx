"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { OrderStatus } from "@/prisma/generated/browser";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateOrderStatus } from "@/app/_actions/order-status";
import { actionErrorMessages } from "@/app/_actions/result";
import { Button } from "@/app/_components/ui/button";
import {
  ORDER_STATUS_ACTION_LABELS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TRANSITIONS,
} from "@/app/_helpers/order-status";

interface OrderStatusActionsProps {
  orderId: string;
  status: OrderStatus;
}

const OrderStatusActions = ({ orderId, status }: OrderStatusActionsProps) => {
  const router = useRouter();
  const [pending, setPending] = useState<OrderStatus | null>(null);
  const [, startTransition] = useTransition();

  const nextStatuses = ORDER_STATUS_TRANSITIONS[status];
  if (nextStatuses.length === 0) return null;

  const handleClick = async (next: OrderStatus) => {
    setPending(next);
    try {
      const result = await updateOrderStatus({ orderId, status: next });
      if (!result.success) {
        toast.error(actionErrorMessages[result.error]);
        startTransition(() => router.refresh());
        return;
      }
      toast.success(`Pedido: ${ORDER_STATUS_LABELS[next]}`);
      startTransition(() => router.refresh());
    } catch {
      toast.error("Não foi possível atualizar o pedido.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {nextStatuses.map((next) => (
        <Button
          key={next}
          size="sm"
          variant={next === "CANCELED" ? "outline" : "default"}
          onClick={() => handleClick(next)}
          disabled={pending !== null}
        >
          {pending === next && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {ORDER_STATUS_ACTION_LABELS[next]}
        </Button>
      ))}
    </div>
  );
};

export default OrderStatusActions;
