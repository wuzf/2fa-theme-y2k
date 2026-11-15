import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (name) =>
  readFile(new URL(`../src/styles/${name}.css`, import.meta.url), "utf8");
const block = (css, selector) => {
  const at = css.indexOf(selector + " {");
  assert.notEqual(at, -1, selector);
  return css.slice(at, css.indexOf("}", at));
};

// happy-dom does not follow specificity and source order reliably here (see
// narrow-layout.test.js), so the rules are checked as written; the live check
// measured the heights.
test("compact gadgets put the next code beside a smaller code and lose air", async () => {
  const desktop = await read("desktop");
  const compact = '.y2k-theme[data-density="compact"]';
  assert.match(block(desktop, `${compact} .y2k-card`), /padding: 12px;/);
  // The title bar's negative margins follow the card's padding.
  assert.match(
    block(desktop, `${compact} .y2k-card .y2k-card-header`),
    /margin: -12px -12px 10px;/,
  );
  assert.match(block(desktop, `${compact} .y2k-codes`), /display: flex;/);
  assert.match(
    block(desktop, `${compact} .y2k-otp-next`),
    /margin-left: auto;/,
  );
  assert.match(
    block(desktop, `${compact} .y2k-copy-code`),
    /min-height: 44px;/,
  );
  // The caption leaves the screen but is still read out.
  const label = block(desktop, `${compact} .y2k-otp-label`);
  assert.match(label, /position: absolute;/);
  assert.doesNotMatch(label, /display: none/);
  // Compact comes after the title bar rule it narrows.
  assert.ok(
    desktop.indexOf(`${compact} .y2k-card .y2k-card-header`) >
      desktop.indexOf(".y2k-theme .y2k-card .y2k-card-header {"),
  );
  // Only the group spacing is left of the card-era compact rules.
  assert.deepEqual(
    [
      ...(await read("application")).matchAll(/data-density="compact"\][^{]*/g),
    ].map((match) => match[0].trim()),
    ['data-density="compact"] .y2k-group + .y2k-group'],
  );
});

test("on desktops the folders stay under the title bar while the accounts scroll", async () => {
  const desktop = await read("desktop");
  const media = desktop.indexOf("@media (min-width: 861px)");
  assert.notEqual(media, -1);
  const list = block(desktop.slice(media), ".y2k-theme .y2k-folder-list");
  assert.match(list, /position: sticky;/);
  assert.match(list, /top: var\(--y2k-explorer-top\);/);
  assert.match(list, /overflow-y: auto;/);
  assert.match(desktop, /--y2k-explorer-top: \d+px;/);
  // Phones keep the sideways strip (860px and below).
  assert.match(desktop, /@media \(max-width: 860px\)/);
});
