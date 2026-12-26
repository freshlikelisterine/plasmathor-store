// Where the store delivers, shared by the checkout form and the server that checks its orders.

// Countries the address form offers: Romania, its neighbours, the EU, and the other markets the store ships to most.
export const COUNTRIES = [
  "RO", "MD", "IT", "AT", "BE", "BG", "CH", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GB", "GR", "HR", "HU",
  "IE", "LT", "LU", "LV", "MT", "NL", "NO", "PL", "PT", "RS", "SE", "SI", "SK", "UA", "US", "CA",
];
// Romania's 41 counties and Bucharest, as couriers spell them.
export const COUNTIES = [
  "Alba", "Arad", "Argeș", "Bacău", "Bihor", "Bistrița-Năsăud", "Botoșani", "Brăila", "Brașov", "București", "Buzău",
  "Călărași", "Caraș-Severin", "Cluj", "Constanța", "Covasna", "Dâmbovița", "Dolj", "Galați", "Giurgiu", "Gorj",
  "Harghita", "Hunedoara", "Ialomița", "Iași", "Ilfov", "Maramureș", "Mehedinți", "Mureș", "Neamț", "Olt", "Prahova",
  "Sălaj", "Satu Mare", "Sibiu", "Suceava", "Teleorman", "Timiș", "Tulcea", "Vâlcea", "Vaslui", "Vrancea",
].sort((a, b) => a.localeCompare(b, "ro"));
// Couriers need the county (Romania) or the province (Italy). Cash on delivery only works inside Romania.
export const needsRegion = (country: string) => country === "RO" || country === "IT";
export const codCountry = (country: string) => country === "RO";
