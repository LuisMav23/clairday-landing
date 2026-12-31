# Waitlist emails

The words for the Clairday waitlist, kept in Buttondown with double opt-in. The form on the site promises:

> One email when Clairday is on the Mac App Store, while the $9.99 launch offer is on. Nothing else.
>
> Kept by Buttondown. Unsubscribe in one click.

Everything below keeps that promise: one confirmation, one welcome (“you’re on the list, here’s what to expect”), one launch email.

## HTML versions (designed)

`docs/emails/confirmation.html`, `welcome.html` and `launch.html` are the same three emails in Clairday’s look: the warm off-white background, a white card, Hanken Grotesk (falling back to the system font), the persimmon button, and dark mode where the mail app supports it. They’re built from one layout by `docs/emails/build.py`; change the words there and run `python3 docs/emails/build.py`, rather than editing the HTML by hand.

- They use tables and inline styles, because email apps ignore most modern CSS. No web fonts or images, so nothing loads from elsewhere and nothing shows up broken.
- Buttondown says “All HTML is technically valid Markdown”, so the whole file can be pasted into Settings → Subscribing → Confirmation / Welcome (https://docs.buttondown.com/designing-your-email). Keep `{{ confirmation_url }}` and `{{ unsubscribe_url }}` as written.
- Buttondown adds its own header to transactional emails. To hide it, add `.transactional-email-header { display: none; }` under Settings → Email design → CSS (custom CSS is a paid Buttondown feature). The files also carry that rule in their own `<style>`, in case Buttondown keeps it.
- `launch.html` has the Mac App Store link in it. The link opens only once the app is released, so check it before sending.
- Before relying on them, send yourself a test from Buttondown and check it in Apple Mail and Gmail (Gmail drops the dark-mode styles and shows the light version, which is expected).

The plain-text versions below say the same thing, for the free plan or if HTML gives trouble.

## 1. Confirmation email

Sent by Buttondown as soon as someone joins. The link goes in with `{{ confirmation_url }}`, Buttondown’s variable for “the URL the subscriber must click to confirm their subscription” (from https://docs.buttondown.com/transactional-emails-confirmation).

**Subject:** Confirm your place on the Clairday waitlist

**Body:**

```
Hi,

Click below to confirm your email. We’ll write once, when Clairday is on the Mac App Store, while the $9.99 launch offer is on.

[Confirm my email]({{ confirmation_url }})

If you didn’t sign up, you can ignore this email.

— Clairday
```

## 2. Welcome email: “you’re on the list, here’s what to expect”

Buttondown sends it right after someone clicks the confirm link (Settings → Subscribing → Welcome, with the “Welcome email” toggle on). It’s the only email between signing up and launch day, so it says everything they need to know now: that they’re in, what they’ll get and when, the planned price, and how to leave. `{{ unsubscribe_url }}` is Buttondown’s own variable for the one-click unsubscribe link (from https://docs.buttondown.com/transactional-emails-welcome).

**Subject:** You’re on the Clairday waitlist

**Body:**

```
Hi,

You’re confirmed. Thanks for joining the Clairday waitlist.

Here’s what to expect:

- **One email, on launch day.** When Clairday is on the Mac App Store, we’ll send you the link. That’s the only email this list sends.
- **The early-adopter offer.** For the first 30 days after launch, Clairday is $9.99 one time, $8 off the regular $17.99. These are planned U.S. prices.
- **Try it before you buy.** Every feature is free for 7 days, and you decide when the trial ends.
- **What you’ll need.** A Mac on macOS 14 Sonoma or later.

Can’t wait? The web version runs in your browser today: [clairday.app/app](https://clairday.app/app)

Talk soon, on launch day.

— Clairday

Changed your mind? [Unsubscribe]({{ unsubscribe_url }}) in one click.
```

## 3. Launch-day email

Send it only to subscribers tagged `waitlist`, within the first 30 days after launch.

**Subject:** Clairday is on the Mac App Store

**Body:**

```
Hi,

Clairday is here: the to-do list that’s one keystroke away. Press one shortcut from any app, type a task the way you’d say it, and get back to work.

[Get it on the Mac App Store](https://apps.apple.com/app/clairday/id6852968186?mt=12)

For the first 30 days, it’s $9.99 one time, $8 off the regular $17.99. Try every feature free for 7 days, and decide when the trial ends. It runs on macOS 14 Sonoma or later. Not available in the EU or mainland China yet.

Thanks for waiting. This is the one email we promised.

— Clairday
```

## 4. Buttondown setup

1. **Create an account** at https://buttondown.com. Name the newsletter “Clairday”.
2. **Double opt-in.** Buttondown turns it on for every newsletter by default, so there’s nothing to switch on. Check it’s still on, then paste the confirmation text from section 1 into Settings → Subscribing → Confirmation. Keep `{{ confirmation_url }}` exactly as written. Changing the confirmation and welcome emails needs a paid Buttondown plan; on the free plan, Buttondown sends its own default wording.
3. **Welcome email.** Turn on “Welcome email” under Settings → Subscribing, and paste the text from section 2 into Settings → Subscribing → Welcome.
4. **Create an API key** in Buttondown’s settings (the API section). Copy it somewhere safe; don’t commit it.
5. **Add it to Vercel.** Go to Vercel → Project → Settings → Environment Variables. Add `BUTTONDOWN_API_KEY` with the key as its value, and tick Production and Preview. Then redeploy, so the site picks it up.
6. **Test a signup.** Join the waitlist on the live site with an email you can check. In Buttondown → Subscribers, the address should appear tagged `waitlist`. Open the confirmation email, click the link, and check that the subscriber turns active and the welcome email arrives. Delete the test subscriber afterwards.
7. **On launch day,** once the app is released, check that the Mac App Store link in section 3 opens, then send the email to subscribers tagged `waitlist`. Buttondown adds the one-click unsubscribe link to the footer.
