import { useQuery } from '@tanstack/react-query';
import { listingsApi } from '@/lib/api/listings';
import { fieldsOfCategory, type ListingField } from '@/types';

const DAY = 24 * 60 * 60 * 1000;

/** Datos propios de una categoría (marca, habitaciones, talla…): qué se pide, por qué se filtra y qué sale en la ficha. */
export function useListingFields(categoryId?: string | null) {
  const { data, isError, refetch } = useQuery({ queryKey: ['listing-fields'], queryFn: listingsApi.getFields, staleTime: DAY });
  return { own: fieldsOfCategory(data, categoryId), isLoaded: !!data, isError, refetch };
}

/** Marcas y modelos, si la categoría es de vehículos. */
export function useVehicleCatalog(fields: ListingField[]) {
  const kind = fields.find((f) => f.catalog)?.catalog;
  return useQuery({ queryKey: ['vehicles', kind], queryFn: () => listingsApi.getVehicles(kind!), enabled: !!kind, staleTime: DAY });
}
