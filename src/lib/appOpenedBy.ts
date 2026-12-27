/**
 * Whether something outside the app opened it on a page of its own: a tapped
 * notification, or the way back from paying or signing in.
 *
 * When the app was closed, two things then move the screen at once: the front
 * door, on its way to Home, and the link. Home could arrive second and win, so
 * a tapped notification opened Home instead of what it was about.
 */
let byLink = false;
export function openedByLink(): boolean { return byLink; }
export function noteOpenedByLink(): void { byLink = true; }
