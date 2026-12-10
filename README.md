# norstow.com

Say less.

The Norstow website: a small static site built with Vite and published to GitHub Pages at https://norstow.com.
Until Drop 001 opens (checkout will come from Shopify), the site's job is to grow the email list.

## Work on it

```
npm install
npm run dev       # local preview at http://localhost:5173
npm run build     # production build in dist/
```

Pushing to `main` builds and deploys automatically (`.github/workflows/deploy.yml`).

## Change what the site says: `src/site/data.js`

Products, drops, campaign footage, the archive, contact details and analytics all live in one file. Only enter
what is real and decided; anything left `null` is simply left off the site.

- **Drops.** Add an entry to `DROPS` (`number: 2` shows as DROP 002). Fill in `name`, `releaseDate`, `status`
  (`upcoming`, `live`, `archived`), `summary`, `description`, `products` and `campaign` when they're decided. The
  homepage leads with the newest drop that isn't archived; the shop lists every drop, newest first.
- **Products.** `status` decides the page: `upcoming` collects emails, `available` shows a Buy button to `buyUrl`
  (the Shopify link), `sold-out` only once it really has, `unrevealed` shows the silhouette (the hoodie).
- **Product photographs.** Add them to the product's `photos` list in display order (front, back, fabric, print,
  neck tag, on body). Each needs `-800.webp` and `-1600.webp` versions. Only real photographs: no renders.
- **Shipping and returns.** Fill in `SHOP_INFO`; it then appears on product pages.
- **Transmissions** (the campaign archive). While `TRANSMISSIONS` is empty the archive doesn't exist: no page, no
  link, no sitemap entry. Add the first entry and `/transmissions/`, its page, the footer link and the sitemap
  entries appear on the next deploy. Media goes in `public/media/transmissions/001/` and so on.
- **Contact email** (`SITE.contact`) and **analytics** (`SITE.umamiId`, Umami, cookieless). With an Umami ID set,
  the script is added to every page and the privacy page updates itself.

## Where things are

- `src/site/views.js`: every page's content. The build writes each page's real content, title, description, link
  preview and structured data into its own HTML file (`vite.config.js`), so search engines and link previews
  read the actual page. The browser then switches pages without reloading.
- `src/site/main.js`: page switching, email signups (Kit), the campaign film, analytics events
- `index.html`: header, footer and page shell. `public/`: images, icons, `site.webmanifest`, `robots.txt`.
  The sitemap is generated at build time.
- `src/site/site.css`, `src/site/pages.css`: brand styles (Washed Black, Charcoal, Off-White, Concrete; Instrument
  Sans condensed for statements, Instrument Serif for product names, Inter for body). Red and blue lighting
  belong in campaign footage only, never in the interface.
- `tools/bake_light.py`: bakes the backlit garment images. The hoodie is baked from its outline only; its real
  design is never put in `public/` or committed.

## Campaign film in the homepage hero

The hero shows the backlit tee until campaign footage exists. To switch to film:

1. Put the files in `public/campaign/`: a desktop MP4 (H.264, 1920 wide), a phone MP4 (portrait, 1080x1350 or 1080x1920), and a poster JPG (the first frame). Keep each MP4 under about 6 MB, no audio track.
2. In `src/site/data.js`, fill in `CAMPAIGN.film` (the original cut) and `CAMPAIGN.clean` (the cut without tobacco, for ads).
3. Point ads at `https://norstow.com/?cut=clean`. Those visitors see the clean cut for the rest of their visit. If no clean cut is set, they see the still image, never the original.

The film is muted, loops, pauses off-screen, has a Pause button, and does not autoplay for visitors who ask for reduced motion or data saving (they see the poster and a Play button). If the file fails to load, the poster stays and the rest of the page works as normal.

## Signup emails (Kit)

`email/kit-template-dark.html` is the source of Kit's "Norstow dark" email template, used by every signup confirmation. To change it, edit the file, push, then paste it into Kit (Settings, Email templates, Norstow dark) and save.

Rules for this file, learned the hard way:

- **No CSS comments.** Kit runs the template through a CSS inliner that garbles comments and can break the rules after them.
- **Rules that match no element must sit inside `@media screen { }`.** The inliner deletes them otherwise. That includes the Gmail dark-mode rules (`u + .body …`) and the Apple Mail link rule.
- **Gmail's iPhone app inverts every colour in dark mode.** Backgrounds are therefore also drawn as `linear-gradient(colour, colour)`, which Gmail leaves alone, and text sits inside the `gmail-blend-screen` / `gmail-blend-difference` wrappers, which turn inverted text back. Images inside those wrappers need transparent backgrounds.
- Email apps can't load the site's fonts, so the display type (wordmark, headline, sign-off) is images in `public/email/`. Their alt text is styled to read well when images are blocked.
