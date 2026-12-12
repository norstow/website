# Norstow Shopify theme

The norstow.com site ported to a Shopify (Online Store 2.0) theme. Same look, copy, fonts and images as the static site on `main`, plus cart, checkout and the first-visit 10% offer.

- Launch day: add stock to the tee, then Theme settings → Drop → tick "The drop is live". Until then product pages collect emails (Kit) instead of selling.
- Settings that change often (release date, drop number, offer code, Kit form IDs, shipping text) are in Theme settings, defined in `config/settings_schema.json`.
- About, Hoodie and Confirmed pages get their layouts by page handle (`sections/main-page.liquid`).
- The colorway comes from a product tag `colorway:Washed Black`. The Drop 001 collection is every product tagged `drop-001`.
- The hoodie is never revealed: only `hoodie-shadow-*` (outline) images are in `assets/`.
- Check before uploading: `npx @shopify/cli theme check --path .`
- Upload: zip the folders at this level and use Online Store → Themes → Import → Upload zip file.
