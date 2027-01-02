import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { WAITLIST_RESULTS, type WaitlistResult } from "@/lib/waitlist";
import { APPEAR_SCRIPT, Appear } from "./site/appear";
import { Board } from "./site/board";
import { FocusNotch } from "./site/focus-notch";
import { HeroDemo } from "./site/hero-demo";
import { HeroKeys } from "./site/hero-keys";
import { KeyList } from "./site/key-list";
import { LocalPrice } from "./site/local-price";
import { Morning } from "./site/morning";
import { NowPill } from "./site/now-pill";
import { Overview } from "./site/overview";
import { Today } from "./site/today";
import { BrainDump, ScreenBox } from "./site/screen-box";
import { SmoothScroll } from "./site/smooth-scroll";
import { Waitlist } from "./site/waitlist";
import "./site/site.css";
import { SITE_URL } from "@/lib/contact";
import { APP_STORE_URL, LAUNCHED } from "@/lib/launch";

const SHARE = {
  url: LAUNCHED ? "/site/share-horizon-live.jpg" : "/site/share-horizon.jpg",
  width: 2400,
  height: 1260,
  alt: "Clairday, the to-do list for your Mac that’s one keystroke away, over a dawn sky.",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Clairday: the to-do list that’s one keystroke away",
  description:
    "A to-do list for the Mac that opens from any app with one shortcut. Type a task the way you’d say it, get back to work, and focus on one thing with a timer in the notch.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Clairday",
    description: "The to-do list that’s one keystroke away.",
    url: "/",
    siteName: "Clairday",
    images: [SHARE],
  },
  twitter: { card: "summary_large_image", images: [SHARE] },
  icons: { icon: "/site/icon-sky.png", apple: "/apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#cdbde6" };

/** The no-JavaScript path: /api/waitlist redirects to /?waitlist=<result>#waitlist. Only this reads the URL,
 *  so the rest of the page stays in the prerendered shell. */
async function WaitlistFromUrl({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const value = (await searchParams).waitlist;
  const initial = WAITLIST_RESULTS.find((r) => r === value) ?? null;
  return <Waitlist initial={initial as WaitlistResult | null} />;
}

/** The dawn artwork and the scrolling daytime sun share the same disc. */
const Sun = () => <div className="sun" aria-hidden="true"><i /></div>;

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="site">
      <script dangerouslySetInnerHTML={{ __html: APPEAR_SCRIPT }} />
      <Appear />
      <SmoothScroll />
      <header className="nav sky sky-first">
        <Link href="/" className="brand">
          <Image src="/site/logo-black.svg" alt="Clairday" width={120} height={28} loading="eager" />
        </Link>
        <nav aria-label="Main">
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <Link href="/app" className="playground">Try the demo <span aria-hidden="true">↗</span></Link>
        </nav>
      </header>

      <main>
        <section className="hero sky sky-dawn">
          <div className="hero-copy">
            <h1 className="in in-1">The to-do list that’s one keystroke away.</h1>
            <p className="lede in in-2">Press <HeroKeys /> in any Mac app.</p>
            <div className="cta in in-2">
              {LAUNCHED ? <a href={APP_STORE_URL} className="btn">Get it on the Mac App Store</a> : <a href="#waitlist" className="btn">Join the waitlist</a>}
              <a href="#trailer" className="watch">
                <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10.5" stroke="currentColor" strokeWidth="1.6" fill="none" />
                  <path d="M10 7.8v8.4l6.4-4.2z" fill="currentColor" />
                </svg>
                Watch trailer
              </a>
            </div>
            <p className="availability in in-2">{LAUNCHED ? "Free for 7 days · macOS 14 Sonoma or later" : "Coming soon to the Mac App Store"}</p>
          </div>
          <div className="in in-3 preview">
            <Sun />
            <div className="hero-screen">
              <div className="wake-bar" aria-hidden="true">Wed 8:58 AM</div>
              <HeroDemo />
            </div>
          </div>
        </section>

        <section id="trailer" className="film sky sky-early" data-anim="film">
          <video
            controls
            playsInline
            preload="none"
            poster="/site/trailer-horizon-poster.jpg"
            width={1920}
            height={1080}
            aria-label="Clairday trailer, one minute"
          >
            <source src={LAUNCHED ? "/site/trailer-horizon-live.mp4" : "/site/trailer-horizon.mp4"} type="video/mp4" />
          </video>
          <p className="caption">The whole idea in a minute.</p>
        </section>

        <section id="features" className="feature feature-flip sky sky-wake">
          <div className="copy" data-anim="sunrise">
            <h2>Open your Mac. Your day is ready.</h2>
            <p>See today’s tasks and your next meeting the first time you sit down to work.</p>
          </div>
          <Morning />
        </section>

        <section className="feature sky sky-today">
          <div className="copy" data-anim="sunrise">
            <h2>Know what’s next.</h2>
            <p>Start with the task at the top. Tick it off and the next one moves up.</p>
          </div>
          <Today />
        </section>

        <section id="apple-intelligence" className="feature feature-flip sky sky-capture">
          <div className="copy" data-anim="sunrise">
            <h2>Box it. It becomes a task.</h2>
            <p>Press ⌃⇧C and drag over an email or a page. Apple Intelligence writes the task, right on your Mac.</p>
            <p className="note">Writing the task needs a Mac with Apple Intelligence. Other Macs still read the text in the box.</p>
          </div>
          <ScreenBox />
        </section>

        <section className="feature sky sky-dump">
          <div className="copy" data-anim="sunrise">
            <h2>Paste a paragraph. Get the tasks.</h2>
            <p>Drop in an email or meeting notes. Untick what you don’t need and add the rest at once.</p>
            <p className="note">Needs a Mac with Apple Intelligence.</p>
          </div>
          <BrainDump />
        </section>

        <section className="feature feature-flip sky sky-morning">
          <div className="copy" data-anim="edge">
            <h2>Keep one task in sight.</h2>
            <p>Reach for the edge of your screen to see the steps. Press ⌃⇧X when you’re done.</p>
          </div>
          <NowPill />
        </section>

        <section className="feature sky sky-focus">
          <div className="copy" data-anim="edge">
            <h2>Your focus, in the notch.</h2>
            <p>Start a timer and watch a line of light count down around the notch.</p>
          </div>
          <FocusNotch />
        </section>

        <section className="feature sky sky-midday">
          <div className="copy" data-anim="drop">
            <h2>Move a card. The week moves with it.</h2>
            <p>Drag a task to another day. Anything unfinished carries over.</p>
          </div>
          <div className="shot-wide">
            <div data-anim="deal"><Board /></div>
          </div>
        </section>

        <section className="keys-section sky sky-golden" data-anim="keys">
          <h2 className="typed">
            <span>Everything has a key.</span>
          </h2>
          <p className="section-lede">Try these six shortcuts. Press ? in Clairday to see the rest.</p>
          <KeyList />
        </section>

        <div className="sunset sky" aria-hidden="true"><Sun /></div>

        <section className="feature sky night sky-dusk">
          <div className="copy" data-anim="calm">
            <h2>Clear day.</h2>
            <p>Finish the last task and look back at what you did and where your time went.</p>
          </div>
          <div className="shot-tall">
            <Overview />
            <noscript>
              <style>{".ov.is-pre *{opacity:1!important;transform:none!important}.site .pill{visibility:visible;translate:0 -50%}"}</style>
            </noscript>
          </div>
        </section>

        <section className="facts sky night sky-evening" data-anim="focus">
          <h2>Your tasks stay private.</h2>
          <dl>
            <div><dt>No account</dt><dd>Open it and start typing. There’s nothing to sign up for.</dd></div>
            <div><dt>Optional iCloud sync</dt><dd>Your tasks stay on your Mac and in your own iCloud. We never see them.</dd></div>
            <div><dt>Works offline</dt><dd>On a plane or in a tunnel, it behaves the same.</dd></div>
            <div><dt>Your next meeting, in the list</dt><dd>Clairday reads Apple Calendar, and through it any Google or Exchange account you’ve added to your Mac.</dd></div>
          </dl>
        </section>

        <section id="pricing" className="price sky night sky-night" aria-labelledby="pricing-title">
          <div data-anim="pricing-intro">
            <h2 id="pricing-title">Try it free for 7 days.</h2>
            <p className="price-intro">Use every feature. Pay once if you’d like to keep it.</p>
          </div>

          <div className="price-grid">
            <div className="price-launch" data-anim="pricing-launch">
              <h3>Launch price</h3>
              <p className="price-amount">
                <LocalPrice>
                  {({ launch, regular }) => (
                    <>
                      <strong className="price-digits">
                        <span className="sr-only">{launch}</span>
                        <span className="price-figures" aria-hidden="true">
                          {Array.from(launch, (figure, index) => (
                            <span key={index} data-figure={figure} style={{ "--figure": index } as React.CSSProperties}>{figure}</span>
                          ))}
                        </span>
                      </strong>
                      <span className="price-terms">
                        <s className="price-was"><span className="sr-only">Regular price </span>{regular}</s>
                        <span>one time</span>
                      </span>
                    </>
                  )}
                </LocalPrice>
              </p>
              <p className="price-detail"><LocalPrice>{({ off }) => `${off} off for the first 30 days after launch.`}</LocalPrice></p>
              <p className="price-detail">It ends then, even if your trial is still running.</p>
              {!LAUNCHED && <p className="price-detail"><a href="#waitlist" className="wl-link">Join the waitlist</a> to hear when it starts.</p>}
            </div>

            <dl className="price-options">
              <div data-anim="pricing-option">
                <dt>Regular price</dt>
                <dd><strong><LocalPrice>{({ regular }) => regular}</LocalPrice></strong> one time</dd>
                <dd className="price-detail">After the launch offer ends.</dd>
              </div>
            </dl>
          </div>
          <p className="price-platform">
            <LocalPrice>
              {({ place }) =>
                LAUNCHED
                  ? `${place ? `Prices for ${place}. Your App Store country sets what you pay.` : "U.S. prices. Other countries see their own in the App Store."} Not available in the EU or mainland China yet.`
                  : `${place ? `Planned prices for ${place}` : "Planned U.S. pricing"} · macOS 14 Sonoma or later`
              }
            </LocalPrice>
          </p>
          <p className="switch" data-anim="paste">
            <span className="pasted">Bringing a list with you? Paste it into Clairday. Each line becomes a task, dates included.</span>
          </p>
        </section>

        <section id={LAUNCHED ? "download" : "waitlist"} className="end sky night sky-late" data-anim="launch">
          <span className="crescent" aria-hidden="true" />
          <Image src="/site/logo-white.svg" alt="Clairday" width={205} height={48} />
          {LAUNCHED ? (
            <>
              <h2>Start with today.</h2>
              <p>Try every feature free for 7 days. Then pay once if you’d like to keep it.</p>
            </>
          ) : (
            <>
              <h2>Get the launch email.</h2>
              <p><LocalPrice>{({ launch }) => `We’ll email you once when Clairday hits the Mac App Store for ${launch}.`}</LocalPrice></p>
              <Suspense fallback={<Waitlist initial={null} />}>
                <WaitlistFromUrl searchParams={searchParams} />
              </Suspense>
            </>
          )}
          <div className="cta">
            {LAUNCHED && <a href={APP_STORE_URL} className="btn">Get it on the Mac App Store</a>}
            <Link href="/app" className="nav-link">Try the interactive demo</Link>
          </div>
        </section>
      </main>

      <footer className="foot sky night sky-last">
        <span>© 2026 Clairday</span>
        <span className="foot-links">
          <Link href="/support">Support</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/app">Mac playground</Link>
        </span>
        {/* Apple asks for this once on a website that uses its names, without ® or ™ outside the U.S. Its trademark list
            (apple.com/legal/intellectual-property/trademark/appletmlist.html) says which is which; "Apple Intelligence"
            isn't registered. When a page uses another of its names, add it here. */}
        <p className="foot-marks">
          Apple, Finder, Mac, macOS, Siri and Xcode are trademarks and App Store and iCloud are service marks of Apple
          Inc., registered in the U.S. and other countries and regions. Apple Intelligence is a trademark of Apple Inc.
        </p>
      </footer>
    </div>
  );
}
