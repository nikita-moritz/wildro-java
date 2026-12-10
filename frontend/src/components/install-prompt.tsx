"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";

import { getServerTrail, getTrail, subscribeTrail } from "@/lib/navigation-trail";

// Chrome's install event; not in the DOM typings yet.
type InstallEvent = Event & { prompt: () => Promise<void> };

export interface InstallText {
  title: string;
  body: string;
  /** Opens the iPhone's steps. */
  how: string;
  iosSteps: [string, string, string];
  install: string;
  close: string;
}

/** The first page a visitor lands on and the next one stay free of the hint. */
const FROM_PAGE = 3;

/** Closed until the next full load: the layout is mounted anew when the language changes. */
let closedThisLoad = false;

/** A phone's browser, not the installed app; null where there is nothing to offer. */
function device(): "ios" | "phone" | null {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone;
  if (standalone || !window.matchMedia("(max-width: 768px)").matches) {
    return null;
  }
  // Every iOS browser: Safari, and since iOS 16.4 Chrome, Edge and Firefox add to the home screen too.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : "phone";
}

const never = () => () => {};

type Props = { t: InstallText; icon: string };

/**
 * "Add to home screen" on phones (app/manifest.ts makes the site installable).
 * Android and Chrome hand over their install event, so the button opens the
 * system dialog. iOS has no such API, and a share sheet opened by the page lacks
 * "Add to Home Screen" (only the browser's own one has it), so an iPhone gets
 * the steps, numbered, and no button that pretends to install.
 *
 * It waits until the visitor has opened a few pages of the site, sits in the
 * page's flow so it covers no button, and once closed stays away until the next
 * full load. Nothing is written to the device: the privacy policy lists all that is.
 */
export function InstallPrompt(props: Props) {
  return (
    <Suspense fallback={null}>
      <Hint {...props} />
    </Suspense>
  );
}

function Hint({ t, icon }: Props) {
  const pathname = usePathname();
  const { pages } = useSyncExternalStore(subscribeTrail, getTrail, getServerTrail);
  const kind = useSyncExternalStore(never, device, () => null);
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [closed, setClosed] = useState(closedThisLoad);

  useEffect(() => {
    if (!device()) {
      return;
    }
    // Held back from the start, or the browser shows its own bar over the first page.
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  // The map fills the screen under the header: there is no flow to sit in.
  const onMap = pathname.split("/")[2] === "map";
  if (closed || onMap || pages < FROM_PAGE || !(kind === "ios" || (kind === "phone" && event))) {
    return null;
  }

  const close = () => {
    closedThisLoad = true;
    setClosed(true);
  };
  const install = async () => {
    await event?.prompt();
    close();
  };

  return (
    // Above the events page's sticky band (z-40), which reaches up over what precedes it.
    <section aria-label={t.title} className="relative z-45 mx-3 mb-1 rounded-2xl border bg-card p-3 shadow-sm print:hidden">
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t.title}</p>
          {kind === "ios" ? (
            <details className="text-sm text-muted-foreground">
              <summary className="flex min-h-11 w-fit cursor-pointer items-center font-medium text-primary underline underline-offset-2">
                {t.how}
              </summary>
              <ol className="flex list-decimal flex-col gap-1 pl-4">
                {t.iosSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </details>
          ) : (
            <>
              <p className="mt-0.5 text-sm text-muted-foreground">{t.body}</p>
              <button
                type="button"
                onClick={() => void install()}
                className="mt-2 min-h-11 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {t.install}
              </button>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t.close}
          className="-mt-1 -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </section>
  );
}
