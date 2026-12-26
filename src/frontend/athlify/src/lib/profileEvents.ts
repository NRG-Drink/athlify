/** Announces `changed` when the profile of the signed-in user was saved. */
export const profileEvents = new EventTarget()

export const announceProfileChange = () => profileEvents.dispatchEvent(new Event('changed'))
