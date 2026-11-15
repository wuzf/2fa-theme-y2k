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
  mock.state.host.installAvailable = true;
  configure(mock);
  mock.emit();
  const app = mount({ root, sdk: mock.sdk, appearance: { settings: {} } });
  t.after(async () => {
    app.unmount();
    await window.happyDOM.abort();
  });
  const ids = (list) =>
    [...list.children].map((node) => node.dataset.value || node.dataset.action);
  // Section names and the entries of each section, in page order.
  const menu = () =>
    [...root.querySelectorAll(".y2k-management-group")].map((group) => [
      group.querySelector(".y2k-group-toggle").textContent,
      ids(group.querySelector(".y2k-management-list")),
    ]);
  const bar = () => root.querySelector(".y2k-start-bar");
  const labels = () =>
    [
      ...root.querySelectorAll(
        ".y2k-management-list > *, .y2k-start-bar > *, .y2k-about-item",
      ),
    ].map((node) => (node.querySelector("span") || node).textContent);
  return { root, mock, menu, bar, ids, labels };
}

test("the menu reads like a Start menu: pinned, programs, control panel", (t) => {
  const { menu, labels } = fixture(t);
  assert.deepEqual(menu(), [
    ["Pinned", ["scan-import", "account-add"]],
    ["Programs", ["import", "export", "backup", "tools", "quick-otp"]],
    [
      "Control Panel",
      [
        "scheme",
        "settings:security",
        "settings:sync",
        "settings:preferences",
        "settings:custom-code",
        "appearance",
        "settings:about",
      ],
    ],
  ]);
  const names = labels();
  assert.equal(new Set(names).size, names.length, names.join(" | "));
});

test("the section names follow the Start menu in Chinese too", (t) => {
  const { menu } = fixture(t, (mock) => {
    mock.state.preferences.resolvedLanguage = "zh-CN";
  });
  assert.deepEqual(
    menu().map(([name]) => name),
    ["常用", "程序", "控制面板"],
  );
});

test("the extension, installing and signing out sit in a bar under the 2FA block", (t) => {
  const { root, bar, ids } = fixture(t);
  const node = bar();
  assert.ok(node, "the menu has a bottom bar");
  const page = root.querySelector(".y2k-subpage");
  assert.equal(page.lastElementChild, node);
  assert.equal(
    node.previousElementSibling,
    root.querySelector(".y2k-management-groups"),
  );
  assert.equal(
    root.querySelector(".y2k-management-groups").lastElementChild,
    root.querySelector(".y2k-about"),
  );
  assert.deepEqual(ids(node), ["extension", "pwa-install", "logout"]);
  assert.equal(node.getAttribute("role"), "group");
  assert.equal(node.getAttribute("aria-label"), "App");
  assert.equal(
    root.querySelectorAll('[data-action="host"][data-value="extension"]')
      .length,
    1,
  );
});

test("signing in closes the menu when signed out", (t) => {
  const { bar, ids } = fixture(t, (mock) => {
    mock.state.session.state = "logged-out";
  });
  assert.deepEqual(ids(bar()), ["extension", "pwa-install", "login"]);
});

test("actions the theme does not know yet still appear in the nearest section", (t) => {
  const { menu, bar, ids } = fixture(t, (mock) => {
    const listActions = mock.sdk.host.listActions;
    const extra = (actionId) => ({
      actionId,
      labelKey: actionId,
      requires: null,
      enabled: true,
      reason: null,
      request: { kind: "future" },
    });
    mock.sdk.host.listActions = () => [
      ...listActions(),
      extra("settings:future"),
      extra("future-global"),
    ];
  });
  const sections = Object.fromEntries(menu());
  // About stays right under the theme settings, signing out stays last.
  assert.deepEqual(sections["Control Panel"].slice(-3), [
    "settings:future",
    "appearance",
    "settings:about",
  ]);
  assert.equal(sections.Programs.at(-1), "future-global");
  assert.deepEqual(ids(bar()), ["extension", "pwa-install", "logout"]);
});
