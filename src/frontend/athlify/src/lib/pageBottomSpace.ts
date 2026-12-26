/** CSS custom property through which the phone dock reserves room at the bottom of the page. */
export const PAGE_BOTTOM_SPACE_PROPERTY = '--page-bottom-space'

/** The room to leave below the page's content, with or without a dock. */
export const PAGE_BOTTOM_SPACE = `var(${PAGE_BOTTOM_SPACE_PROPERTY}, 1rem)`
