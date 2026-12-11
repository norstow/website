// Everything the site says about products, drops and campaigns lives in this file.
// To add a drop, product photos, campaign footage or a transmission, edit this file only. No page code changes.
// Only enter what is real and decided. Leave a field null and the site leaves that part out.

export const SITE = {
  url: 'https://norstow.com',
  contact: 'contact@norstow.com', // forwards to the wearnorstow Gmail (Namecheap email forwarding)
  instagram: 'https://www.instagram.com/wearnorstow/',
  instagramHandle: '@wearnorstow',
  umamiId: '82e580af-fd0d-40fa-8bcd-09f23781c871', // Umami website ID (public; it's in every page). null turns analytics off.
};

// Garment measurements in inches, from the blank manufacturer's spec sheet (checked again 2026-12-09: exact match).
// Body length at the back from the high point of the shoulder; chest straight across, 1 inch below the armhole.
// The cut is unchanged from the blank. The blank is never named on the site.
export const TEE_CHART = [['XS', 26.75, 18.75], ['S', 27.75, 19.75], ['M', 28.75, 20.75], ['L', 29.75, 22.75], ['XL', 30.75, 24.75], ['2XL', 31.75, 26.75]];

// Product status:
//   'upcoming'   not on sale yet; the page collects emails
//   'available'  on sale; needs buyUrl (the Shopify product link)
//   'sold-out'   only once it really has sold out
//   'unrevealed' shown as a silhouette only (the hoodie). The real design must never be in public/.
export const PRODUCTS = {
  tee: {
    slug: 'tee',
    name: 'Heavyweight Tee',
    colorway: 'Washed Black',
    price: 30,
    currency: 'USD',
    status: 'upcoming',
    buyUrl: null,
    shippingTime: null, // e.g. 'Ships in 3–5 business days.' Shown under Shipping and returns once set.
    sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL'],
    chart: TEE_CHART,
    // Fit model, shown with the size chart once set. Only real numbers from the actual shoot.
    // e.g. { height: `6'0"`, weight: '175 lb', size: 'M' }
    model: null,
    render: 'tee', // the backlit studio image used until real photographs exist
    alt: 'Norstow heavyweight tee in washed black, white norstow wordmark across the chest',
    description: 'Understated by design. The Norstow tee features a washed-black finish, signature white branding and a custom printed interior neck tag with size identification. A clean silhouette built to speak for itself.',
    details: [
      'Heavyweight 6.5 oz ring-spun cotton, 18 singles',
      'Garment-dyed washed black. Tone varies a little from piece to piece',
      'Relaxed fit, semi-dropped shoulder',
      'Double-needle topstitched ribbed neck, side seams',
      'Custom printed Norstow interior neck tag with size identification',
      'Assembled in USA',
    ],
    print: 'White norstow wordmark across the center chest, pressed in-house. Back and sleeves are plain.',
    // Real photographs, in display order, once they exist. Each entry:
    //   { src: '/images/products/tee-front', w: 1600, h: 2000, label: 'Front', alt: '...' }
    // src has no extension: tools expect src-800.webp and src-1600.webp next to each other.
    // Suggested set: Front, Back, Fabric, Print, Neck tag, On body. Never add renders or AI images here.
    photos: [],
  },
  hoodie: {
    slug: 'hoodie',
    name: 'Hoodie',
    colorway: null,
    price: null,
    currency: 'USD',
    status: 'unrevealed',
    buyUrl: null,
    render: 'hoodie',
    alt: 'The Norstow hoodie in silhouette, lit from behind. Not revealed yet',
    photos: [],
  },
};

// Numbered drops, oldest first. The newest drop that isn't archived is the one the homepage shows.
// status: 'upcoming' | 'live' | 'archived'
export const DROPS = [
  {
    number: 1,
    name: null,                // collection name, if it ever gets one
    releaseDate: '2027-01-15', // decided by the owner Dec 11, 2026. 'YYYY-MM-DD'. Never guess.
    status: 'upcoming',
    summary: 'Two pieces. Made in small batches. Assembled in USA.',
    description: null,         // a few lines about the drop, optional
    products: ['tee', 'hoodie'],
    campaign: { film: null, images: [] }, // same shapes as TRANSMISSIONS below
  },
];

// TRANSMISSIONS, the campaign archive. Media files go in public/media/transmissions/NNN/ (not public/transmissions/,
// which would clash with the page addresses). While this list is empty the archive does not exist on the site:
// no page, no link, no sitemap entry. Each entry:
//   { number: 1, title: '...', date: 'YYYY-MM-DD', text: 'one or two lines' | null,
//     film: { src: '/media/transmissions/001/film.mp4', poster: '/media/transmissions/001/poster.jpg', w: 1920, h: 1080 } | null,
//     photos: [{ src: '/media/transmissions/001/01.jpg', w: 1600, h: 2000, alt: '...' }] }
export const TRANSMISSIONS = [];

// Shown on product pages once written. Never fill these with guesses.
// Decided Dec 9, 2026: US only (all 50 states), shipping charged, free over $75 (rates come from Shopify at
// checkout), no returns. Shipping time goes on each product (shippingTime) once decided.
// Decided Dec 10: damaged or stolen parcels go through the carrier's standard insurance; missing items go to
// the contact email (`missing` is followed by a link to SITE.contact).
export const SHOP_INFO = {
  shipping: 'Ships within the US, all 50 states. Free shipping on orders over $75. Under $75, shipping is calculated at checkout. Shipping time is stated on each product page.',
  returns: 'No returns. Check the size chart before you order.',
  damaged: 'Damaged or stolen in transit? Orders ship with the carrier’s standard USPS or UPS insurance. File a claim with the carrier.',
  missing: 'Something missing from your order? Email',
  shipsTo: ['US'],
  returnsAccepted: false,
};

// Homepage campaign film. Until real footage exists both cuts stay null and the backlit tee shows instead.
// 'film' is the original cut; 'clean' has no tobacco, for ad traffic (ads link to norstow.com/?cut=clean).
// A missing clean cut never falls back to the original: the still shows instead. Files go in public/campaign/.
// Shape: { desktop: '/campaign/film-1920.mp4', mobile: '/campaign/film-1080x1350.mp4', poster: '/campaign/film-poster.jpg' }
// Keep each file under about 6 MB, no audio track.
export const CAMPAIGN = { film: null, clean: null };
