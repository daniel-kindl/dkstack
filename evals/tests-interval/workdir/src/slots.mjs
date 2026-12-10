import { merge, overlaps, subtract } from "./intervals.mjs";

// Free slots of a day, after the bookings are taken out.
export function freeSlots(dayStart, dayEnd, bookings) {
  return subtract([[dayStart, dayEnd]], bookings);
}

export function canBook(bookings, slot) {
  return !bookings.some((booking) => overlaps(booking, slot));
}

export function bookedMinutes(bookings) {
  return merge(bookings).reduce((sum, [start, end]) => sum + (end - start), 0);
}

export function longestFreeSlot(dayStart, dayEnd, bookings) {
  let best = null;
  for (const slot of freeSlots(dayStart, dayEnd, bookings)) {
    if (best === null || slot[1] - slot[0] > best[1] - best[0]) {
      best = slot;
    }
  }
  return best;
}
