// Tiny in memory key value store with a callback API, kept for the
// old storage drivers that expect (err, result) callbacks.

var data = {};

export function resetStore() {
  data = {};
}

export function save(key, value, cb) {
  setImmediate(function () {
    if (!key) {
      cb(new Error('key required'));
      return;
    }
    data[key] = JSON.parse(JSON.stringify(value));
    cb(null, value);
  });
}

export function load(key, cb) {
  setImmediate(function () {
    if (!Object.prototype.hasOwnProperty.call(data, key)) {
      cb(null, null);
      return;
    }
    cb(null, JSON.parse(JSON.stringify(data[key])));
  });
}

export function listKeys(prefix, cb) {
  setImmediate(function () {
    var out = [];
    var keys = Object.keys(data);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(prefix) === 0) {
        out.push(keys[i]);
      }
    }
    out.sort();
    cb(null, out);
  });
}
