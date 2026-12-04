// Starter venue suggestions for Antananarivo, Madagascar.
// Directory references: tsangatsangahotel.com/travel-notes/tips/cafes-and-restaurants/
// annuaire.mg/tana-water-front/ and ipsmadagascar.org/madagascar/dining-and-services/.
// Suggestions are convenience entries only; users can always enter another venue.

const antananarivoVenues = [
  "Waterfront Food Court",
  "Maz'Too Food Court",
  "Food Court Urbania",
  "GALAXY Food Park",
  "Restaurant Le Complexe",
  "La City Ivandry",
  "Quantum Isoraka",
  "Sakamanga Restaurant",
  "Le Romazava",
  "Nerone Ristorante Italiano",
  "Grand Café de la Gare",
  "Le Petit Verdot",
  "Café du Musée",
  "Restaurant Le Citizen",
];

export function getVenueSuggestions(country: string, city: string): string[] {
  return country.trim().toLowerCase() === "madagascar" &&
    city.trim().toLowerCase().includes("antananarivo")
    ? antananarivoVenues
    : [];
}
