import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/contact";
import { APP_STORE_URL, LAUNCHED } from "@/lib/launch";
import { Contact, ReadingPage } from "../site/reading-page";

// Menu names, keys and examples match the Mac app (App/MainMenu.swift, SettingsAndOnboarding.swift,
// Sheets.swift and the parser's tests). When one changes there, change it here.

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Support · Clairday",
  description: "How to use Clairday, fix common problems, restore a purchase and get in touch.",
  alternates: { canonical: "/support" },
  icons: { icon: "/site/icon-sky.png", apple: "/apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#cdbde6" };

const Keys = ({ keys }: { keys: string }) => (
  <span className="combo">{keys.split(" ").map((k) => <kbd key={k}>{k}</kbd>)}</span>
);

/** What to type, and what Clairday makes of it. */
const EXAMPLES = [
  ["Call Ana fri 4pm #client", "Friday at 4:00 PM, tagged client"],
  ["Report by fri", "Due Friday"],
  ["Pay rent every fri #home", "Repeats every Friday, tagged home"],
  ["Gym every mon and thu", "Repeats every Monday and Thursday"],
  ["Pay rent !", "Pinned to the top"],
];

export default function Support() {
  return (
    <ReadingPage
      intro={
        <>
          <h1 className="in in-1">Help with Clairday.</h1>
          <p className="rp-lede in in-2">Learn the basics, fix a problem, or get in touch.</p>
          <nav className="rp-jump in in-2" aria-label="On this page">
            <a href="#how-to">How to</a>
            <a href="#problems">Fix a problem</a>
            <a href="#purchase">Trial and purchase</a>
            <a href="#contact">Contact</a>
          </nav>
          <p className="rp-date in in-2">
            {LAUNCHED ? (
              <>Don’t have Clairday yet? <a href={APP_STORE_URL}>Get it on the Mac App Store</a></>
            ) : (
              <>Clairday is coming soon to the Mac App Store. <Link href="/#waitlist">Join the waitlist</Link></>
            )}
          </p>
        </>
      }
      end={
        <>
          <h2 id="contact">Still stuck?</h2>
          <p>
            Write to <Contact />. Include your macOS version and the Clairday version shown in Settings → About.
          </p>
        </>
      }
    >
      <div id="how-to" className="rp-part" data-anim="sunrise"><h2>How to</h2></div>

      <h3>Add a task from any app</h3>
      <p>
        Press <Keys keys="⌃ ⇧ Space" />, type the task and press Return. You can change the shortcut in Settings →
        Shortcuts.
      </p>

      <h3>Set a day, time or repeat</h3>
      <p>Type it with the task, the way you’d say it.</p>
      <dl className="rp-examples">
        {EXAMPLES.map(([typed, result]) => (
          <div key={typed}><dt>{typed}</dt><dd>{result}</dd></div>
        ))}
      </dl>
      <p>
        To change a task later, select it, press <Keys keys="C" /> and type the new day, time or tag.
      </p>

      <h3>Turn part of the screen into a task</h3>
      <p>
        Press <Keys keys="⌃ ⇧ C" /> and drag over an email or a page. Clairday drafts a task for you to check. macOS asks
        for Screen Recording permission the first time.
      </p>

      <h3>See every shortcut</h3>
      <p>
        Press <Keys keys="?" /> in Clairday, or <Keys keys="⌘ K" /> to search every command by name.
      </p>

      <h3>Bring in tasks from another app</h3>
      <p>
        Choose File → Import, then Apple Reminders, a Todoist CSV, a TickTick backup, or a text or Markdown list. You can
        also paste a list into Clairday, and each line becomes a task.
      </p>

      <h3>Sync between Macs</h3>
      <p>
        Sign in to the same Apple Account on each Mac and keep Settings → General → Sync with iCloud on. If you change
        that setting, quit and reopen Clairday.
      </p>

      <h3>Add tasks from other apps</h3>
      <ul>
        <li><strong>Share menu:</strong> choose Share → Clairday.</li>
        <li><strong>Selected text:</strong> right-click it, then choose Services → Add to Clairday.</li>
        <li><strong>Siri and Shortcuts:</strong> say “What’s next in Clairday”, or use Clairday’s actions in Shortcuts.</li>
        <li><strong>Terminal:</strong> in Clairday, choose Help → Install Terminal Command.</li>
      </ul>

      <h3>Back up, export or restore</h3>
      <p>
        Clairday saves a backup every day and keeps the last 14. To go back to one, choose File → Restore from Backup. To
        save a copy yourself, choose File → Export.
      </p>

      <div id="problems" className="rp-part" data-anim="sunrise"><h2>Fix a problem</h2></div>

      <h3>The shortcut doesn’t open Clairday</h3>
      <p>
        Check that Clairday is running. If it is, another app may be using the same keys, so pick new ones in Settings →
        Shortcuts. To have Clairday ready whenever you log in, turn on Settings → General → Open at login.
      </p>

      <h3>I can’t see the menu bar icon</h3>
      <p>
        On a Mac with a notch, a full menu bar can hide it. Quit a few other menu bar apps to bring it back. The shortcut
        works either way.
      </p>

      <h3>Reminders don’t appear</h3>
      <p>
        Open System Settings → Notifications → Clairday and allow notifications. Only tasks with a time send a reminder.
      </p>

      <h3>My Macs show different tasks</h3>
      <p>
        Check that both are online, signed in to the same Apple Account, and have Sync with iCloud on in Settings →
        General.
      </p>

      <h3>Apple Intelligence isn’t available</h3>
      <p>
        It needs macOS 26 or later on a Mac that supports Apple Intelligence, with Apple Intelligence turned on in System
        Settings. On other Macs, Clairday still reads the text you box or paste.
      </p>

      <div id="purchase" className="rp-part" data-anim="sunrise"><h2>Trial and purchase</h2></div>

      <h3>What happens when the trial ends?</h3>
      <p>
        Nothing is charged. You can still finish, edit and export the tasks you have, and reminders keep working. Adding
        new tasks needs the one-time purchase.
      </p>

      <h3>Restore a purchase</h3>
      <p>
        On a new Mac, or after reinstalling, sign in to the App Store with the Apple Account you bought Clairday with.
        Then open Settings → About and click Restore.
      </p>

      <h3>Get a refund</h3>
      <p>
        Apple handles payments and refunds. Ask for one at{" "}
        <a href="https://reportaproblem.apple.com">reportaproblem.apple.com</a>.
      </p>
    </ReadingPage>
  );
}
