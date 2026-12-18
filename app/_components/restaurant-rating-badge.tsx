import { StarIcon } from "lucide-react";
import type { RestaurantRating } from "../_data/reviews";
import { cn } from "../_lib/utils";

interface RestaurantRatingBadgeProps {
  rating: RestaurantRating | undefined;
  className?: string;
}

const formatAverage = (average: number) =>
  average.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

/** "★ 4,3 (12)" quando há avaliações; "Novo" quando ainda não há. */
const RestaurantRatingBadge = ({
  rating,
  className,
}: RestaurantRatingBadgeProps) => {
  const hasRating = rating !== undefined && rating.count > 0;

  return (
    <div
      className={cn(
        "flex items-center gap-[3px] rounded-full bg-white px-2 py-[2px]",
        className,
      )}
      data-testid="restaurant-rating"
      aria-label={
        hasRating
          ? `Nota ${formatAverage(rating.average)} de 5, ${rating.count} ${
              rating.count === 1 ? "avaliação" : "avaliações"
            }`
          : "Restaurante sem avaliações"
      }
    >
      <StarIcon
        size={12}
        className="fill-yellow-400 text-yellow-400"
        aria-hidden
      />
      <span className="text-xs font-semibold text-foreground">
        {hasRating
          ? `${formatAverage(rating.average)} (${rating.count})`
          : "Novo"}
      </span>
    </div>
  );
};

export default RestaurantRatingBadge;
