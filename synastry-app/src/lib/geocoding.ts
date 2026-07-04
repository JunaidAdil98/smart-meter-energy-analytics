// Open-Meteo's geocoding API is free, keyless, and returns the IANA timezone
// for each result — exactly what birth-chart math needs (city -> lat/lng/tz).
// https://open-meteo.com/en/docs/geocoding-api
export interface CitySuggestion {
  id: number;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export async function searchCities(query: string): Promise<CitySuggestion[]> {
  if (query.trim().length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("City search failed");
  const data = await res.json();
  return (data.results ?? []).map((r: CitySuggestion) => ({
    id: r.id,
    name: r.name,
    admin1: r.admin1,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
  }));
}

export function formatCityLabel(city: CitySuggestion): string {
  return [city.name, city.admin1, city.country].filter(Boolean).join(", ");
}
