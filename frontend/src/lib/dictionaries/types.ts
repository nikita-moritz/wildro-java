import type { CountForms } from "@/lib/format";
import type { TipKey } from "@/lib/tip";
import type { ActivityType, Difficulty } from "@/lib/vocabulary";

/**
 * Every string the interface shows, in one shape. Each language file is typed
 * against it, so a string added in one language and forgotten in another is a
 * compile error, not a hole on a page. Event content (names, descriptions) is not
 * here: it comes from the event service, already in the page's language.
 *
 * The copy follows the working version of wildro, reworded only where it
 * promised what stage one does not have: accounts, joining, creating events,
 * communities, counted places.
 */
export interface Dictionary {
  site: {
    name: string;
    tagline: string;
    /** The site-wide default, and the home page's description. */
    description: string;
    /**
     * The home page's <title> without the brand: topic and region first, for
     * search (niki seo-check: at most 60 characters with " · wildro", keyword
     * in the first four words).
     */
    homeTitle: string;
  };
  nav: {
    map: string;
    events: string;
    home: string;
    language: string;
    menu: string;
    back: string;
    account: string;
    communities: string;
    /** The header's menu with the imprint, privacy and the terms. */
    legal: string;
    theme: { toggle: string; light: string; dark: string; system: string };
  };
  home: {
    kicker: string;
    title1: string;
    title2: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    organiseTitle: string;
    organiseSubtitle: string;
    organise: ReadonlyArray<{ title: string; description: string }>;
    organiseGroup: string;
    upcomingTitle: string;
    upcomingSubtitle: string;
    upcomingCta: string;
    featuresTitle: string;
    featuresSubtitle: string;
    features: ReadonlyArray<{ title: string; description: string }>;
    emptyTitle: string;
    emptySubtitle: string;
  };
  feed: {
    title: string;
    create: string;
    description: string;
    empty: string;
    filteredEmpty: string;
    search: { label: string; placeholder: string; clear: string };
    /** The list's <title> on page one, topic and region first; `title` is the visible heading. */
    metaTitle: string;
    pageTitle: (page: number) => string;
    /** Link to the page before, for whoever arrives on a later page. */
    previous: string;
    /** Link to the page after, shown only without JavaScript. */
    next: string;
    view: { label: string; list: string; tiles: string };
    loading: string;
    loadFailed: string;
    retry: string;
  };
  filters: {
    button: string;
    title: string;
    activity: string;
    difficulty: string;
    price: string;
    priceAny: string;
    /** "Meine Gruppen": shown to a signed-in member of at least one group. */
    groups: string;
    onlyMine: string;
    dates: string;
    dateFrom: string;
    dateTo: string;
    datePlaceholder: string;
    dateClear: string;
    distance: string;
    distanceMin: string;
    distanceMax: string;
    nearMe: string;
    nearMeHint: string;
    radius: string;
    locating: string;
    locationDenied: string;
    apply: string;
    reset: string;
    close: string;
    /** The map's quick chips (owner's call, 2026-12-10). {count}: types chosen in the full panel. */
    quick: { options: string; radius: string; someTypes: string; today: string; week: string; month: string; ownRange: string };
  };
  map: {
    title: string;
    description: string;
    emptyView: string;
    tooMany: (shown: number) => string;
    openEvent: string;
    /** Carries {count}: the text crosses into a client component, where a function cannot go. */
    inView: string;
    listLabel: string;
    search: string;
    noMatch: string;
    unavailable: string;
    noWebgl: string;
    noWebglLink: string;
    /** The buttons on the map (owner's call, 2026-12-10): zoom, the visitor's location, the layer. */
    controls: MapControlsText;
    consentTitle: string;
    consentBody: string;
    consentButton: string;
    consentPrivacyLink: string;
  };
  event: {
    back: string;
    description: string;
    type: string;
    startTime: string;
    until: string;
    where: string;
    organizer: string;
    distance: string;
    elevation: string;
    difficulty: string;
    openMap: string;
    eventLinks: string;
    communityLinks: string;
    stockPhoto: string;
    /** The same note on a tile's photo, where there is room for a word or two. */
    stockPhotoShort: string;
    photo: string;
    photoSource: string;
    photoPlace: string;
    sourceNotice: string;
    lastChecked: (date: string) => string;
    toSource: string;
    cancelled: string;
    past: string;
    upcomingInstead: string;
    ownBadge: string;
    sourceBadge: string;
    inOrganizerLanguage: string;
    organizerErased: string;
    kilometres: (value: string) => string;
    metres: (value: string) => string;
  };
  activity: Record<ActivityType, string>;
  difficulty: Record<Difficulty, string>;
  /** The badge on a card and a page, and the filter's choices. */
  price: { free: string; paid: string };
  /** A group or event that only tries the site out, marked by the operator (owner's call, 2026-12-02). */
  testEntry: { badge: string; event: string; community: string };
  /** The offer to add wildro to a phone's home screen. */
  install: { title: string; body: string; iosSteps: [string, string, string]; install: string; gotIt: string; close: string };
  footer: {
    legalNotice: string;
    privacy: string;
    terms: string;
    rights: string;
    builtBy: string;
    brand: string;
  };
  legal: {
    legalNoticeTitle: string;
    privacyTitle: string;
    /** Shown above the legal text in a language it is not written in; null in German. */
    germanOnly: string | null;
  };
  /** The brand page: logo, name, colours, type, use. */
  brand: {
    title: string;
    lead: string;
    logoTitle: string;
    logoLead: string;
    onLight: string;
    onDark: string;
    onGreen: string;
    downloadSvg: string;
    downloadIcon: string;
    nameTitle: string;
    nameText: string;
    colorsTitle: string;
    colorsLead: string;
    colors: Record<"--primary" | "--foreground" | "--muted-foreground" | "--border" | "--background", string>;
    copy: string;
    copied: string;
    typeTitle: string;
    typeLead: string;
    typeSample: string;
    rulesTitle: string;
    doTitle: string;
    dontTitle: string;
    do: readonly string[];
    dont: readonly string[];
    /** The link to the symbols page. */
    symbolsLink: string;
  };
  /** The tabs over the events (owner's call, 2026-12-11): all, one's own, saved; and the switch, ahead or over. */
  eventsNav: { label: string; all: string; mine: string; saved: string; when: string; upcoming: string; past: string };
  /** The groups list's tabs, order and role switch (owner's call, 2026-12-11: like the events). */
  groupsNav: {
    label: string;
    all: string;
    mine: string;
    create: string;
    sort: string;
    sortMembers: string;
    sortNew: string;
    sortName: string;
    role: string;
    roleAll: string;
    roleLead: string;
    roleMember: string;
    closed: string;
  };
  /** Saved events: the bookmark on a card and the event page, and the list of them. */
  saved: {
    title: string;
    empty: string;
    /** The bookmark's label while the event is not saved, and once it is. */
    save: string;
    unsave: string;
  };
  /** Events that are over, the most recent first. */
  archive: { title: string; lead: string; empty: string; previous: string; next: string };
  /** The symbols page (/brand/symbols): what every sign on the map and the cards means. */
  symbols: {
    title: string;
    lead: string;
    activitiesTitle: string;
    activitiesLead: string;
    activity: Record<ActivityType, string>;
    difficultyTitle: string;
    difficultyLead: string;
    difficulty: Record<Difficulty, string>;
    mapTitle: string;
    cluster: string;
    clusterText: string;
    location: string;
    locationText: string;
  };
  notFound: {
    title: string;
    body: string;
    back: string;
  };
  error: {
    title: string;
    body: string;
    retry: string;
  };
  auth: {
    signInTitle: string;
    signInLead: string;
    unavailable: string;
    accountTitle: string;
    displayName: string;
    displayNameHint: string;
    displayNameMissing: string;
    save: string;
    saved: string;
    invalidName: string;
    email: string;
    emailNote: string;
    roles: string;
    /** Roles that change something on the site, by their name in the user service. */
    roleNames: { moderator: string; superuser: string };
    signOut: string;
    sessionsTitle: string;
    sessionsLead: string;
    leaveTitle: string;
    leaveLead: string;
    failed: string;
  };
  own: {
    myEventsTitle: string;
    empty: string;
    statusDRAFT: string;
    statusPUBLISHED: string;
    statusCANCELLED: string;
    statusSUSPENDED: string;
    suspendedBecause: string;
    edit: string;
    editorNew: string;
    editorEdit: string;
    fieldLanguage: string;
    fieldLanguageHint: string;
    fieldName: string;
    fieldPlace: string;
    fieldDescription: string;
    fieldActivity: string;
    fieldDifficulty: string;
    difficultyNone: string;
    fieldStarts: string;
    fieldEnds: string;
    fieldTime: string;
    fieldLocation: string;
    fieldLocationHint: string;
    latitude: string;
    longitude: string;
    useMyLocation: string;
    pickOnMap: string;
    pickNoWebgl: string;
    fieldDistance: string;
    fieldElevation: string;
    fieldPrice: string;
    priceHint: string;
    fieldEventLinks: string;
    fieldCommunityLinks: string;
    linksHint: string;
    saveDraft: string;
    saveAndPublish: string;
    save: string;
    publish: string;
    cancelEvent: string;
    cancelConfirm: string;
    cancelYes: string;
    shareNow: string;
    sectionPast: string;
    sectionDrafts: string;
    sectionUpcoming: string;
    setupTitle: string;
    setupLead: string;
    saved: string;
    published: string;
    cancelledDone: string;
    termsTitle: string;
    termsNeeded: string;
    termsAccept: string;
    termsAccepted: string;
    termsRead: string;
    moderationLink: string;
    ownerLabel: string;
    ownerMe: string;
    viewPublic: string;
    back: string;
    errors: Record<"TERMS_REQUIRED" | "DISPLAY_NAME_REQUIRED" | "LIMIT_PER_DAY" | "LIMIT_UPCOMING" | "IN_THE_PAST" | "WRONG_STATE" | "NOT_YOURS" | "NOT_FOUND" | "INVALID" | "NO_FILE" | "TOO_LARGE" | "NOT_AN_IMAGE" | "UNAVAILABLE" | "GENERIC", string>;
    coverTitle: string;
    coverHint: string;
    coverStandIn: string;
    coverChoose: string;
    coverUpload: string;
    coverRemove: string;
    coverDone: string;
    coverOptional: string;
    duplicate: string;
    duplicateTitle: string;
    duplicateLead: string;
    coverKeep: string;
  };
  moderation: {
    title: string;
    lead: string;
    empty: string;
    reason: string;
    reportedAt: string;
    suspend: string;
    suspendReason: string;
    dismiss: string;
    reinstate: string;
    view: string;
    done: string;
    tabReports: string;
    tabCommunities: string;
    communitiesLead: string;
    communitiesEmpty: string;
    search: string;
    searchButton: string;
    suspendedBadge: string;
    communityReason: string;
    transferTo: string;
    transfer: string;
    transferHint: string;
    noAdmins: string;
    logoReason: string;
    logoRemove: string;
  };
  report: {
    open: string;
    title: string;
    openCommunity: string;
    titleCommunity: string;
    reason: string;
    details: string;
    send: string;
    sent: string;
    tooMany: string;
    failed: string;
    reasons: Record<"SPAM" | "MISLEADING" | "DANGEROUS" | "ILLEGAL" | "PERSONAL_DATA" | "OTHER", string>;
  };
  share: {
    share: string;
    copied: string;
    calendar: string;
    google: string;
    ics: string;
    title: string;
    close: string;
    viaPhone: string;
    copyLink: string;
    textFor: string;
    channels: Record<"whatsapp" | "telegram" | "facebook" | "instagram", string>;
    editHint: string;
    open: Record<"whatsapp" | "telegram" | "facebook", string>;
    imagePost: string;
    imageStory: string;
    shareImage: string;
    download: string;
    instagramHint: string;
    poster: string;
    print: string;
    posterHint: string;
    copyText: string;
    textCopied: string;
    facebookHint: string;
    more: string;
    /** Before each fact in a shared text, instead of symbols. */
    labels: { date: string; start: string; type: string; area: string };
    groupTitle: string;
    groupMore: string;
    /** Above a group's next outings, in its text and its picture. */
    upcomingHeading: string;
    subscribe: string;
    subscribeHint: string;
    subscribeApple: string;
    copyFeed: string;
  };
  community: {
    listTitle: string;
    listLead: string;
    listEmpty: string;
    search: { label: string; placeholder: string; clear: string };
    searchEmpty: string;
    members: CountForms;
    area: string;
    closed: string;
    upcoming: string;
    noUpcoming: string;
    links: string;
    join: string;
    leave: string;
    joined: string;
    manage: string;
    signInToJoin: string;
    membersTitle: string;
    membersOnly: string;
    roleOWNER: string;
    roleADMIN: string;
    roleMEMBER: string;
    makeAdmin: string;
    makeMember: string;
    remove: string;
    removeConfirm: string;
    removeYes: string;
    transferConfirm: string;
    transferYes: string;
    closeQuestion: string;
    closeYes: string;
    newEventHere: string;
    eventsTitle: string;
    eventsEmpty: string;
    transfer: string;
    transferHint: string;
    close: string;
    closeConfirm: string;
    myTitle: string;
    myLead: string;
    myEmpty: string;
    newCommunity: string;
    /** What a group does and where it is based (owner's call, 2026-12-11): optional, for the list's filters. */
    fieldActivities: string;
    activitiesHint: string;
    fieldPlace: string;
    placeHint: string;
    placeClear: string;
    editorNew: string;
    editorEdit: string;
    fieldName: string;
    fieldDescription: string;
    fieldArea: string;
    fieldLanguage: string;
    fieldLinks: string;
    linksHint: string;
    create: string;
    save: string;
    saved: string;
    done: string;
    back: string;
    errors: Record<"NOT_FOUND" | "FORBIDDEN" | "TERMS_REQUIRED" | "DISPLAY_NAME_REQUIRED" | "LIMIT_OWNED" | "INVALID" | "WRONG_STATE" | "OWNER_CANNOT_LEAVE" | "TARGET_NOT_ADMIN" | "NO_FILE" | "TOO_LARGE" | "NOT_AN_IMAGE" | "UNAVAILABLE" | "GENERIC", string>;
    logoTitle: string;
    logoHint: string;
    logoChoose: string;
    logoUpload: string;
    logoRemove: string;
  };
  /** What a button with words does, shown on hover (lib/tip.ts). */
  tips: Record<TipKey, string>;
}

/** Mapbox reads these as its own labels; the layer names name the layer the button switches to. */
export interface MapControlsText {
  zoomIn: string;
  zoomOut: string;
  locate: string;
  locateUnavailable: string;
  /** The layer button's name; the three below name the layers. */
  layers: string;
  standard: string;
  satellite: string;
  relief: string;
}
