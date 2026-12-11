"use client";

import { useEffect, useRef, useState } from "react";

/** How long the pointer may be off both the button and the list before the list closes. */
const CLOSE_MS = 180;

/**
 * A header menu that opens under a resting mouse while a press on its button
 * steps to the next choice (owner's call, 2026-12-10: language and theme).
 *
 * Spread `trigger` on a radix DropdownMenuTrigger and `content` on its
 * DropdownMenuContent, and pass `open` and `onOpenChange` to the DropdownMenu.
 * A press (mouse, finger, Enter or Space) calls `step` and never toggles the
 * list; ArrowDown still opens it from the keyboard. A list opened by the mouse
 * leaves the focus where it was, so hovering never pulls it out of a text box.
 * Without `step` a press opens the list (the legal menu: nothing to step through).
 */
export function useHoverMenu(step?: () => void) {
  const [open, setOpen] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const byHover = useRef(false);
  const press =
    step ??
    (() => {
      clearTimeout(closing.current);
      byHover.current = false;
      setOpen(true);
    });

  useEffect(() => () => clearTimeout(closing.current), []);

  function enter(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") {
      return;
    }
    clearTimeout(closing.current);
    if (!open) {
      byHover.current = true;
      setOpen(true);
    }
  }

  function leave(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") {
      return;
    }
    clearTimeout(closing.current);
    closing.current = setTimeout(() => setOpen(false), CLOSE_MS);
  }

  return {
    open,
    onOpenChange(next: boolean) {
      clearTimeout(closing.current);
      byHover.current = false;
      setOpen(next);
    },
    trigger: {
      onPointerEnter: enter,
      onPointerLeave: leave,
      // Stops radix toggling the list on press; the click below steps instead.
      onPointerDown: (event: React.PointerEvent) => event.preventDefault(),
      onClick: press,
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          press();
        }
      },
    },
    content: {
      onPointerEnter: enter,
      onPointerLeave: leave,
      onOpenAutoFocus: (event: Event) => {
        if (byHover.current) {
          event.preventDefault();
        }
      },
    },
  };
}
