# Cinnabon Egypt, in 3D

An unofficial design concept: a website where the visitor makes the roll by scrolling. The dough is unrolled, covered in cinnamon, rolled up, baked and frosted, then it changes flavour, shrinks to a Minibon, sits beside a coffee and fills a box.

Live: https://alaayasser956-dev.github.io/cinnabon-egypt-3d/ (Arabic: add `?lang=ar`)

This is not made or endorsed by Cinnabon. No orders are taken; the order buttons open cinnabon.store. Names and prices were read from cinnabon.store/en on 24 December 2026.

## Run it

```
npm install
npm run dev
```

`npm run build` writes the site to `dist/`. GitHub Pages serves the `gh-pages` branch, which holds the contents of `dist/`.

## Where things are

| File | What it holds |
| --- | --- |
| `src/roll.js` | The roll itself: one strip of dough on a spiral, the frosting, syrup and pecans. All of it is generated, there are no model files. |
| `src/scene.js` | Lights, materials, cups, box and the frame loop |
| `src/main.js` | The scroll timeline, controls and language switch |
| `src/data.js` | Flavours, drinks, packs and prices |
| `src/i18n.js` | Arabic text |

With reduced motion on, the scene steps between finished moments. Without WebGL, the page shows a still picture and keeps all its text and prices.

Type: Lalezar and Alexandria, both under the SIL Open Font License. 3D: three.js.

## Cart and checkout

`src/cart.js` holds the cart, the delivery form and the review. It is a demo: nothing is sent, nothing is charged, and it never asks for a card number. The cart is kept in `localStorage`; delivery details stay in memory until the cart is closed. Fee and areas come from the store's delivery page (24 December 2026).

`public/thumbs/` are fallback renders of the 3D models. The product pictures are Cinnabon Egypt's own and load from cinnabon.store; if one fails, the cart falls back to a render.
