/**
 * Whether Clairday is on the Mac App Store. Turn this on only once the app is released there: the
 * store page doesn't open before that. It swaps "Coming soon" and the waitlist for the download
 * link on every page. To look at it early: NEXT_PUBLIC_LAUNCHED=1 npm run dev
 */
const ON_THE_APP_STORE: boolean = false;

export const LAUNCHED = ON_THE_APP_STORE || process.env.NEXT_PUBLIC_LAUNCHED === "1";

/** No country in the address, so each visitor gets their own store. mt=12 is the Mac App Store. */
export const APP_STORE_URL = "https://apps.apple.com/app/clairday/id6852968186?mt=12";
