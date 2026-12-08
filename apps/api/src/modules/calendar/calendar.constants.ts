export const EVENT_KINDS = ['MEETING', 'PERSONAL', 'FOCUS', 'TRAVEL', 'HEALTH', 'OTHER'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
