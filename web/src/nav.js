import { el, icon } from "./dom.js";

const PAGES = [
  { href: "./", name: "Now", icon: "nav-now" },
  { href: "calendar.html", name: "Calendar", icon: "nav-calendar" },
  { href: "settings.html", name: "Settings", icon: "nav-settings" },
];

export function renderNav(current) {
  const links = PAGES.map(({ href, name, icon: iconName }) =>
    el(
      "a",
      { href, class: "nav-link type-label", "aria-current": name === current ? "page" : null },
      icon(iconName),
      name,
    ),
  );
  document
    .querySelector("#nav")
    .replaceChildren(
      el(
        "div",
        { class: "nav-inner" },
        el("span", { class: "nav-brand type-brand" }, "LapCast"),
        ...links,
      ),
    );
}
