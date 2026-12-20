import { StarIcon } from "lucide-react";
import type { getRecentReviews } from "@/app/_data/reviews";

type Review = Awaited<ReturnType<typeof getRecentReviews>>[number];

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

const RestaurantReviews = ({ reviews }: { reviews: Review[] }) => (
  <section className="mt-6 space-y-3 px-5" aria-labelledby="reviews-title">
    <h2 id="reviews-title" className="font-semibold">
      Avaliações
    </h2>

    {reviews.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        Este restaurante ainda não recebeu avaliações.
      </p>
    ) : (
      <ul className="space-y-3">
        {reviews.map((review) => (
          <li
            key={review.id}
            className="rounded-lg border p-3"
            data-testid="restaurant-review"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">
                {review.reviewerName}
              </span>
              <span
                className="flex items-center gap-1 text-xs"
                aria-label={`Nota ${review.rating} de 5`}
              >
                <StarIcon
                  size={12}
                  className="fill-yellow-400 text-yellow-400"
                  aria-hidden
                />
                {review.rating}
              </span>
            </div>
            {review.comment && (
              <p className="mt-1 text-sm wrap-break-word whitespace-pre-line text-muted-foreground">
                {review.comment}
              </p>
            )}
            <time
              className="mt-1 block text-xs text-muted-foreground"
              dateTime={review.createdAt.toISOString()}
            >
              {dateFormatter.format(review.createdAt)}
            </time>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default RestaurantReviews;
