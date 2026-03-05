import { z } from 'zod';

export const createListingSchema = z.object({
  title: z.string().min(5, 'Mínimo 5 caracteres').max(100, 'Máximo 100 caracteres'),
  description: z.string().min(20, 'Mínimo 20 caracteres'),
  categoryId: z.string().min(1, 'Selecciona una categoría'),
  type: z.enum(['PRODUCT', 'SERVICE', 'VEHICLE', 'PROPERTY']),
  price: z.number().min(0, 'El precio debe ser positivo'),
  originalPrice: z.number().optional(),
  isNegotiable: z.boolean().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  condition: z.string().optional(),
  quantity: z.number().min(1).optional(),
});

export type CreateListingFormData = z.infer<typeof createListingSchema>;
