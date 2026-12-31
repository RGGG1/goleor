# Goleor - Abundance Boards

A life and goal planner. A plan is nine squares with the goal in the middle, and every square opens into nine more.

It is a plain website with no server of its own, no database, no accounts and no build step. Everything the visitor needs is in `site/`.

- **Plans and photos** stay in the visitor's own browser. We never receive them.
- **Google sign-in** is optional. It keeps a copy in a hidden folder in the visitor's own Google Drive, sent straight from their browser.
- **Upkeep:** no packages are shipped to visitors and nothing needs renewing except the domain name. A new version shows up on a visitor's next visit.

## Try it on a computer

    npm install
    npm start        # then open http://localhost:8080
    npm test         # first time: npx playwright install chromium

## Put it online

Every push to `main` publishes `site/` to GitHub Pages (`.github/workflows/pages.yml`). In the repository's Settings, under Pages, the source must be **GitHub Actions**.

The site's own address is https://goleor.si, set in Settings, Pages, Custom domain. No file here holds the address, so nothing needs changing when it moves. GitHub then sends the old address (`rggg1.github.io/goleor/`) to the new one.

Plans are saved per web address, so plans made at the old address do not move by themselves. A device that opened the site there before keeps a working copy (`site/sw.js`), and it tells the person to save a backup and open it at the new address.

Any other host for plain files works too. Point it at the `site` folder and leave the build command empty. `site/_headers` adds security headers on hosts that read that file, such as Cloudflare Pages and Netlify. The site must be served over https for offline use, sharing and Google sign-in to work.

Do not set a `Cross-Origin-Opener-Policy: same-origin` header, because it breaks Google's sign-in window.

## Turn on Google sign-in

Until this is done the Google button simply does not appear.

1. In [Google Cloud Console](https://console.cloud.google.com/), make a project and turn on the **Google Drive API**.
2. Under **Google Auth Platform**, set the app name, choose **External**, and give the site's address and `/privacy.html` as the privacy page.
3. Under **Data access**, add only the scope `https://www.googleapis.com/auth/drive.appdata`. Google lists it as non-sensitive.
4. Under **Clients**, make a **Web application** client. Add the site's address, and `http://localhost:8080` for trying it, as **Authorised JavaScript origins**.
5. Paste the client ID into `site/config.js`. It is public by design. There is no secret to keep.
6. Press **Publish app**, or only listed test users can sign in.

Google gives a browser about an hour of access at a time. With no server of our own to renew it, the visitor sometimes needs to tap to carry on copying. A dot on the menu shows when.

## Turn on the numbers

`/admin.html` shows visits, people, boards, countries and where visits came from. Nothing links to it. Try it with made-up numbers at `/admin.html?sample`. The counting is done by [GoatCounter](https://www.goatcounter.com), which is free for a site this size and uses no cookies. Until this is done nothing is counted.

1. Sign up at GoatCounter, and confirm your email address.
2. Put the account name (the part before `.goatcounter.com`) into `stats` in `site/config.js`. It is public by design.
3. In GoatCounter, open the menu under your name, then **API**, and add a token with only **Read statistics** ticked. **Never put this token in the repository.**
4. Open `/admin.html` and paste the token. It stays in that browser, and that browser's own visits stop being counted.

Links you post can say where they were posted: `/?ref=tiktok` shows up as "tiktok". What is counted, and when, is at the top of `site/count.js`. Never add words, codes or ids to it, and keep `site/privacy.html` in step.

## Turn on payments

Backgrounds are sold through [Polar](https://polar.sh), which takes the payment, deals with sales tax and emails the buyer a code. Until this is done the prices are shown but everything is open.

1. Make an organisation in Polar and set up payouts.
2. For each background in `site/shop.js`, make a one-time product at its price, with its own **licence key** benefit and no expiry or activation limit.
3. Make a checkout link for each product.
4. Put the organisation ID, and each background's checkout link and benefit ID, into `polar` in `site/config.js`. These are public, not secrets. Never put a Polar access token in this repository.
5. For the boards, add two more products with their own licence key benefits: `board` ($4.99, no expiry) and `year` ($25, one-time, with the key expiring after a year). Put them in `items` too, and set `from` to today's date so everybody who already has a board keeps it free. Leave `board` out and nobody is ever asked to pay for a board.
6. Buy one yourself and type in the code. The check runs from the visitor's browser and has only been tried against a stand-in so far.

With `board` set, one board is free for a week with 10 backgrounds. After that it can be seen, shared, backed up and deleted but not changed until it is saved. Own photos, the other backgrounds, repeats, streaks, reminders and a second board ask for payment from the start. The popup comes up by itself at most four times and never twice in a day; see `PITCH` in `site/app.js`. Its wording is passed to Polar as `utm_content`, so the sales list shows which one worked. See them all at `/?preview=pay`.

A background that is already on someone's plan, or came from a friend's link, stays open for them.

## What is where

| File | Job |
| --- | --- |
| `site/app.js`, `app.css`, `art/` | Screens and pictures. They come from the design demo |
| `site/store.js` | Saving on the device, joining two copies, photos, backups |
| `site/sync.js` | The optional Google copy |
| `site/invite.js` | Invites and thank-you codes, a background for each side |
| `site/count.js` | Anonymous counts, off until `stats` is set |
| `site/admin.html`, `admin.js` | The owner's numbers |
| `site/habits.js` | Cards that start fresh, streaks, reminders |
| `site/shop.js` | What is in the store: background packs and ready-made plans |
| `site/pay.js` | Prices, codes and which backgrounds are open |
| `site/alive.js` | Backgrounds that move, and the three that respond to ticks or the time of day |
| `site/intro.js` | The thirty second "How it works" film |
| `site/platform.js` | Phone sharing, back gesture, keyboard, home screen, menu footer |
| `site/sw.js` | Opening without a connection |

A repeating card is cleared by the date alone and that does not count as an edit, so two devices never clash over it. Links such as `/?gift=koi` give the visitor that background; the name must be one of the pictures in `site/shop.js`. Shared links add `&from=` and a random code made on the device; the friend’s `/?thanks=` link brings it back and opens a background for the sender. Nothing is checked by a server, so somebody determined could fake a thank-you.

Everything in the store is free until payments are switched on, as below.

The `demo` branch holds the design demo exactly as it was delivered. To bring in a new round, commit it there and merge `demo` into `main`.

When two devices change the same plan while apart, the newest is kept and the other is saved beside it as "(other copy)".

Fonts are under the SIL Open Font License. The licences are in `site/fonts/`.
