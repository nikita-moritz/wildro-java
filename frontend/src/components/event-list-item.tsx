import { Clock, Footprints, MapPin, Mountain, Navigation } from "lucide-react";
import Link from "next/link";

import { ACTIVITY_ICON, DIFFICULTY_STYLE } from "@/components/activity";
import { DateLeaf } from "@/components/date-leaf";
import { Highlighted } from "@/components/highlighted";
import { LogoMark } from "@/components/logo-mark";
import { PriceBadge } from "@/components/price-badge";
import { SaveButton } from "@/components/save-button";
import { CoverThumb } from "@/components/cover-thumb";
import { TestBadge } from "@/components/test-badge";
import { defaultCover } from "@/lib/covers";
import type { Dictionary } from "@/lib/dictionaries";
import type { EventCard } from "@/lib/events-api";
import { formatNumber, formatTimeSpan } from "@/lib/format";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { ActivityType, Difficulty } from "@/lib/vocabulary";

/**
 * What a card says around the event's own data. Strings only: the list is
 * rendered in the browser too, as it grows while scrolling, and the
 * dictionary's functions cannot cross into it.
 */
export interface EventCardText {
  activity: Record<ActivityType, string>;
  difficulty: Record<Difficulty, string>;
  price: { free: string; paid: string };
  organizer: string;
  /** Carries {km}. */
  kilometres: string;
  stockPhoto: string;
  stockPhotoShort: string;
  /** Which kind of event it is (SPEC.md §18.2): organised here, or found at a source. */
  ownBadge: string;
  sourceBadge: string;
  /** The "Test" badge and what it means. */
  testBadge: string;
  testHint: string;
  /** Joins a start and an end time: "11:00 bis 15:30". */
  until: string;
  /** The bookmark's label, before and after saving. */
  save: string;
  unsave: string;
}

export function eventCardText(t: Dictionary): EventCardText {
  return {
    activity: t.activity,
    difficulty: t.difficulty,
    price: t.price,
    organizer: t.event.organizer,
    kilometres: t.event.kilometres("{km}"),
    stockPhoto: t.event.stockPhoto,
    stockPhotoShort: t.event.stockPhotoShort,
    ownBadge: t.event.ownBadge,
    sourceBadge: t.event.sourceBadge,
    testBadge: t.testEntry.badge,
    testHint: t.testEntry.event,
    until: t.event.until,
    save: t.saved.save,
    unsave: t.saved.unsave,
  };
}

/** The state of one's own event when it is not simply published, as its card shows it. */
export interface EventState {
  label: string;
  unlisted: boolean;
}

/**
 * One event of the events list, as a row or as a tile (SPEC.md §0.3.2).
 *
 * The row has the photo on the left, then title, tags and the facts; the tile
 * puts the photo on top and keeps name, tags with the price, date and place.
 * There is no places bar (external events count no places) and the organiser
 * shows for everyone, as plain text from the source.
 *
 * Both are this one markup, switched by the `tiles:` CSS variant from the
 * attribute on <html> (lib/feed-view.ts), so changing the view re-renders
 * nothing and the server's HTML is right for either. The variant acts only
 * inside the events list (data-feed); elsewhere the card is always a row. The title is the link,
 * stretched over the card, so the card is one target and still one real link.
 */
export function EventListItem({
  event,
  locale,
  text,
  index,
  words = [],
  past = false,
  state,
}: {
  event: EventCard;
  locale: Locale;
  text: EventCardText;
  /** Position within its page, for the staggered fade-in. */
  index: number;
  /** Searched words to mark in name, place and organiser (SPEC.md §0.3.1). */
  words?: string[];
  /** Over already: the picture in black and white, to tell at a glance (owner's call, 2026-12-11). */
  past?: boolean;
  /**
   * One's own event that is not simply published (the "mine" tab): its state as a
   * badge. A draft or a suspended event has no public page (`unlisted`), so it
   * opens in the editor and cannot be saved.
   */
  state?: EventState;
}) {
  const ActivityIcon = ACTIVITY_ICON[event.activityType];

  return (
    <li
      className="fade-up group relative flex overflow-hidden rounded-xl border bg-card tiles:flex-col transition-all hover:border-primary/30 hover:bg-muted/30 focus-within:ring-2 focus-within:ring-ring/50"
      style={{ animationDelay: `${Math.min(index * 40, 300)}ms` }}
    >
      <Cover event={event} locale={locale} text={text} past={past} saveable={!state?.unlisted} />

      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4 tiles:p-3.5">
        <h3 className="mb-2.5 text-sm leading-snug font-semibold tiles:line-clamp-2">
          <Link
            href={state?.unlisted ? routes.editEvent(locale, event.slug) : routes.event(locale, event.slug)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            <Highlighted text={event.name} words={words} />
          </Link>
        </h3>

        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {state && (
            <span className="flex items-center rounded-full border border-foreground/20 bg-background px-2 py-0.5 text-[10px] font-semibold">
              {state.label}
            </span>
          )}
          {event.test && <TestBadge label={text.testBadge} hint={text.testHint} />}
          <span className="flex items-center gap-1 rounded-full border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            <ActivityIcon className="h-2.5 w-2.5" />
            {text.activity[event.activityType]}
          </span>
          {event.difficulty && (
            <span
              className={cn(
                "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                DIFFICULTY_STYLE[event.difficulty].chip,
              )}
            >
              <Mountain className="h-2.5 w-2.5" />
              {text.difficulty[event.difficulty]}
            </span>
          )}
          <PriceBadge amount={event.priceAmount} currency={event.priceCurrency} locale={locale} labels={text.price} />
        </div>

        <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 tiles:grid-cols-1">
          {/* The day is on the picture's calendar leaf; this line keeps the time, as beside the map. */}
          <Fact icon={Clock}>{formatTimeSpan(event.startsAt, event.endsAt, locale, text.until)}</Fact>
          {/* Two lines, then an ellipsis: a meeting point with its street is often longer than half a row. */}
          <Fact icon={MapPin} lines={2} title={event.placeName}>
            <Highlighted text={event.placeName} words={words} />
          </Fact>
          {event.distanceKm !== null && (
            <Fact icon={Navigation} className="tiles:hidden">
              {text.kilometres.replace("{km}", formatNumber(event.distanceKm, locale))}
            </Fact>
          )}
          <Fact icon={Footprints} wide className="tiles:hidden" title={event.organizer}>
            {text.organizer}:{" "}
            <span className="text-foreground/70">
              <Highlighted text={event.organizer} words={words} />
            </span>
            {" · "}
            <span className={event.kind === "OWN" ? "font-medium text-primary" : undefined}>
              {event.kind === "OWN" ? text.ownBadge : text.sourceBadge}
            </span>
          </Fact>
        </div>
      </div>
    </li>
  );
}

/**
 * The photo: a thumbnail on the left of a row, the top of a tile. Lazy, so the
 * rows further down load as they come near. Without a photo of its own an event shows its activity's stand-in, marked as
 * such, as on the event page.
 */
function Cover({
  event,
  locale,
  text,
  past,
  saveable,
}: {
  event: EventCard;
  locale: Locale;
  text: EventCardText;
  past: boolean;
  saveable: boolean;
}) {
  const standIn = event.coverImageUrl ? null : defaultCover(event.activityType);
  // Only the picture turns grey: the date leaf and the bookmark keep their colours.
  const image = cn("h-full w-full object-cover transition-transform duration-500 group-hover:scale-105", past && "grayscale");

  return (
    <div className="relative w-24 shrink-0 self-stretch overflow-hidden bg-muted sm:w-36 tiles:aspect-video tiles:w-full tiles:self-auto">
      {event.coverImageUrl ? (
        // A row's thumbnail is 6 or 9 rem wide; a tile up to a quarter of a wide screen or a phone's width.
        <CoverThumb
          url={event.coverImageUrl}
          credit={event.coverCredit}
          sizes="(min-width: 640px) 24rem, 50vw"
          className={image}
        />
      ) : standIn ? (
        <>
          {/* Already sized and compressed in the bucket; next/image would only re-encode it on this server. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={standIn.small}
            srcSet={standIn.srcSet}
            sizes="(min-width: 640px) 24rem, 50vw"
            width={standIn.width}
            height={standIn.height}
            alt=""
            loading="lazy"
            decoding="async"
            className={image}
          />
          <span
            title={text.stockPhoto}
            className="absolute bottom-1.5 left-1.5 rounded-md bg-background/85 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground backdrop-blur"
          >
            {text.stockPhotoShort}
          </span>
        </>
      ) : (
        <LogoMark
          className={cn("absolute -right-2 -bottom-4 h-24 w-24 tiles:h-32 tiles:w-32", past ? "bg-foreground/15" : "bg-primary/15")}
        />
      )}
      <DateLeaf iso={event.startsAt} locale={locale} className="absolute top-1.5 left-1.5 tiles:top-2.5 tiles:left-2.5" />
      {saveable && (
        <SaveButton
          slug={event.slug}
          locale={locale}
          labels={{ save: text.save, unsave: text.unsave }}
          variant="icon"
          className="absolute top-1.5 right-1.5 tiles:top-2.5 tiles:right-2.5"
        />
      )}
    </div>
  );
}

/**
 * A fact with its icon. The text is cut where the column ends, on one line or
 * after two; the cut sits on the flex item itself, because an inline element
 * ignores overflow and the text then ran past the card's edge.
 */
function Fact({
  icon: Icon,
  children,
  wide = false,
  lines = 1,
  title,
  className,
}: {
  icon: typeof Clock;
  children: React.ReactNode;
  wide?: boolean;
  lines?: 1 | 2;
  /** The whole text, shown on hover where it was cut. */
  title?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-start gap-1.5 text-xs text-muted-foreground", wide && "sm:col-span-2", className)}>
      <Icon className="mt-px h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
      <span title={title} className={cn("min-w-0", lines === 1 ? "truncate" : "line-clamp-2 wrap-break-word")}>
        {children}
      </span>
    </div>
  );
}
