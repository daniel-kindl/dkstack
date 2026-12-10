import * as store from './store.mjs';

var TIERS = [
  { name: 'gold', min: 100000 },
  { name: 'silver', min: 25000 },
  { name: 'bronze', min: 1 },
];

export function normalizeName(raw) {
  var parts = ('' + raw).trim().split(/\s+/);
  var out = [];
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    if (p.length === 0) continue;
    out.push(p.charAt(0).toUpperCase() + p.slice(1).toLowerCase());
  }
  return out.join(' ');
}

export function make_customer(id, name, email, country) {
  var c = {};
  c.id = id;
  c.name = normalizeName(name);
  c.email = ('' + email).toLowerCase();
  c.country = country || 'US';
  c.totalSpent = 0;
  c.tier = 'none';
  return c;
}

export function tierFor(totalCents) {
  for (var i = 0; i < TIERS.length; i++) {
    if (totalCents >= TIERS[i].min) {
      return TIERS[i].name;
    }
  }
  return 'none';
}

export function taxRateFor(cust) {
  var rate = 0;
  if (cust.country === 'US') {
    rate = 0;
  } else if (cust.country === 'DE') {
    rate = 0.19;
  } else if (cust.country === 'FR') {
    rate = 0.2;
  } else if (cust.country === 'GB') {
    rate = 0.2;
  } else {
    rate = 0;
  }
  return rate;
}

export function recordPurchase(cust, cents) {
  cust.totalSpent = cust.totalSpent + cents;
  cust.tier = tierFor(cust.totalSpent);
  return cust;
}

export function saveCustomer(cust) {
  return new Promise(function (resolve, reject) {
    store.save('customer:' + cust.id, cust, function (err, res) {
      if (err) {
        reject(err);
      } else {
        resolve(res);
      }
    });
  });
}

export function getCustomer(id) {
  return new Promise(function (resolve, reject) {
    store.load('customer:' + id, function (err, res) {
      if (err) {
        reject(err);
        return;
      }
      resolve(res);
    });
  });
}
