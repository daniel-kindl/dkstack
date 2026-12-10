// Shipping fee calculator.
// Per region: fee for weight 0, base fee up to 1 kg, then price per kg for
// the bands 1-5 kg, 5-20 kg and above 20 kg.
const REGIONS = {
  domestic: { zero: 2.5, base: 4.99, rates: [1.2, 0.8, 0.5], fragile: 3 },
  eu: { zero: 6, base: 9.5, rates: [2.1, 1.5, 1], fragile: 7.5 },
  world: { zero: 12, base: 18, rates: [4, 3, 2.5], fragile: 7.5 },
};

const DAYS = {
  domestic: { standard: 5, express: 2, overnight: 1 },
  eu: { standard: 8, express: 4 },
  world: { standard: 14, express: 7 },
};

function normalizeRegion(region) {
  if (region === undefined || region === null) return "domestic";
  const name = String(region).trim().toLowerCase();
  return name === "" ? "domestic" : name;
}

function baseFee(rule, w) {
  if (w === 0) return rule.zero;
  if (w <= 1) return rule.base;
  const [r1, r2, r3] = rule.rates;
  let fee = rule.base + (Math.min(w, 5) - 1) * r1;
  if (w > 5) fee += (Math.min(w, 20) - 5) * r2;
  if (w > 20) fee += (w - 20) * r3;
  return fee;
}

export function calculateShipping(order) {
  const w = order.weightKg;
  if (typeof w !== "number" || Number.isNaN(w)) {
    throw new TypeError("invalid weight");
  }
  if (w < 0) return 0;

  const region = normalizeRegion(order.region);
  const rule = REGIONS[region];
  if (!rule) throw new Error("unknown region: " + region);
  const domestic = region === "domestic";

  let fee = baseFee(rule, w);
  const speed = order.speed;
  const standard = speed === undefined || speed === "standard";
  if (speed === "express") {
    fee *= domestic ? 1.5 : 1.75;
  } else if (speed === "overnight") {
    if (!domestic) throw new Error("overnight is domestic only");
    fee = fee * 2.5 + 5;
  } else if (!standard) {
    throw new Error("unknown speed: " + speed);
  }

  if (order.subtotal >= 100 && domestic && standard) fee = 0;
  if (order.fragile) fee += rule.fragile;

  return w === 0 ? Math.ceil(fee * 2) / 2 : Math.round(fee * 100) / 100;
}

export function estimateDays(order) {
  const region = normalizeRegion(order.region);
  const speed = order.speed === undefined ? "standard" : order.speed;
  const table = Object.hasOwn(DAYS, region) ? DAYS[region] : {};
  const days = Object.hasOwn(table, speed) ? table[speed] : undefined;
  if (days === undefined) throw new Error("cannot ship " + speed + " to " + region);
  return days;
}
