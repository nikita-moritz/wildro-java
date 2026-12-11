"use client";

import { useEffect } from "react";

import type { TipKey } from "@/lib/tip";

/**
 * One mechanism for every button on every page: a short hint on hover (and on
 * keyboard focus), a wave on press. It listens on the document, so no button
 * has to opt in; `data-tip` names what a button with words does (lib/tip.ts),
 * `data-hint` sets a hint outright, `data-press` adds a link that acts like a
 * button (tabs, segments, the header's sections), `data-no-hint` keeps one quiet.
 */

const PRESSABLE = [
  "button",
  '[role="button"]',
  '[role="tab"]',
  '[role="switch"]',
  '[role="menuitem"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[data-slot="button"]',
  "summary",
  "[data-press]",
  "[data-hint]",
  "[data-tip]",
  'input[type="submit"]',
  'input[type="button"]',
].join(",");

/** Long enough not to flash while the mouse passes over, short enough to feel like an answer. */
const HINT_DELAY_MS = 450;
const GAP = 8;

const HINT_CLASS =
  "pointer-events-none fixed top-0 left-0 z-[9999] max-w-64 rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background shadow-md transition-opacity duration-150";

function pressable(node: EventTarget | null): HTMLElement | null {
  return node instanceof Element ? node.closest<HTMLElement>(PRESSABLE) : null;
}

function within(element: HTMLElement, x: number, y: number): boolean {
  const box = element.getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

function disabled(element: HTMLElement): boolean {
  return element.matches(':disabled, [aria-disabled="true"]');
}

/** Whether any of the element's words can be seen: a screen-reader-only label is a 1px box. */
function hasVisibleText(element: HTMLElement): boolean {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) {
      continue;
    }
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (box.width > 1 && box.height > 1) {
      return true;
    }
  }
  return false;
}

function labelledBy(element: HTMLElement): string | null {
  const ids = element.getAttribute("aria-labelledby");
  if (!ids) {
    return null;
  }
  const text = ids
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
    .filter(Boolean)
    .join(" ");
  return text || null;
}

/**
 * What to say about a button: its own hint, what its tip says it does
 * (lib/tip.ts), or its label; else its hidden words when it shows only an icon,
 * else its full text when that text is cut off.
 */
function hintOf(element: HTMLElement, tips: Record<string, string>): string | null {
  if (element.hasAttribute("data-no-hint")) {
    return null;
  }
  const tipped = element.dataset.tip ? tips[element.dataset.tip] : undefined;
  const own =
    element.dataset.hint ?? tipped ?? element.getAttribute("aria-label") ?? labelledBy(element) ?? element.dataset.pressTitle ?? null;
  if (own?.trim()) {
    return own.trim();
  }
  const words = element.textContent?.replace(/\s+/g, " ").trim() ?? "";
  if (!words) {
    return null;
  }
  if (!hasVisibleText(element)) {
    return words;
  }
  return element.scrollWidth > element.clientWidth + 1 ? words : null;
}

function wave(element: HTMLElement, x: number, y: number) {
  const box = element.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) {
    return;
  }
  const style = getComputedStyle(element);
  // A layer over the button, not inside it: no button's layout or overflow is touched.
  const layer = document.createElement("span");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    borderRadius: style.borderRadius,
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "9998",
    color: style.color,
  });
  const radius = Math.hypot(Math.max(x - box.left, box.right - x), Math.max(y - box.top, box.bottom - y));
  const circle = document.createElement("span");
  circle.className = "press-wave";
  Object.assign(circle.style, {
    left: `${x - box.left - radius}px`,
    top: `${y - box.top - radius}px`,
    width: `${radius * 2}px`,
    height: `${radius * 2}px`,
  });
  layer.append(circle);
  document.body.append(layer);
  circle.addEventListener("animationend", () => layer.remove(), { once: true });
  // In case the animation never runs (reduced motion, a hidden tab).
  window.setTimeout(() => layer.remove(), 1000);
}

export function PressFeedback({ tips }: { tips: Record<TipKey, string> }) {
  useEffect(() => {
    const hint = document.createElement("div");
    hint.setAttribute("role", "tooltip");
    hint.className = HINT_CLASS;
    hint.style.opacity = "0";
    hint.style.visibility = "hidden";
    document.body.append(hint);

    let current: HTMLElement | null = null;
    let timer: number | undefined;
    // Pressed once, a button has said enough: quiet until the pointer leaves it.
    let pressed: HTMLElement | null = null;

    const place = (element: HTMLElement) => {
      const box = element.getBoundingClientRect();
      const width = hint.offsetWidth;
      const height = hint.offsetHeight;
      const left = Math.min(Math.max(GAP, box.left + box.width / 2 - width / 2), window.innerWidth - width - GAP);
      const above = box.top - height - GAP;
      const top = above >= GAP ? above : box.bottom + GAP;
      hint.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    };

    const hide = () => {
      window.clearTimeout(timer);
      hint.style.opacity = "0";
      hint.style.visibility = "hidden";
      if (current) {
        // The native title comes back once the pointer has gone, for anything else that reads it.
        if (current.dataset.pressTitle !== undefined) {
          current.setAttribute("title", current.dataset.pressTitle);
          delete current.dataset.pressTitle;
        }
      }
      current = null;
    };

    const show = (element: HTMLElement) => {
      hide();
      // The browser's own title tooltip would show twice: it waits aside while ours is up.
      const title = element.getAttribute("title");
      if (title) {
        element.dataset.pressTitle = title;
        element.removeAttribute("title");
      }
      current = element;
      timer = window.setTimeout(() => {
        if (current !== element || !element.isConnected || element.getAttribute("aria-expanded") === "true") {
          return;
        }
        const text = hintOf(element, tips);
        if (!text) {
          return;
        }
        hint.textContent = text;
        hint.style.visibility = "visible";
        place(element);
        hint.style.opacity = "1";
      }, HINT_DELAY_MS);
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        return;
      }
      const element = pressable(event.target);
      if (element && element !== current && element !== pressed && !disabled(element)) {
        show(element);
      }
    };
    const onOut = (event: PointerEvent) => {
      // A page transition lays its picture over the button and the pointer seems to leave; only leaving its box counts.
      if (pressed && !within(pressed, event.clientX, event.clientY)) {
        pressed = null;
      }
      if (current && !(event.relatedTarget instanceof Node && current.contains(event.relatedTarget))) {
        hide();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const element = pressable(event.target);
      if (element && element.matches(":focus-visible") && !disabled(element)) {
        show(element);
      }
    };
    const onFocusOut = (event: FocusEvent) => {
      if (current && pressable(event.target) === current) {
        hide();
      }
    };
    const onDown = (event: PointerEvent) => {
      hide();
      if (event.button !== 0) {
        return;
      }
      const element = pressable(event.target);
      pressed = element;
      if (element && !disabled(element)) {
        wave(element, event.clientX, event.clientY);
      }
    };
    /** A press from the keyboard (detail 0) waves from the middle. */
    const onClick = (event: MouseEvent) => {
      if (event.detail !== 0) {
        return;
      }
      const element = pressable(event.target);
      if (element && !disabled(element)) {
        const box = element.getBoundingClientRect();
        wave(element, box.left + box.width / 2, box.top + box.height / 2);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        hide();
      }
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("blur", hide);
    return () => {
      hide();
      hint.remove();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("blur", hide);
    };
  }, [tips]);
  return null;
}
