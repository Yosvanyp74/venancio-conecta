/** Imagen de portada y posición del recorte en porcentaje (0–100). */
export interface CityHeroConfig {
  heroImage?: string | null;
  heroDesktopX?: number;
  heroDesktopY?: number;
  heroMobileX?: number;
  heroMobileY?: number;
  /** Porcentaje del tamaño necesario para llenar el hero; 100 = cubrir. */
  heroDesktopZoom?: number;
  heroMobileZoom?: number;
}

/** Ciudad activa (GET /cities/current). */
export interface CityInfo extends CityHeroConfig {
  id: string;
  name: string;
  slug: string;
  state: string;
  timezone: string;
  /** Barrios para los anuncios; vacío = no se ofrece el filtro. */
  neighborhoods: string[];
}
