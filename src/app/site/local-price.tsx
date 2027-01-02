import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { pricesFor, type Prices } from "@/lib/prices";

async function ForVisitor({ children }: { children: (prices: Prices) => ReactNode }) {
  return children(pricesFor((await headers()).get("x-vercel-ip-country")));
}

/**
 * Words with a price in them, in the visitor's own currency where we set that price by hand. The
 * page is prerendered with U.S. prices, and only these words are swapped as it arrives. Keep
 * anything marked data-anim outside: Appear finds those elements once, when the page loads.
 */
export function LocalPrice({ children }: { children: (prices: Prices) => ReactNode }) {
  return (
    <Suspense fallback={children(pricesFor(null))}>
      <ForVisitor>{children}</ForVisitor>
    </Suspense>
  );
}
