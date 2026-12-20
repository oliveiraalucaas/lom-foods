import { OrderStatus } from "@/prisma/generated/browser";
import { ORDER_STATUS_LABELS } from "../_helpers/order-status";
import { cn } from "../_lib/utils";

const STATUS_CLASSES: Record<OrderStatus, string> = {
  CONFIRMED: "bg-green-500 text-white",
  PREPARING: "bg-amber-500 text-white",
  DELIVERING: "bg-blue-500 text-white",
  COMPLETED: "bg-[#EEEEEE] text-muted-foreground",
  CANCELED: "bg-red-100 text-red-700",
};

const OrderStatusBadge = ({ status }: { status: OrderStatus }) => (
  <div className={cn("w-fit rounded-full px-2 py-1", STATUS_CLASSES[status])}>
    <span className="block text-xs font-semibold">
      {ORDER_STATUS_LABELS[status]}
    </span>
  </div>
);

export default OrderStatusBadge;
