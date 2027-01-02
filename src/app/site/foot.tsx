import Link from "next/link";

/** The foot of every page but the home page, which has its own. `sky` carries on from the section above it. */
export const Foot = ({ sky = "sky-evening" }: { sky?: string }) => (
  <footer className={`foot sky night ${sky}`}>
    <span>© 2026 Clairday</span>
    <span className="foot-links">
      <Link href="/">Home</Link>
      <Link href="/support">Support</Link>
      <Link href="/privacy">Privacy</Link>
    </span>
  </footer>
);
