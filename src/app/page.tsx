import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { WAITLIST_RESULTS, type WaitlistResult } from "@/lib/waitlist";
import { APPEAR_SCRIPT, Appear } from "./site/appear";
import { Board } from "./site/board";
import { FocusNotch } from "./site/focus-notch";
import { HeroDemo } from "./site/hero-demo";
import { KeyList } from "./site/key-list";
import { Morning } from "./site/morning";
import { NowPill } from "./site/now-pill";
import { Overview } from "./site/overview";
import { Waitlist } from "./site/waitlist";
import "./site/site.css";

export const metadata: Metadata = {
  title: "Clairday: the to-do list that’s one keystroke away",
  description:
    "A to-do list for the Mac that opens from any app with one shortcut. Type a task the way you’d say it, get back to work, and focus on one thing with a timer in the notch.",
  openGraph: {
    title: "Clairday",
    description: "The to-do list that’s one keystroke away.",
    images: ["/site/trailer-day-poster.jpg"],
  },
  icons: { icon: "/site/icon-dawn.png", apple: "/apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#eadfea" };

/** The no-JavaScript path: /api/waitlist redirects to /?waitlist=<result>#waitlist. Only this reads the URL,
 *  so the rest of the page stays in the prerendered shell. */
async function WaitlistFromUrl({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const value = (await searchParams).waitlist;
  const initial = WAITLIST_RESULTS.find((r) => r === value) ?? null;
  return <Waitlist initial={initial as WaitlistResult | null} />;
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="site">
      <script dangerouslySetInnerHTML={{ __html: APPEAR_SCRIPT }} />
      <Appear />
      <div className="sun" aria-hidden="true"><i /></div>
      <header className="nav sky sky-first">
        <Link href="/" className="brand">
          <Image src="/site/icon-dawn.png" alt="" width={28} height={28} priority />
          Clairday
        </Link>
        <Link href="/app" className="nav-link">Try it in your browser</Link>
      </header>

      <main>
        <section className="hero sky sky-dawn">
          <h1 className="in in-1">The to-do list that’s one keystroke away.</h1>
          <p className="lede in in-2">
            Thought of something mid-task? Press one shortcut from any app, type it the way you’d say it, and you’re
            back to work before you lose the thread.
          </p>
          <div className="in in-3">
            <HeroDemo />
          </div>
          <div className="cta">
            <Link href="/app" className="btn">Try it in your browser</Link>
            <a href="#waitlist" className="soon">
              <span className="soon-dot" aria-hidden="true" />Mac App Store: coming soon · <span className="soon-link">Get notified</span>
            </a>
          </div>
        </section>

        <section className="film sky sky-early" data-anim="film">
          <video
            controls
            playsInline
            preload="none"
            poster="/site/trailer-day-poster.jpg"
            width={1920}
            height={1080}
            aria-label="Clairday trailer, 38 seconds"
          >
            <source src="/site/trailer-day.mp4" type="video/mp4" />
          </video>
          <p className="caption">The whole idea in 38 seconds.</p>
        </section>

        <section className="feature feature-flip sky sky-wake">
          <div className="copy" data-anim="sunrise">
            <h2>Open your Mac. Your day is ready.</h2>
            <p>
              The first time you sit down on a workday morning, Clairday says good morning and shows today’s tasks and
              what’s coming up. Press ↵ to start the day, and it won’t greet you again until the next one.
            </p>
          </div>
          <Morning />
        </section>

        <section className="feature sky sky-morning">
          <div className="copy" data-anim="edge">
            <h2>What’s next waits at the edge of your screen.</h2>
            <p>
              The task you’re doing waits in a pill at the side of your display, or in the notch, and slides out when
              you reach for it. Tick off steps, see how long you’ve been at it, and press ⌃⇧X when you’re done. You
              never have to switch apps.
            </p>
          </div>
          <NowPill />
        </section>

        <section className="feature feature-flip sky sky-focus">
          <div className="copy" data-anim="edge">
            <h2>Focus, right in the notch.</h2>
            <p>
              Rest the pointer on the notch and press Focus. A line of light counts down round its edge, so you know
              where you are without a timer in your face. When it ends: done, or five more.
            </p>
            <details className="focus-film">
              <summary>Watch it in 30 seconds</summary>
              <video controls playsInline preload="none" poster="/site/focus-notch-poster.jpg" width={1920} height={1080} aria-label="The Focus notch, 30 seconds">
                <source src="/site/focus-notch.mp4" type="video/mp4" />
              </video>
            </details>
          </div>
          <FocusNotch />
        </section>

        <section className="feature sky sky-midday">
          <div className="copy" data-anim="drop">
            <h2>Plan the week with a drag.</h2>
            <p>
              Today, tomorrow, the rest of the week and later, side by side. Try it: drag a card to another day. Anything you
              don’t finish carries over quietly, with no red overdue badges.
            </p>
          </div>
          <div className="shot-wide" data-anim="deal">
            <Board />
          </div>
        </section>

        <section className="keys-section sky sky-golden" data-anim="keys">
          <h2 className="typed">
            <span>Everything has a key.</span>
          </h2>
          <p className="section-lede">The six you’ll use most. Try pressing them here; in the app, ? shows the rest.</p>
          <KeyList />
        </section>

        <div className="sunset sky" aria-hidden="true" />

        <section className="feature sky night sky-dusk">
          <div className="copy" data-anim="calm">
            <h2>Then, a clear day.</h2>
            <p>
              Finish the last task and the day closes with a short look back: what you got done, how long you
              focused, where the time went and what’s waiting.
            </p>
          </div>
          <div className="shot-tall">
            <Overview />
            <noscript>
              <style>{".ov.is-pre *{opacity:1!important;transform:none!important}"}</style>
            </noscript>
          </div>
        </section>

        <section className="facts sky night sky-evening" data-anim="focus">
          <h2>Yours, and nobody else’s.</h2>
          <dl>
            <div><dt>No account</dt><dd>Open it and start typing. There’s nothing to sign up for.</dd></div>
            <div><dt>Your tasks are private</dt><dd>Clairday stores your tasks on your Mac and syncs them through your own iCloud account when sync is on. We can’t read your tasks.</dd></div>
            <div><dt>Works offline</dt><dd>On a plane or in a tunnel, it behaves the same.</dd></div>
            <div><dt>Your next meeting, in the list</dt><dd>Clairday reads Apple Calendar, and through it any Google or Exchange account you’ve added to your Mac.</dd></div>
          </dl>
        </section>

        <section id="pricing" className="price sky night sky-night" aria-labelledby="pricing-title">
          <div data-anim="pricing-intro">
            <h2 id="pricing-title">Clairday for Mac</h2>
            <p className="price-intro">Try every feature free for 14 days. You decide whether to buy when the trial ends.</p>
          </div>

          <div className="price-grid">
            <div className="price-launch" data-anim="pricing-launch">
              <h3>Early-adopter offer</h3>
              <p className="price-amount">
                <strong className="price-digits">
                  <span className="sr-only">$19.99</span>
                  <span className="price-figures" aria-hidden="true">
                    {Array.from("$19.99", (figure, index) => (
                      <span key={index} style={{ "--figure": index } as React.CSSProperties}>{figure}</span>
                    ))}
                  </span>
                </strong>
                <span>one time</span>
              </p>
              <p className="price-detail">For the first 30 days after launch.</p>
              <p className="price-detail"><a href="#waitlist" className="wl-link">Join the waitlist</a> to hear when it starts.</p>
            </div>

            <dl className="price-options">
              <div data-anim="pricing-option">
                <dt>Regular price</dt>
                <dd><strong>$29.99</strong> one time</dd>
                <dd className="price-detail">After the launch offer ends.</dd>
              </div>
              <div data-anim="pricing-option">
                <dt>Monthly option</dt>
                <dd><strong>$2.99</strong> per month</dd>
              </div>
            </dl>
          </div>
          <p className="price-platform">Planned U.S. pricing · macOS 14 Sonoma or later</p>
          <p className="switch" data-anim="paste">
            <span className="pasted">Moving from Microsoft To Do before it shuts down? Copy your list and paste it in. Each line becomes a task,
            dates included.</span>
          </p>
        </section>

        <section id="waitlist" className="end sky night sky-late" data-anim="launch">
          <span className="crescent" aria-hidden="true" />
          <Image src="/site/icon-dawn.png" alt="" width={88} height={88} />
          <h2>Hear the day it launches.</h2>
          <p>One email when Clairday is on the Mac App Store, while the $19.99 launch offer is on. Nothing else.</p>
          <Suspense fallback={<Waitlist initial={null} />}>
            <WaitlistFromUrl searchParams={searchParams} />
          </Suspense>
          <div className="cta">
            <Link href="/app" className="nav-link">Or try it in your browser now</Link>
          </div>
        </section>
      </main>

      <footer className="foot sky night sky-last">
        <span>© 2026 Clairday</span>
        <Link href="/app">Web version</Link>
      </footer>
    </div>
  );
}
