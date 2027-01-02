import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/contact";
import { LAUNCHED } from "@/lib/launch";
import { Contact, ReadingPage } from "../site/reading-page";

// Every line here describes what the Mac app and this site really do. When one of them changes
// (a new permission, a new service, a new kind of data), change this page and its date with it.
const UPDATED = LAUNCHED ? { iso: "2027-01-12", text: "January 12, 2027" } : { iso: "2027-01-02", text: "January 2, 2027" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Privacy · Clairday",
  description: "What Clairday keeps, where it keeps it, and what we can and can’t see.",
  alternates: { canonical: "/privacy" },
  icons: { icon: "/site/icon-sky.png", apple: "/apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#cdbde6" };

export default function Privacy() {
  return (
    <ReadingPage
      intro={
        <>
          <h1 className="in in-1">Your tasks stay private.</h1>
          <p className="rp-lede in in-2">
            They stay on your Mac and, if you sync, in your own iCloud. We can’t see them.{" "}
            {LAUNCHED
              ? "Before launch, the only thing we asked for was an email address, if you joined the waitlist."
              : "The only thing we ask you for is an email address, if you join the waitlist."}
          </p>
          <p className="rp-date in in-2">
            Privacy policy, last updated <time dateTime={UPDATED.iso}>{UPDATED.text}</time>
          </p>
        </>
      }
      end={
        <>
          <h2>Your choices.</h2>
          <p>
            You can export or delete your tasks in Clairday at any time. To see, correct or delete the email address we
            hold, or to ask anything about this page, write to <Contact />. We use what you send only to help you. Hostinger runs
            our inbox, under <a href="https://www.hostinger.com/legal/privacy-policy">its privacy policy</a>.
          </p>
        </>
      }
    >
      <h2>Your tasks</h2>
      <p>
        Clairday keeps your tasks, notes and pictures on your Mac. There’s no account, and we don’t run a server
        that stores them. A backup is saved on your Mac every day, and the last 14 are kept.
      </p>

      <h2>iCloud sync</h2>
      <p>
        Sync is on unless you turn it off in Settings → General. It keeps a copy of your tasks in your own private
        iCloud, which we can’t open. Apple looks after it under{" "}
        <a href="https://www.apple.com/legal/privacy/">Apple’s privacy policy</a>. If you turn sync off, your tasks
        stay on your Mac, and you can delete the copy in your iCloud storage settings.
      </p>

      <h2>What Clairday asks to use</h2>
      <p>Each of these is optional. Your Mac asks you before Clairday can use it.</p>
      <ul>
        <li><strong>Calendar:</strong> to show your next meeting. Clairday only reads it.</li>
        <li><strong>Reminders:</strong> to copy your reminders in when you choose to import them.</li>
        <li><strong>Notifications:</strong> to remind you about tasks that have a time.</li>
        <li>
          <strong>Location:</strong> only if you turn on Weather in the sky. Your approximate location goes to Apple
          Weather to get the forecast. Clairday doesn’t store it, and we never receive it.
        </li>
        <li>
          <strong>Screen Recording:</strong> to read the part of the screen you box. The picture stays on your Mac,
          and in your iCloud if sync is on.
        </li>
        <li>
          <strong>Automation and Accessibility:</strong> to fill in a task from the page, email, file or window in
          front of you, only when you press the Autofill shortcut.
        </li>
      </ul>

      <h2>Apple Intelligence</h2>
      <p>
        When Clairday uses Apple Intelligence to write a task, it runs on your Mac. The text you give it isn’t sent
        to us or to anyone else.
      </p>

      <h2>Other apps</h2>
      <p>
        Other apps can’t read your list unless you allow it in Settings or run a Siri or Shortcuts action that uses
        it. What an app does with the tasks you give it is covered by its own privacy policy.
      </p>

      <h2>Purchases and crash reports</h2>
      <p>
        Apple handles your payment, so we never see your card details. Clairday has no ads, analytics or tracking.
        Crash reports stay on your Mac. If you’ve chosen to share analytics with app developers in your Mac’s
        settings, Apple may pass crash reports on to us without your name.
      </p>

      <h2>This website</h2>
      <ul>
        <li>
          <strong>The waitlist:</strong>{" "}
          {LAUNCHED
            ? "it’s closed now. If you joined, we used your email address to confirm your place and tell you when Clairday launched."
            : "if you join, we use your email address to confirm your place and tell you when Clairday launches."}{" "}
          It’s kept by Buttondown, our email service, under{" "}
          <a href="https://buttondown.com/legal/privacy">its privacy policy</a>. You can unsubscribe at any time.
        </li>
        <li>
          <strong>The demo:</strong> tasks you type there are saved in your browser and aren’t sent to us. Clear the
          site’s data in your browser to remove them.
        </li>
        <li>
          <strong>Hosting:</strong> Vercel runs this site. Like any web host, it handles technical details such as
          your IP address to deliver the pages, under{" "}
          <a href="https://vercel.com/legal/privacy-notice">its privacy policy</a>. It also tells the page which
          country you seem to be in, so we can show local prices. We don’t keep that.
        </li>
      </ul>
      <p>We don’t use advertising or tracking cookies, and we don’t sell your information.</p>

      <h2>Changes</h2>
      <p>If what we do changes, we’ll update this page and the date at the top.</p>
    </ReadingPage>
  );
}
