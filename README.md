# Layer doctor

The menu has `z-index: 9999` and still opens behind the banner. This script compares two elements, names the parent that holds yours back, and suggests the CSS that brings it to the front.

**Try it:** https://codepen.io/shoron-wordpress-shopify-developer/pen/LELPjzW

## Use it on your page

1. Open the page in Chrome or Edge, press `F12`, and open the menu or popup that ends up behind.
2. Copy [`layer-doctor.js`](layer-doctor.js), paste it into the **Console** and press Enter.
3. Run it with two selectors. The first is what you want on top:

```js
layerDoctor.compare(".menu", ".banner")
```

You can also pass elements. It changes nothing on the page and sends nothing anywhere.

## Why a high z-index can lose

Some CSS puts an element and everything inside it in a layer of its own, a *stacking context*. A `z-index` inside that layer only counts inside it. If the header is such a layer at level 0 and the banner is at level 1, nothing in the header can rise above the banner.

These often do it by accident:

- `opacity` below 1 and `transform`, often from a fade-in animation
- `filter`, `backdrop-filter`, `clip-path`, `mask` and `mix-blend-mode`
- `will-change`, `contain` and `isolation: isolate`
- `position: sticky` or `fixed`
- any `z-index` number on the parent

The fix is almost never a bigger number on the menu. It is a `z-index` on the parent the script names.

## The other reasons it finds

- `z-index` on an element without a position, where it does nothing
- the same level, where the later element in the HTML wins
- an open `<dialog>` or popover, which stays above everything
- a parent that cuts the element off with `overflow`, which looks the same but has nothing to do with `z-index`

## Limits

- It compares two elements. A third one can still lie on top of both.
- Floats, tables and inline content are treated as normal content.
- It doesn't look through shadow DOM.
- Checked in a Chromium browser only.

## Tests

[`test.html`](test.html) builds 18 small pages and asks the browser which element is in front. It then applies the suggested CSS and checks that the right one really comes to the front. An open dialog is the exception, because no CSS beats it. Serve the folder with any local web server and open it.

See also: [click-doctor](https://github.com/sasscoding1/click-doctor), for a button that does not react.

Made by [Sheikh Abu Sufian Shoron](https://github.com/sasscoding1), WordPress and Shopify developer at [Thecodude](https://thecodude.com/). Built with help from an AI coding assistant.
