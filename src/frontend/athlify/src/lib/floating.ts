/** Keeps a floating panel clear of the app header and the phone's bar; typed as a number only, but the positioning takes sides. */
const BAR_CLEARANCE = { top: 72, bottom: 72, left: 8, right: 8 } as unknown as number

/** Positioning of a panel that floats over its field instead of being cut off by the popup around it. */
export const OVER_FIELD = {
  strategy: 'fixed',
  overlap: true,
  overflowPadding: BAR_CLEARANCE,
} as const
