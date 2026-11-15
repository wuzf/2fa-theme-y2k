import { test } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { mount } from "../src/theme.js";
import { createSyntheticSdk } from "../dev/synthetic-sdk.js";

function fixture(t, configure = () => {}) {
  const window = new Window({ url: "https://y2k.test/" });
  const root = window.document.createElement("div");
  window.document.body.append(root);
  const mock = createSyntheticSdk();
  configure(mock);
  mock.emit();
  const app = mount({ root, sdk: mock.sdk, appearance: { settings: {} } });
  t.after(async () => {
    app.unmount();
    await window.happyDOM.abort();
  });
  return { root, mock };
}
const about = (root) => root.querySelector(".y2k-subpage .y2k-about");

// The official footer is replaced by the theme; the theme carries what it
// showed. The taskbar covers the bottom of the screen, so it sits in the menu.
test("the menu ends with an About section holding the version and the project links", (t) => {
  const { root, mock } = fixture(t);
  const section = about(root);
  assert.ok(section, "the menu has an About section");
  assert.equal(
    section,
    root.querySelector(".y2k-management-groups").lastElementChild,
  );
  assert.equal(root.querySelector(".y2k-footer [class*='about']"), null);
  root.querySelector('[data-action="route"][data-value="more"]').click();
  assert.equal(section.closest("[hidden]"), null);
  assert.equal(section.querySelector(".y2k-about-title").textContent, "2FA");
  assert.equal(
    section.getAttribute("aria-labelledby"),
    section.querySelector(".y2k-about-title").id,
  );
  assert.equal(
    section.querySelector(".y2k-about-version").textContent,
    "v1.13.1",
  );
  assert.equal(section.querySelector(".y2k-about-update").hidden, true);
  const links = [...section.querySelectorAll(".y2k-about-item")];
  assert.ok(links.every((link) => link.tagName === "A"));
  assert.deepEqual(
    links.map((link) => [link.textContent, link.getAttribute("href")]),
    [
      ["Documentation", "https://github.com/wuzf/2fa/blob/main/README.md"],
      ["Report an issue", "https://github.com/wuzf/2fa/issues"],
      ["Source code", "https://github.com/wuzf/2fa"],
    ],
  );
  for (const link of links) {
    assert.equal(link.target, "_blank");
    assert.equal(link.rel, "noopener noreferrer");
  }
  // The browser extension is listed once, in the bottom bar, not in About.
  assert.equal(section.querySelector('[data-value="extension"]'), null);
  const extension = root.querySelector(
    '.y2k-feature[data-action="host"][data-value="extension"]',
  );
  assert.ok(extension.parentElement === root.querySelector(".y2k-start-bar"));
  assert.equal(
    root.querySelectorAll('[data-action="host"][data-value="extension"]')
      .length,
    1,
  );
  // The host's About page stays a settings entry.
  assert.ok(
    root
      .querySelector('.y2k-feature[data-value="settings:about"]')
      .closest(".y2k-management-group") ===
      root
        .querySelector(
          '[data-action="management-group"][data-value="settings"]',
        )
        .closest(".y2k-management-group"),
  );
});

test("a newer release shows a link to it, and goes when there is none", (t) => {
  const { root, mock } = fixture(t);
  mock.state.host.about = {
    ...mock.state.host.about,
    latestVersion: "1.14.0",
    upToDate: false,
  };
  mock.emit();
  const update = about(root).querySelector(".y2k-about-update");
  assert.equal(update.hidden, false);
  assert.equal(update.textContent, "🆕 New version available: v1.14.0");
  assert.equal(
    update.getAttribute("href"),
    "https://github.com/wuzf/2fa/releases/latest",
  );
  assert.equal(update.target, "_blank");
  assert.equal(update.rel, "noopener noreferrer");
  mock.state.host.about = { ...mock.state.host.about, latestVersion: null };
  mock.emit();
  assert.equal(update.hidden, true);
});

test("a missing link leaves only the links that exist", (t) => {
  const { root, mock } = fixture(t);
  const { feedback: _feedback, ...links } = mock.state.host.about.links;
  mock.state.host.about = { ...mock.state.host.about, links };
  mock.emit();
  assert.deepEqual(
    [...about(root).querySelectorAll(".y2k-about-item")]
      .filter((item) => !item.hidden)
      .map((item) => item.textContent),
    ["Documentation", "Source code"],
  );
});

test("a host without version data shows no About section", (t) => {
  const { root } = fixture(t, (mock) => {
    delete mock.state.host.about;
  });
  assert.equal(about(root).hidden, true);
});
