import { ICONS } from "./icons.js";

// Text always goes in as text, never as HTML: station names come from an outside service.
export function el(tag, { class: className, on = {}, ...attributes } = {}, ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  for (const [name, value] of Object.entries(attributes)) {
    if (value === true) element.setAttribute(name, "");
    else if (value !== false && value !== null) element.setAttribute(name, value);
  }
  for (const [event, listener] of Object.entries(on)) element.addEventListener(event, listener);
  element.append(
    ...children.filter((child) => child !== null && child !== undefined && child !== false),
  );
  return element;
}

export function icon(name) {
  const holder = el("span", { class: "icon", "aria-hidden": "true" });
  holder.innerHTML = ICONS[name];
  return holder;
}

const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

export const verdictClass = (verdict) => verdict.toLowerCase().replace("_", "-");
export const verdictIcon = (verdict) => icon(`verdict-${verdictClass(verdict)}`);
export const factorIcon = (factor) => icon(`factor-${kebab(factor)}`);
