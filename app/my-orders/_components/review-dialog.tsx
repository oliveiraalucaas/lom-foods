"use client";

import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, StarIcon } from "lucide-react";
import { toast } from "sonner";
import { createReview } from "@/app/_actions/review";
import { actionErrorMessages } from "@/app/_actions/result";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/app/_components/ui/alert-dialog";
import { Button } from "@/app/_components/ui/button";
import { MAX_REVIEW_COMMENT_LENGTH } from "@/app/_lib/schemas";
import { cn } from "@/app/_lib/utils";

interface ReviewDialogProps {
  orderId: string;
  restaurantName: string;
}

const RATINGS = [1, 2, 3, 4, 5] as const;

const ReviewDialog = ({ orderId, restaurantName }: ReviewDialogProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, startTransition] = useTransition();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rating === 0) return;
    setIsSubmitting(true);
    try {
      const result = await createReview({ orderId, rating, comment });
      if (!result.success) {
        toast.error(actionErrorMessages[result.error]);
        if (result.error === "ALREADY_REVIEWED") setOpen(false);
        startTransition(() => router.refresh());
        return;
      }
      toast.success("Obrigado pela avaliação!");
      setOpen(false);
      startTransition(() => router.refresh());
    } catch {
      toast.error("Não foi possível enviar a avaliação.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-xs text-primary">
          Avaliar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="w-[90%]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertDialogHeader>
            <AlertDialogTitle>Avaliar {restaurantName}</AlertDialogTitle>
            <AlertDialogDescription>
              Sua avaliação aparece na página do restaurante só com seu primeiro
              nome.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Nota</legend>
            <div className="flex gap-1" role="radiogroup" aria-label="Nota">
              {RATINGS.map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} de 5`}
                  onClick={() => setRating(value)}
                  className="rounded p-1"
                >
                  <StarIcon
                    size={28}
                    className={cn(
                      value <= rating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground",
                    )}
                  />
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor={`review-comment-${orderId}`}
              className="mb-2 block text-sm font-semibold"
            >
              Comentário (opcional)
            </label>
            <textarea
              id={`review-comment-${orderId}`}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={MAX_REVIEW_COMMENT_LENGTH}
              rows={3}
              className="w-full rounded-md border border-input bg-background p-2 text-sm"
            />
            <p className="text-right text-xs text-muted-foreground">
              {comment.length}/{MAX_REVIEW_COMMENT_LENGTH}
            </p>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel type="button">Voltar</AlertDialogCancel>
            <Button type="submit" disabled={rating === 0 || isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Enviar avaliação
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ReviewDialog;
