"use client";

import Cart from "./cart";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";

interface CartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Gaveta lateral com a sacola (usada na página do produto e do restaurante). */
const CartSheet = ({ open, onOpenChange }: CartSheetProps) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent className="w-[90vw]">
      <SheetHeader>
        <SheetTitle className="text-left">Sacola</SheetTitle>
      </SheetHeader>

      <Cart setIsOpen={onOpenChange} />
    </SheetContent>
  </Sheet>
);

export default CartSheet;
