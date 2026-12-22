/** Ciudad activa (GET /cities/current). */
export interface CityInfo {
  id: string;
  name: string;
  slug: string;
  state: string;
  timezone: string;
  /** Barrios para los anuncios; vacío = no se ofrece el filtro. */
  neighborhoods: string[];
}
