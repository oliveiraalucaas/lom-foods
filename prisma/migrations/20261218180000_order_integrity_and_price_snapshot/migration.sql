-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_userId_fkey";

-- DropForeignKey
ALTER TABLE "OrderProduct" DROP CONSTRAINT "OrderProduct_orderId_fkey";

-- DropForeignKey
ALTER TABLE "UserFavoriteRestaurant" DROP CONSTRAINT "UserFavoriteRestaurant_restaurantId_fkey";

-- DropForeignKey
ALTER TABLE "UserFavoriteRestaurant" DROP CONSTRAINT "UserFavoriteRestaurant_userId_fkey";

-- AlterTable
ALTER TABLE "Order" ALTER COLUMN "status" SET DEFAULT 'CONFIRMED';

-- AlterTable: snapshot do preço e do desconto no momento do pedido.
-- Colunas entram como NULL, são preenchidas a partir do produto atual
-- (melhor aproximação para pedidos antigos) e só então viram NOT NULL.
ALTER TABLE "OrderProduct" ADD COLUMN "discountPercentage" INTEGER,
ADD COLUMN "unitPrice" DECIMAL(10,2);

UPDATE "OrderProduct" op
SET "unitPrice" = p."price", "discountPercentage" = p."discountPercentage"
FROM "Product" p
WHERE p."id" = op."productId";

ALTER TABLE "OrderProduct" ALTER COLUMN "discountPercentage" SET NOT NULL,
ALTER COLUMN "unitPrice" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "OrderProduct_orderId_productId_key" ON "OrderProduct"("orderId", "productId");

-- AddForeignKey
ALTER TABLE "UserFavoriteRestaurant" ADD CONSTRAINT "UserFavoriteRestaurant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFavoriteRestaurant" ADD CONSTRAINT "UserFavoriteRestaurant_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderProduct" ADD CONSTRAINT "OrderProduct_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Regras de integridade garantidas pelo próprio banco.
ALTER TABLE "Restaurant"
  ADD CONSTRAINT "Restaurant_deliveryFee_check" CHECK ("deliveryFee" >= 0),
  ADD CONSTRAINT "Restaurant_deliveryTimeMinutes_check" CHECK ("deliveryTimeMinutes" > 0);

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_price_check" CHECK ("price" >= 0),
  ADD CONSTRAINT "Product_discountPercentage_check" CHECK ("discountPercentage" BETWEEN 0 AND 100);

ALTER TABLE "OrderProduct"
  ADD CONSTRAINT "OrderProduct_quantity_check" CHECK ("quantity" > 0),
  ADD CONSTRAINT "OrderProduct_unitPrice_check" CHECK ("unitPrice" >= 0),
  ADD CONSTRAINT "OrderProduct_discountPercentage_check" CHECK ("discountPercentage" BETWEEN 0 AND 100);

ALTER TABLE "Order"
  ADD CONSTRAINT "Order_deliveryFee_check" CHECK ("deliveryFee" >= 0),
  ADD CONSTRAINT "Order_deliveryTimeMinutes_check" CHECK ("deliveryTimeMinutes" > 0),
  ADD CONSTRAINT "Order_subtotalPrice_check" CHECK ("subtotalPrice" >= 0),
  ADD CONSTRAINT "Order_totalDiscounts_check" CHECK ("totalDiscounts" >= 0 AND "totalDiscounts" <= "subtotalPrice"),
  ADD CONSTRAINT "Order_totalPrice_check" CHECK ("totalPrice" = "subtotalPrice" - "totalDiscounts" + "deliveryFee");
