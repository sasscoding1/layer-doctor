// Says why an element stays behind another one, even with a high z-index, and suggests the CSS.
// Paste into the browser console, then run: layerDoctor.compare(".menu", ".banner")
// The first one is what you want on top.

globalThis.layerDoctor = (() => {
  const style = (el) => el.ownerDocument.defaultView.getComputedStyle(el);

  function name(el) {
    if (el.id) return "#" + el.id;
    const cls = [...el.classList].slice(0, 2).map((c) => "." + c).join("");
    return cls || el.tagName.toLowerCase();
  }
  const takesZ = (el) => style(el).position !== "static" || (el.parentElement && /flex|grid/.test(style(el.parentElement).display));

  // Why does this element keep its children in a layer of their own (a stacking context)?
  function reason(el) {
    const s = style(el), z = s.zIndex;
    if (el === el.ownerDocument.documentElement) return "it is the page";
    if (/fixed|sticky/.test(s.position)) return `position: ${s.position}`;
    if (z !== "auto" && takesZ(el)) return `z-index: ${z}`;
    if (parseFloat(s.opacity) < 1) return `opacity: ${s.opacity}`;
    for (const p of ["transform", "translate", "scale", "rotate", "perspective", "filter", "backdropFilter", "clipPath", "maskImage"]) {
      if (s[p] && s[p] !== "none") return p.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
    }
    if (s.mixBlendMode !== "normal") return "mix-blend-mode";
    if (s.isolation === "isolate") return "isolation: isolate";
    if (/transform|opacity|filter|perspective|z-index|translate|scale|rotate|clip-path|mask/.test(s.willChange)) return `will-change: ${s.willChange}`;
    if (/layout|paint|strict|content/.test(s.contain)) return `contain: ${s.contain}`;
    return null;
  }

  function contexts(el) {                        // from the page down to the element
    const list = [];
    for (let up = el; up; up = up.parentElement) if (reason(up)) list.unshift(up);
    return list;
  }

  // Which layer stands for the element inside the shared context, and how high is it?
  function layer(el, chain, depth) {
    if (chain[depth]) return { element: chain[depth], level: takesZ(chain[depth]) ? parseInt(style(chain[depth]).zIndex) || 0 : 0 };
    for (let up = el; up && up !== chain[depth - 1]; up = up.parentElement) if (style(up).position !== "static") return { element: up, level: 0 };
    return { element: el, level: -0.5 };         // normal content lies under everything positioned
  }

  function cutter(el) {                          // a parent that cuts the element off, which looks the same
    const r = el.getBoundingClientRect();
    let position = style(el).position;
    for (let up = el.parentElement; up && up !== el.ownerDocument.body; up = up.parentElement) {
      if (position === "fixed") return null;
      const s = style(up);
      if (position === "absolute" && s.position === "static" && s.transform === "none") continue;
      const b = up.getBoundingClientRect();
      if (s.overflow !== "visible" && (r.right > b.right + 1 || r.bottom > b.bottom + 1 || r.left < b.left - 1 || r.top < b.top - 1)) return up;
      position = s.position;
    }
    return null;
  }

  const inTopLayer = (el) => { for (let up = el; up; up = up.parentElement) if (up.matches(":modal, :popover-open")) return up; return null; };

  function compare(top, below, doc = document) {
    [top, below] = [top, below].map((x) => (typeof x === "string" ? doc.querySelector(x) : x));
    if (!top || !below) throw new Error('Pass two elements or selectors: layerDoctor.compare(".menu", ".banner")');
    const problems = [], order = [];
    const add = (id, on, why, fix) => problems.push({ id, element: on, name: name(on), reason: why, fix });

    const cut = cutter(top);
    if (cut) add("cut", cut, `cuts ${name(top)} off with overflow: ${style(cut).overflow}. This is not a z-index problem`, "overflow: visible");

    const a = contexts(top), b = contexts(below), modal = inTopLayer(below);
    let depth = 0;
    while (a[depth] && a[depth] === b[depth]) depth++;

    if (modal && !modal.contains(top)) {
      add("top-layer", modal, "is an open dialog or popover. The browser keeps it above everything, whatever the z-index", "Put the other element inside it, or open that one as a popover too");
    } else if (!inTopLayer(top)) {
      const x = layer(top, a, depth), y = layer(below, b, depth);
      const after = Boolean(y.element.compareDocumentPosition(x.element) & 4);
      const wins = x.element === y.element ? Boolean(below.compareDocumentPosition(top) & 4) : x.level !== y.level ? x.level > y.level : after;
      order.push(...[{ ...x, for: top }, { ...y, for: below }].map((l) => ({ name: name(l.element), level: l.level === -0.5 ? "normal content" : l.level, holds: l.for !== l.element ? name(l.for) : null })));
      if (!wins) order.reverse();                // highest first

      if (!wins) {
        const el = x.element, z = style(top).zIndex, up = Math.max(Math.floor(y.level) + 1, 1);
        const css = (takesZ(el) ? "" : "position: relative; ") + `z-index: ${up}`;
        if (el !== top && reason(el)) {
          add("trapped", el, `holds ${name(top)} in a layer of its own (${reason(el)}). ${z === "auto" ? "Nothing inside it can" : `Even z-index: ${z} cannot`} rise above ${name(y.element)} from there`, css);
        } else if (z !== "auto" && !takesZ(top)) {
          add("static", top, `has z-index: ${z}, but z-index does nothing without a position`, parseInt(z) >= up ? "position: relative" : `position: relative; z-index: ${up}`);
        } else {
          add("lower", top, x.level === y.level ? `is on the same level as ${name(y.element)}, and the one that comes later in the HTML wins` : `is lower than ${name(y.element)}`, (takesZ(top) ? "" : "position: relative; ") + `z-index: ${up}`);
        }
      }
    }
    if (problems.length) console.table(problems.map(({ name, reason, fix }) => ({ element: name, reason, fix })));
    else console.log(`${name(top)} is above ${name(below)}.`);
    return { problems, order };
  }

  return { compare };
})();
