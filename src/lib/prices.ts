/**
 * What Clairday costs, in the countries where the price is set by hand. Everyone else sees U.S. prices.
 * These mirror App Store Connect and the Mac app (`PurchaseModel.regularPrices`, and the table in
 * clairday-mac/docs/app-store-listing.md): change one, change them all.
 */
type Listing = { place: string; sign: string; launch: number; regular: number };

const US: Listing = { place: "the U.S.", sign: "$", launch: 9.99, regular: 17.99 };

const BY_COUNTRY: Record<string, Listing> = {
  PH: { place: "the Philippines", sign: "₱", launch: 299, regular: 499 },
  IN: { place: "India", sign: "₹", launch: 399, regular: 699 },
  ID: { place: "Indonesia", sign: "Rp", launch: 79000, regular: 139000 },
  VN: { place: "Vietnam", sign: "₫", launch: 119000, regular: 199000 },
  TH: { place: "Thailand", sign: "฿", launch: 149, regular: 249 },
  MY: { place: "Malaysia", sign: "RM", launch: 19.9, regular: 34.9 },
  TR: { place: "Türkiye", sign: "₺", launch: 229.99, regular: 399.99 },
  ZA: { place: "South Africa", sign: "R", launch: 89.99, regular: 149.99 },
  BR: { place: "Brazil", sign: "R$", launch: 29.9, regular: 49.9 },
  MX: { place: "Mexico", sign: "MX$", launch: 119, regular: 199 },
};

export type Prices = {
  /** The country these are for, as it reads in a sentence. Null for the U.S. prices everyone else sees. */
  place: string | null;
  launch: string;
  regular: string;
  /** How much the launch offer takes off. */
  off: string;
};

const money = (sign: string, amount: number) => {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return sign + amount.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

/** Takes a two-letter country code, as Vercel sends it. */
export function pricesFor(country: string | null | undefined): Prices {
  const local = country && Object.hasOwn(BY_COUNTRY, country) ? BY_COUNTRY[country] : null;
  const { sign, launch, regular } = local ?? US;
  return {
    place: local?.place ?? null,
    launch: money(sign, launch),
    regular: money(sign, regular),
    off: money(sign, Math.round((regular - launch) * 100) / 100),
  };
}
