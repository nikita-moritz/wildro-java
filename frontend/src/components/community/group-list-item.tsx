import { MapPin, Users } from "lucide-react";
import Link from "next/link";

import { ACTIVITY_ICON } from "@/components/activity";
import { CommunityLogo } from "@/components/community/community-logo";
import { TestBadge } from "@/components/test-badge";
import type { CommunitySummary } from "@/lib/communities";
import { formatCount, type CountForms } from "@/lib/format";
import type { Locale } from "@/lib/locales";
import { routes } from "@/lib/routes";
import type { ActivityType } from "@/lib/vocabulary";

export interface GroupCardText {
  activity: Record<ActivityType, string>;
  /** The dictionary's plural forms, each carrying {n}. */
  members: CountForms;
  testBadge: string;
  testHint: string;
  /** One's role, and a closed group, in one's own list. */
  role: Record<"OWNER" | "ADMIN" | "MEMBER", string>;
  closed: string;
}

/**
 * One group of the groups list, as a row or a tile (owner's call, 2026-12-11:
 * the groups work like the events). The logo, the name, the town, how many
 * members, and what the group does. One markup for both views, switched by the
 * `tiles:` variant inside the list (data-feed), as the event card is.
 */
export function GroupListItem({
  group,
  locale,
  text,
  index,
}: {
  group: CommunitySummary;
  locale: Locale;
  text: GroupCardText;
  index: number;
}) {
  return (
    <li
      className="fade-up group relative flex items-start gap-3 rounded-xl border bg-card p-4 transition-all hover:border-primary/30 hover:bg-muted/30 focus-within:ring-2 focus-within:ring-ring/50 tiles:flex-col"
      style={{ animationDelay: `${Math.min(index * 40, 300)}ms` }}
    >
      <CommunityLogo url={group.logoUrl} name={group.name} size={48} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 lang={group.locale} className="text-sm leading-snug font-semibold">
          <Link href={routes.community(locale, group.slug)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {group.name}
          </Link>
        </h3>
        {(group.role || group.status === "CLOSED" || group.test) && (
          <div className="flex flex-wrap gap-1.5">
            {group.role && (
              <span className="rounded-full border border-foreground/20 bg-background px-2 py-0.5 text-[10px] font-semibold">
                {text.role[group.role]}
              </span>
            )}
            {group.status === "CLOSED" && (
              <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{text.closed}</span>
            )}
            {group.test && <TestBadge label={text.testBadge} hint={text.testHint} />}
          </div>
        )}
        {group.activityTypes.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {group.activityTypes.map((type) => {
              const Icon = ACTIVITY_ICON[type];
              return (
                <span
                  key={type}
                  className="flex items-center gap-1 rounded-full border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  <Icon className="h-2.5 w-2.5" />
                  {text.activity[type]}
                </span>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
            <span className="truncate">{group.area}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
            {formatCount(text.members, group.memberCount, locale)}
          </span>
        </div>
      </div>
    </li>
  );
}
