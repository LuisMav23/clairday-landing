import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { SITE_URL } from "@/lib/contact";
import { APP_STORE_URL, LAUNCHED } from "@/lib/launch";
import { Foot } from "../site/foot";
import { SmoothScroll } from "../site/smooth-scroll";
import "../site/site.css";

const SHARE = {
  url: "/site/share-wallpapers.jpg",
  width: 2400,
  height: 1260,
  alt: "Five skies side by side, from dawn to evening, each with the sun on its horizon. Five skies for your Mac.",
};
const DESCRIPTION =
  "Five free 4K wallpapers for your Mac: dawn, morning, afternoon, sunset and evening. They’re the skies Clairday turns through during the day.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Wallpapers · Clairday",
  description: DESCRIPTION,
  alternates: { canonical: "/wallpapers" },
  openGraph: { title: "Five skies for your Mac.", description: DESCRIPTION, url: "/wallpapers", siteName: "Clairday", images: [SHARE] },
  twitter: { card: "summary_large_image", images: [SHARE] },
  icons: { icon: "/site/icon-sky.png", apple: "/apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#cdbde6" };

/** The brand kit's wallpapers (clairday-mac/marketing/brand/out/wallpapers), 3840 × 2160, and the hour each
 *  sky begins in the app (SkyPalette.swift). A redrawn picture needs a new file name: browsers keep the old one. */
const SKIES = [
  { file: "clairday-dawn", name: "Dawn", from: "From 5 AM", alt: "A lavender sky turning peach, with half an orange sun on the horizon." },
  { file: "clairday-morning", name: "Morning", from: "From 8 AM", alt: "A pale blue sky turning cream, with half an orange sun on the horizon." },
  { file: "clairday-afternoon", name: "Afternoon", from: "From noon", alt: "A clear blue sky, with half an orange sun on the horizon." },
  { file: "clairday-sunset", name: "Sunset", from: "From 5 PM", alt: "An orange sky turning gold, with half a deep red-orange sun on the horizon." },
  { file: "clairday-evening", name: "Evening", from: "From 7 PM", alt: "A violet sky turning rose, with half a pale gold sun over dark ground.", night: true },
];

export default function Wallpapers() {
  return (
    <div className="site walls">
      <SmoothScroll />
      <header className="nav">
        <Link href="/" className="brand">
          <Image src="/site/logo-black.svg" alt="Clairday" width={120} height={28} loading="eager" />
        </Link>
      </header>

      <main>
        {SKIES.map(({ file, name, from, alt, night }, i) => (
          <section key={file} className={night ? "wp night" : "wp"}>
            {i === 0 && (
              <div className="wp-intro">
                <h1 className="in in-1">Five skies for your Mac.</h1>
                <p className="rp-lede in in-2">
                  They’re the skies Clairday turns through during the day. Free to download, in 4K.
                </p>
                <p className="rp-date in in-2">
                  <span className="wp-on-mac">Once it’s downloaded, Control-click it in the Finder and choose Set Desktop Picture.</span>
                  <span className="wp-on-touch">On a phone or tablet? Open clairday.app/wallpapers on your Mac.</span>
                </p>
              </div>
            )}
            <figure className="wp-sky">
              {/* As it is, not resized: the picture you right-click or drag away is the wallpaper itself. */}
              <Image src={`/site/wallpapers/${file}.png`} alt={alt} width={3840} height={2160} unoptimized loading={i === 0 ? "eager" : "lazy"} />
              <figcaption>
                <h2>{name}.</h2>
                <p>{from}</p>
                <a href={`/site/wallpapers/${file}.png`} download className="btn">
                  Download<span className="sr-only"> {name}</span>
                </a>
              </figcaption>
            </figure>
          </section>
        ))}

        <section className="end wp-end sky night sky-late">
          <span className="crescent" aria-hidden="true" />
          <h2>In Clairday, they move.</h2>
          <p>The sky follows the clock, and the sun climbs as you finish your tasks.</p>
          <div className="cta">
            {LAUNCHED ? <a href={APP_STORE_URL} className="btn">Get it on the Mac App Store</a> : <Link href="/#waitlist" className="btn">Join the waitlist</Link>}
            <Link href="/app" className="nav-link">Try the interactive demo</Link>
          </div>
          <p className="availability">{LAUNCHED ? "Free for 7 days · macOS 14 Sonoma or later" : "Coming soon to the Mac App Store"}</p>
        </section>
      </main>

      <Foot sky="sky-last" />
    </div>
  );
}
