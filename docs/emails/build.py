#!/usr/bin/env python3
"""Builds the waitlist emails (docs/emails/*.html) from one layout, in Clairday's look (DESIGN.md tokens).

Email apps ignore most modern CSS, so everything is tables and inline styles, light by default. The
<style> block only adds dark mode and phone widths where a client supports them (Apple Mail does;
Gmail drops it and keeps the light version). No web fonts or images: nothing loads from elsewhere.
`{{ ... }}` are Buttondown's template variables and stay as written. Run: python3 docs/emails/build.py
"""
from pathlib import Path

C = dict(bg="#FCFAF7", surface="#FFFFFF", ink="#231E19", ink2="#655F59", line="#E7E4E0", accent="#BF4306",
         d_bg="#110F0D", d_surface="#1C1916", d_ink="#EEEAE7", d_ink2="#A9A49E", d_line="#2B2825", d_accent="#F28C5C")
FONT = "'Hanken Grotesk',-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Helvetica,Arial,sans-serif"


def layout(title: str, preheader: str, body: str, footer: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>{title}</title>
<style>
  .transactional-email-header {{ display: none !important; }}
  @media (max-width: 600px) {{
    .cd-card {{ padding: 28px 22px !important; }}
    .cd-h1 {{ font-size: 24px !important; }}
  }}
  @media (prefers-color-scheme: dark) {{
    .cd-bg {{ background: {C['d_bg']} !important; }}
    .cd-card {{ background: {C['d_surface']} !important; border-color: {C['d_line']} !important; }}
    .cd-ink {{ color: {C['d_ink']} !important; }}
    .cd-ink2 {{ color: {C['d_ink2']} !important; }}
    .cd-accent {{ color: {C['d_accent']} !important; }}
    .cd-line {{ border-color: {C['d_line']} !important; }}
    .cd-sun {{ background: {C['d_accent']} !important; }}
    .cd-btn {{ background: {C['d_accent']} !important; }}
    .cd-btn a {{ color: {C['d_bg']} !important; }}
  }}
</style>
</head>
<body style="margin:0;padding:0;background:{C['bg']};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">{preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" class="cd-bg" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{C['bg']};">
  <tr><td align="center" style="padding:40px 16px 48px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
      <tr><td style="padding:0 4px 20px;font-family:{FONT};">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td valign="middle" style="padding-right:8px;"><div class="cd-sun" style="width:10px;height:10px;border-radius:5px;background:{C['accent']};font-size:0;line-height:0;">&nbsp;</div></td>
          <td valign="middle" class="cd-ink" style="font-family:{FONT};font-size:15px;font-weight:600;color:{C['ink']};letter-spacing:-0.01em;">Clairday</td>
        </tr></table>
      </td></tr>
      <tr><td class="cd-card" style="background:{C['surface']};border:1px solid {C['line']};border-radius:12px;padding:36px 32px;font-family:{FONT};">
{body}
      </td></tr>
      <tr><td class="cd-ink2" style="padding:20px 4px 0;font-family:{FONT};font-size:13px;line-height:20px;color:{C['ink2']};">
{footer}
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>
"""


def h1(text: str) -> str:
    return f'<h1 class="cd-h1 cd-ink" style="margin:0 0 16px;font-family:{FONT};font-size:28px;line-height:34px;font-weight:600;letter-spacing:-0.015em;color:{C["ink"]};">{text}</h1>'


def p(text: str, mb: int = 16) -> str:
    return f'<p class="cd-ink" style="margin:0 0 {mb}px;font-family:{FONT};font-size:15px;line-height:24px;color:{C["ink"]};">{text}</p>'


def small(text: str) -> str:
    return f'<p class="cd-ink2" style="margin:0;font-family:{FONT};font-size:13px;line-height:20px;color:{C["ink2"]};">{text}</p>'


def button(label: str, href: str) -> str:
    return f"""<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr>
  <td class="cd-btn" align="center" bgcolor="{C['accent']}" style="border-radius:8px;background:{C['accent']};">
    <a href="{href}" style="display:inline-block;padding:12px 22px;font-family:{FONT};font-size:15px;line-height:20px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:8px;">{label}</a>
  </td></tr></table>"""


def horizon() -> str:
    """The "Clear day." line: a hairline across the card."""
    return f'<div class="cd-line" style="border-top:1px solid {C["line"]};margin:8px 0 24px;font-size:0;line-height:0;">&nbsp;</div>'


def rows(items: list[tuple[str, str]]) -> str:
    out = []
    for i, (label, text) in enumerate(items):
        top = "" if i == 0 else f"border-top:1px solid {C['line']};"
        out.append(f"""<tr><td class="cd-line" style="{top}padding:14px 0;font-family:{FONT};">
  <p class="cd-ink" style="margin:0 0 2px;font-family:{FONT};font-size:15px;line-height:22px;font-weight:600;color:{C['ink']};">{label}</p>
  <p class="cd-ink2" style="margin:0;font-family:{FONT};font-size:15px;line-height:22px;color:{C['ink2']};">{text}</p>
</td></tr>""")
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px;">' + "\n".join(out) + "</table>"


def link(text: str, href: str, cls: str = "cd-accent") -> str:
    color = C["ink2"] if cls == "cd-ink2" else C["accent"]
    return f'<a class="{cls}" href="{href}" style="color:{color};text-decoration:underline;">{text}</a>'


# The same address as src/lib/launch.ts. It opens only once the app is released, so send after that.
APP_STORE_URL = "https://apps.apple.com/app/clairday/id6852968186?mt=12"

WHY = "You’re getting this because this address joined the Clairday waitlist at clairday.app."

EMAILS = {
    "confirmation": layout(
        "Confirm your place on the Clairday waitlist",
        "One tap and you’re on the list.",
        "\n".join([
            h1("Confirm your email"),
            p("Tap below and you’re on the Clairday waitlist. We’ll write once, when Clairday is on the Mac App Store, while the $9.99 launch offer is on."),
            button("Confirm my email", "{{ confirmation_url }}"),
            small("If you didn’t sign up, you can ignore this email. You won’t hear from us again."),
        ]),
        WHY,
    ),
    "welcome": layout(
        "You’re on the Clairday waitlist",
        "Here’s what happens next, and when.",
        "\n".join([
            h1("You’re on the list."),
            p("Thanks for joining the Clairday waitlist. Here’s what to expect.", 8),
            rows([
                ("One email, on launch day", "When Clairday is on the Mac App Store, we’ll send you the link. That’s the only email this list sends."),
                ("The early-adopter offer", "For the first 30 days after launch, Clairday is $9.99 one time, $8 off the regular $17.99. Planned U.S. prices."),
                ("Try it before you buy", "Every feature is free for 7 days. You decide when the trial ends."),
                ("What you’ll need", "A Mac on macOS 14 Sonoma or later."),
            ]),
            horizon(),
            p("Can’t wait? The web version runs in your browser today.", 8),
            p(link("Open Clairday on the web", "https://clairday.app/app"), 0),
        ]),
        WHY + "<br>Changed your mind? " + link("Unsubscribe", "{{ unsubscribe_url }}", "cd-ink2") + " in one click.",
    ),
    "launch": layout(
        "Clairday is on the Mac App Store",
        "The one email we promised: Clairday is out.",
        "\n".join([
            h1("Clairday is here."),
            p("The to-do list that’s one keystroke away. Press one shortcut from any app, type a task the way you’d say it, and get back to work."),
            button("Get it on the Mac App Store", APP_STORE_URL),
            rows([
                ("$9.99 one time, for 30 days", "The early-adopter offer: $8 off the regular $17.99."),
                ("Free for 7 days", "Try every feature, and decide when the trial ends."),
                ("What you’ll need", "A Mac on macOS 14 Sonoma or later. Not available in the EU or mainland China yet."),
            ]),
            horizon(),
            p("Thanks for waiting. This is the one email we promised.", 0),
        ]),
        WHY + "<br>" + link("Unsubscribe", "{{ unsubscribe_url }}", "cd-ink2") + " in one click.",
    ),
}

if __name__ == "__main__":
    here = Path(__file__).parent
    for name, html in EMAILS.items():
        (here / f"{name}.html").write_text(html)
        print("wrote", here / f"{name}.html")
