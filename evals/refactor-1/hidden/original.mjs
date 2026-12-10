// Shipping fee calculator.
export function calculateShipping(order) {
  let fee = 0;
  const w = order.weightKg;
  if (typeof w !== "number" || Number.isNaN(w)) {
    throw new TypeError("invalid weight");
  }
  if (w < 0) {
    return 0;
  }
  let region = order.region;
  if (region === undefined || region === null || String(region).trim() === "") {
    region = "domestic";
  } else {
    region = String(region).trim().toLowerCase();
  }
  if (region === "domestic") {
    if (w === 0) {
      fee = 2.5;
    } else {
      if (w <= 1) {
        fee = 4.99;
      } else {
        if (w <= 5) {
          fee = 4.99 + (w - 1) * 1.2;
        } else {
          if (w <= 20) {
            fee = 4.99 + 4 * 1.2 + (w - 5) * 0.8;
          } else {
            fee = 4.99 + 4 * 1.2 + 15 * 0.8 + (w - 20) * 0.5;
          }
        }
      }
    }
  } else if (region === "eu") {
    if (w === 0) {
      fee = 6;
    } else {
      if (w <= 1) {
        fee = 9.5;
      } else {
        if (w <= 5) {
          fee = 9.5 + (w - 1) * 2.1;
        } else {
          if (w <= 20) {
            fee = 9.5 + 4 * 2.1 + (w - 5) * 1.5;
          } else {
            fee = 9.5 + 4 * 2.1 + 15 * 1.5 + (w - 20) * 1;
          }
        }
      }
    }
  } else if (region === "world") {
    if (w === 0) {
      fee = 12;
    } else {
      if (w <= 1) {
        fee = 18;
      } else {
        if (w <= 5) {
          fee = 18 + (w - 1) * 4;
        } else {
          if (w <= 20) {
            fee = 18 + 4 * 4 + (w - 5) * 3;
          } else {
            fee = 18 + 4 * 4 + 15 * 3 + (w - 20) * 2.5;
          }
        }
      }
    }
  } else {
    throw new Error("unknown region: " + region);
  }
  const speed = order.speed;
  if (speed === "express") {
    if (region === "domestic") {
      fee = fee * 1.5;
    } else {
      fee = fee * 1.75;
    }
  } else if (speed === "overnight") {
    if (region !== "domestic") {
      throw new Error("overnight is domestic only");
    }
    fee = fee * 2.5 + 5;
  } else if (speed !== undefined && speed !== "standard") {
    throw new Error("unknown speed: " + speed);
  }
  if (order.subtotal >= 100 && region === "domestic" && (speed === undefined || speed === "standard")) {
    fee = 0;
  }
  if (order.fragile) {
    if (region === "domestic") {
      fee = fee + 3;
    } else {
      fee = fee + 7.5;
    }
  }
  if (w === 0) {
    return Math.ceil(fee * 2) / 2;
  }
  return Math.round(fee * 100) / 100;
}

export function estimateDays(order) {
  let region = order.region;
  if (region === undefined || region === null || String(region).trim() === "") {
    region = "domestic";
  } else {
    region = String(region).trim().toLowerCase();
  }
  const speed = order.speed === undefined ? "standard" : order.speed;
  if (region === "domestic") {
    if (speed === "standard") {
      return 5;
    } else if (speed === "express") {
      return 2;
    } else if (speed === "overnight") {
      return 1;
    }
  } else if (region === "eu") {
    if (speed === "standard") {
      return 8;
    } else if (speed === "express") {
      return 4;
    }
  } else if (region === "world") {
    if (speed === "standard") {
      return 14;
    } else if (speed === "express") {
      return 7;
    }
  }
  throw new Error("cannot ship " + speed + " to " + region);
}
