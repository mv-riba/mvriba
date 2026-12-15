# mvriba.com

Personal website of Marija Riba: seven static HTML pages, one serverless function and no build step.

```
index.html, about.html, experience.html, writing.html, podcast.html, projects.html, contact.html, 404.html
assets/css/site.css      shared styles, self-hosted fonts, mobile tweaks
assets/js/posts.js       loads the latest Substack posts on Home and Writing
assets/js/contact.js     sends the contact form to Formspree without a page reload
api/posts.js             Vercel function: reads https://mriba.substack.com/feed, returns JSON, cached 1 hour
assets/fonts/            Inter and Bricolage Grotesque (SIL Open Font License, see *-OFL.txt)
assets/img/
api/cv.js                Vercel function: checks the CV form, logs the request, streams the CV from private Blob storage
assets/js/cv-gate.js     the Download CV dialog on Experience
middleware.js            serves the Bebig and Momig showcases at the roots of bebig.mvriba.com and momig.mvriba.com
vercel.json              clean URLs (/about instead of /about.html) and caching headers
```

## Deploying on Vercel

1. vercel.com → **Add New… → Project** → import `mv-riba/mvriba`.
2. Framework preset: **Other**. Leave the build command and output directory empty. Click **Deploy**.
3. **Settings → Domains** → add `mvriba.com` (and `www.mvriba.com`, set to redirect to `mvriba.com`).
   Vercel shows the DNS records to add at your domain registrar (usually an `A` record for `mvriba.com`
   and a `CNAME` for `www`). Leave the existing `streaks` record as it is (for `bebig`, see below).
4. **Analytics** tab → **Enable** Web Analytics. The tracking script is already in every page.
   It's cookie-free, so no cookie banner is needed.

## How the dynamic parts work

- **Substack feed:** Home and Writing ship with the three latest posts written into the HTML as a fallback.
  On load, `posts.js` asks `/api/posts`, which reads the RSS feed and swaps in the newest posts.
  New posts appear within about an hour, with no redeploy needed.
- **Contact form:** posts to `https://formspree.io/f/xppdlbzr`. With JavaScript, it submits in the
  background and shows a thank-you message. Without it, Formspree's own thank-you page is shown.
  A hidden `_gotcha` field catches spam bots. Set the email that receives messages in the Formspree dashboard.
- **Newsletter sign-up:** Substack's embed (`https://mriba.substack.com/embed`) on the Writing page,
  with a plain "subscribe on Substack" link underneath.

- **CV download:** the CV is not in this repo. It lives in the private Vercel Blob store `mvriba-private`
  at `cv/Marija-Riba-CV.pdf`. The Download CV button on Experience opens a form (name, email, optional company,
  consent). `api/cv.js` validates it (spam trap, minimum fill time, rate limit), saves the request as JSON under
  `leads/` in the same store, and returns the PDF. A copy also goes to the Formspree form, so each download
  emails Marija. To update the CV: Vercel → Storage → `mvriba-private` → upload a new file at the same path.
  To read the requests: the same store, `leads/` folder. The old `/assets/Marija-Riba-CV.pdf` URL redirects to the form.

## Editing

Each page is a plain HTML file, so you can edit text directly. Commit to `main` and Vercel redeploys automatically.

## Bebig showcase (bebig.mvriba.com)

`bebig/index.html` is the Bebig showcase page. It is served from this same Vercel project:
`middleware.js` (Vercel Routing Middleware) serves it at the root of the host `bebig.mvriba.com`:
`/` shows `/bebig` without changing the address, files under `/bebig/` are served as they are, and `/bebig`
or any other path redirects to `/`. Other hosts (mvriba.com) are not affected. (A `vercel.json` rewrite of `/`
can't do this, because Vercel serves the static `index.html` before rewrites; middleware runs first.) The app itself lives at https://bebig.app; every app link points there.

To put it live: Vercel → this project → **Settings → Domains** → add `bebig.mvriba.com`, then add the
`CNAME` record Vercel shows (usually `cname.vercel-dns.com`) for `bebig` at the domain registrar.

## Momig showcase (momig.mvriba.com)

`momig/index.html` is the Momig showcase page, served the same way: `middleware.js` maps `momig.mvriba.com` to `/momig`.
The project images (`assets/img/momig-*.jpg`) are screenshots of the real app with sample data. The app itself lives at https://momig.app.

To put it live: Vercel → this project → **Settings → Domains** → add `momig.mvriba.com`, then add the `CNAME`
record Vercel shows for `momig` at the domain registrar.
