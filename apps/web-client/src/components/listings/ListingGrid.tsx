import type { Listing } from '@/types';
import { ListingCard } from './ListingCard';

interface ListingGridProps {
  listings: Listing[];
  onFavorite?: (id: string) => void;
}

export function ListingGrid({ listings, onFavorite }: ListingGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} onFavorite={onFavorite} />
      ))}
    </div>
  );
}
