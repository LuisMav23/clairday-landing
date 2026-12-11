# Waitlist emails

The words for the Clairday waitlist, kept in Buttondown with double opt-in. The form on the site promises:

> One email when Clairday is on the Mac App Store, while the $19.99 launch offer is on. Nothing else.
>
> Kept by Buttondown. Unsubscribe in one click.

Everything below keeps that promise: one confirmation, one “you’re confirmed”, one launch email.

## 1. Confirmation email

Sent by Buttondown as soon as someone joins. The link goes in with `{{ confirmation_url }}`, Buttondown’s variable for “the URL the subscriber must click to confirm their subscription” (from https://docs.buttondown.com/transactional-emails-confirmation).

**Subject:** Confirm your place on the Clairday waitlist

**Body:**

```
Hi,

Click below to confirm your email. We’ll write once, when Clairday is on the Mac App Store, while the $19.99 launch offer is on.

[Confirm my email]({{ confirmation_url }})

If you didn’t sign up, you can ignore this email.

— Clairday
```

## 2. “You’re confirmed” message

Use it in Buttondown’s welcome email, which goes out right after someone clicks the confirm link (Settings → Subscribing → Welcome).

**Subject:** You’re on the Clairday waitlist

**Body:**

```
You’re on the list. We’ll write once, on launch day, with the Mac App Store link and the $19.99 offer. Until then, you can try Clairday in your browser: [web version link]

— Clairday
```

## 3. Launch-day email

Send it only to subscribers tagged `waitlist`, within the first 30 days after launch.

**Subject:** Clairday is on the Mac App Store

**Body:**

```
Hi,

Clairday is here: the to-do list that’s one keystroke away. Press one shortcut from any app, type a task the way you’d say it, and get back to work.

[Mac App Store link]

For the first 30 days, it’s $19.99 one time. After that, it’s $29.99 one time, or $2.99 per month. Try every feature free for 14 days, and decide when the trial ends. It runs on macOS 14 Sonoma or later.

If you’d like, it also works with AI apps like Claude, Cursor and Codex.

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
7. **On launch day,** fill in the Mac App Store link in section 3 and send it to subscribers tagged `waitlist`. Buttondown adds the one-click unsubscribe link to the footer.
