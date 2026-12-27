import Image from "next/image";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";
import { APPEAR_SCRIPT, Appear } from "./appear";
import { SmoothScroll } from "./smooth-scroll";
import "./site.css";

/**
 * The reading pages, /support and /privacy: the landing page's day, told beside a column of text.
 * Dawn holds the headline, the sky turns through the day behind the words, and the sun sets behind
 * the closing night section. On wide windows the sun has its own lane on the right and follows the
 * scroll, so it never meets the text. On narrow ones it keeps to the empty strips at dawn and dusk.
 */
export function ReadingPage({ intro, end, children }: {
  /** The headline and what sits under it, on the dawn sky. */
  intro: React.ReactNode;
  /** The last words, on the night sky. */
  end: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="site reading">
      <script dangerouslySetInnerHTML={{ __html: APPEAR_SCRIPT }} />
      <Appear />
      <SmoothScroll />
      <header className="nav sky sky-first">
        <Link href="/" className="brand">
          <Image src="/site/logo-black.svg" alt="Clairday" width={120} height={28} loading="eager" />
        </Link>
      </header>
      <main>
        <section className="rp-intro sky sky-dawn">
          <div className="rp-text">{intro}</div>
          <div className="rp-dawn" aria-hidden="true"><i /></div>
        </section>
        <div className="rp-day sky"><div className="rp-text">{children}</div></div>
        <div className="sunset sky" aria-hidden="true">
          <div className="sun"><div className="rp-rise"><i className="rp-warm" /><i className="rp-low" /></div></div>
        </div>
        <section className="end rp-end sky night sky-dusk">
          <span className="crescent" aria-hidden="true" />
          <div className="rp-text">{end}</div>
        </section>
      </main>
      <footer className="foot sky night sky-evening">
        <span>© 2026 Clairday</span>
        <span className="foot-links">
          <Link href="/">Home</Link>
          <Link href="/support">Support</Link>
          <Link href="/privacy">Privacy</Link>
        </span>
      </footer>
    </div>
  );
}

export const Contact = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
