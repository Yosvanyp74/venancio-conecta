import { z } from 'zod';

type T = (key: string) => string;

export const makeCreateListingSchema = (t: T) =>
  // Los mismos mínimos que el móvil: un anuncio se publica en un sitio y se edita en el otro.
  z.object({
    title: z.string().min(3, t('mobile.createListing.validation.title')).max(120),
    description: z.string().min(10, t('mobile.createListing.validation.description')),
    categoryId: z.string().min(1, t('web.validation.selectCategory')),
    type: z.enum(['PRODUCT', 'SERVICE', 'VEHICLE', 'PROPERTY'], { message: t('web.validation.selectType') }),
    price: z.number({ message: t('web.validation.pricePositive') }).min(0, t('web.validation.pricePositive')),
    originalPrice: z.number().optional(),
    isNegotiable: z.boolean().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    neighborhood: z.string().optional(),
    condition: z.string().optional(),
    quantity: z.number().min(1).optional(),
  });

export type CreateListingFormData = z.infer<ReturnType<typeof makeCreateListingSchema>>;
