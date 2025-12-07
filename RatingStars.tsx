import { Star } from 'lucide-react';

interface RatingStarsProps {
  rating: number;
  maxRating?: number;
  size?: number;
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
}

export default function RatingStars({
  rating,
  maxRating = 5,
  size = 20,
  interactive = false,
  onRatingChange
}: RatingStarsProps) {
  const handleClick = (index: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(index + 1);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: maxRating }, (_, i) => {
        const filled = i < Math.floor(rating);
        const half = i < rating && i >= Math.floor(rating);

        return (
          <button
            key={i}
            onClick={() => handleClick(i)}
            disabled={!interactive}
            className={`relative ${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'}`}
          >
            <Star
              size={size}
              className={`${
                filled
                  ? 'fill-yellow-400 text-yellow-400'
                  : half
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'fill-gray-200 text-gray-300'
              }`}
              style={half ? { clipPath: 'inset(0 50% 0 0)' } : undefined}
            />
            {half && (
              <Star
                size={size}
                className="absolute top-0 left-0 fill-gray-200 text-gray-300"
                style={{ clipPath: 'inset(0 0 0 50%)' }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
