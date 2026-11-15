import { test } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { readFile } from "node:fs/promises";
import { mount } from "../src/theme.js";
import { createSyntheticSdk } from "../dev/synthetic-sdk.js";

// happy-dom's computed style does not follow specificity and source order
// inside media queries, so these tests resolve the cascade themselves from
// the stylesheets in build order.
const sheets = ["tokens", "components", "application", "desktop"];

async function fixture(t, { width, scheme }) {
  const window = new Window({ url: "https://y2k.test/" });
  window.happyDOM.setViewport({ width, height: 844 });
  const root = window.document.createElement("div");
  window.document.body.append(root);
  const mock = createSyntheticSdk();
  mock.state.preferences.resolvedTheme = scheme;
  mock.emit();
  const app = mount({ root, sdk: mock.sdk, appearance: { settings: {} } });
  t.after(async () => {
    app.unmount();
    await window.happyDOM.abort();
  });
  const rules = [];
  for (const name of sheets) {
    const sheet = new window.CSSStyleSheet();
    sheet.replaceSync(
      await readFile(
        new URL(`../src/styles/${name}.css`, import.meta.url),
        "utf8",
      ),
    );
    collect(window, sheet.cssRules, rules);
  }
  return { window, root, rules };
}

function collect(window, list, rules) {
  for (const rule of list) {
    if (rule.selectorText !== undefined) rules.push(rule);
    else if (rule.media && rule.cssRules) {
      if (window.matchMedia(rule.media.mediaText).matches)
        collect(window, rule.cssRules, rules);
    }
  }
}

function splitList(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (char === "," && depth === 0) {
      parts.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts;
}

function specificity(selector) {
  let ids = 0;
  let classes = 0;
  let types = 0;
  let rest = selector.replace(/::[\w-]+(\([^)]*\))?/g, () => {
    types++;
    return "";
  });
  rest = rest.replace(
    /:(not|is|has)\(((?:[^()]|\([^()]*\))*)\)/g,
    (_, _name, inner) => {
      const best = splitList(inner)
        .map(specificity)
        .sort((a, b) => compare(b, a))[0];
      ids += best[0];
      classes += best[1];
      types += best[2];
      return "";
    },
  );
  rest = rest.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, "");
  rest = rest.replace(/\[[^\]]*\]/g, () => {
    classes++;
    return "";
  });
  ids += (rest.match(/#[\w-]+/g) || []).length;
  classes += (rest.match(/\.[\w-]+|:[\w-]+/g) || []).length;
  types += (rest.replace(/[.#:][\w-]+/g, "").match(/[a-z][\w-]*/gi) || [])
    .length;
  return [ids, classes, types];
}

function compare(a, b) {
  for (let index = 0; index < 3; index++)
    if (a[index] !== b[index]) return a[index] - b[index];
  return 0;
}

function cascaded(element, rules, property) {
  let winner = null;
  rules.forEach((rule, order) => {
    const value = rule.style.getPropertyValue(property);
    if (!value) return;
    for (const selector of splitList(rule.selectorText)) {
      if (!element.matches(selector)) continue;
      const candidate = { value, weight: specificity(selector), order };
      if (
        !winner ||
        compare(candidate.weight, winner.weight) > 0 ||
        (compare(candidate.weight, winner.weight) === 0 &&
          candidate.order >= winner.order)
      )
        winner = candidate;
    }
  });
  return winner?.value ?? "";
}

function resolve(value, element, rules) {
  return value.replace(/var\((--[\w-]+)\)/g, (_, name) => {
    for (let node = element; node; node = node.parentElement) {
      const found = cascaded(node, rules, name);
      if (found) return resolve(found, node, rules);
    }
    throw new Error(`unresolved ${name}`);
  });
}

function luminance(hex) {
  const value = parseInt(hex.slice(1, 7), 16);
  return [value >> 16, (value >> 8) & 255, value & 255]
    .map((channel) => {
      const c = channel / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    })
    .reduce((sum, c, index) => sum + c * [0.2126, 0.7152, 0.0722][index], 0);
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const colors = (value) => value.match(/#[0-9a-f]{6}\b/gi) || [];

for (const scheme of ["light", "dark"])
  for (const width of [390, 1280])
    test(`selected service folder is a blue highlight with readable text (${scheme}, ${width}px)`, async (t) => {
      const h = await fixture(t, { width, scheme });
      const folder = h.root.querySelector('.y2k-folder[aria-pressed="true"]');
      assert.ok(folder, "the all-services folder is selected");
      assert.equal(
        h.root.querySelector(".y2k-theme").dataset.colorScheme,
        scheme,
      );
      const background = resolve(
        cascaded(folder, h.rules, "background"),
        folder,
        h.rules,
      );
      assert.match(background, /linear-gradient/, "uses the select gradient");
      const select = resolve("var(--y2k-select)", folder, h.rules);
      assert.equal(background, select);
      const text = resolve(cascaded(folder, h.rules, "color"), folder, h.rules);
      assert.equal(text, "#ffffff");
      for (const stop of colors(background))
        assert.ok(
          contrast(text, stop) >= 4.5,
          `${text} on ${stop} is ${contrast(text, stop).toFixed(2)}:1`,
        );
      const count = folder.querySelector(".y2k-folder-count");
      const countText = resolve(
        cascaded(count, h.rules, "color"),
        count,
        h.rules,
      );
      assert.equal(countText, "#ffffff");
      const countFill = cascaded(count, h.rules, "background");
      assert.match(
        countFill,
        /^#000000[0-9a-f]{2}$/i,
        "the count pill darkens the highlight instead of lightening it",
      );
    });

test("narrow toolbar keeps the view button beside the search field", async (t) => {
  const h = await fixture(t, { width: 390, scheme: "light" });
  const search = h.root.querySelector(".y2k-search");
  const toggle = h.root.querySelector('[data-action="display"]');
  const panel = h.root.querySelector(".y2k-display-panel");
  assert.equal(cascaded(search, h.rules, "grid-column"), "1");
  assert.equal(cascaded(toggle, h.rules, "grid-column"), "2");
  assert.equal(cascaded(toggle, h.rules, "grid-row"), "1");
  assert.equal(cascaded(panel, h.rules, "grid-column"), "1/-1");
});
