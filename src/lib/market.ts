import "server-only";
import { cookies, headers } from "next/headers";
import { getMarkets, resolveMarketCode } from "./catalog";
import type { Market } from "./types";

export const MARKET_COOKIE = "mr_market";

/**
 * The shopper's market: the one they picked (cookie), else the one their
 * country maps to (from the hosting provider's geo header), else the default.
 */
export async function getCurrentMarket(): Promise<{ market: Market; markets: Market[] }> {
  const [markets, jar, h] = await Promise.all([getMarkets(), cookies(), headers()]);
  let code = jar.get(MARKET_COOKIE)?.value;
  if (!code || !markets.some((m) => m.code === code)) {
    const country = h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? h.get("x-country-code") ?? undefined;
    code = await resolveMarketCode(country);
  }
  const market = markets.find((m) => m.code === code) ?? markets.find((m) => m.is_default) ?? markets[0];
  return { market, markets };
}
