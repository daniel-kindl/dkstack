// The only source of time for the app. Code that needs the current time
// takes a clock and calls clock.now(), which returns a Date.
export const systemClock = {
  now() {
    return new Date();
  },
};
