// Classic script. Loaded before the module entry so these exist before React runs.
// Each name is the Chrome version that shipped the API. Chrome 68 has none of them.

// globalThis: Chrome 71
if (typeof globalThis === 'undefined') {
  window.globalThis = window
}

// queueMicrotask: Chrome 71
if (typeof queueMicrotask !== 'function') {
  window.queueMicrotask = function (callback) {
    Promise.resolve().then(callback)
  }
}

// Object.fromEntries: Chrome 73
if (typeof Object.fromEntries !== 'function') {
  Object.fromEntries = function (entries) {
    if (entries == null || typeof entries[Symbol.iterator] !== 'function') {
      throw new TypeError('Object.fromEntries requires an iterable')
    }
    var object = {}
    var iterator = entries[Symbol.iterator]()
    var step = iterator.next()
    while (!step.done) {
      var pair = step.value
      object[pair[0]] = pair[1]
      step = iterator.next()
    }
    return object
  }
}

// Array.prototype.flat: Chrome 69
if (typeof Array.prototype.flat !== 'function') {
  Object.defineProperty(Array.prototype, 'flat', {
    configurable: true,
    writable: true,
    value: function flat(depth) {
      var level = depth === undefined ? 1 : Number(depth)
      var out = []
      function step(value, current) {
        for (var i = 0; i < value.length; i += 1) {
          var item = value[i]
          if (current > 0 && Array.isArray(item)) step(item, current - 1)
          else out.push(item)
        }
      }
      step(this, level)
      return out
    },
  })
}

// String.prototype.replaceAll: Chrome 85
if (typeof String.prototype.replaceAll !== 'function') {
  Object.defineProperty(String.prototype, 'replaceAll', {
    configurable: true,
    writable: true,
    value: function replaceAll(search, replace) {
      if (search instanceof RegExp) {
        if (!search.global) {
          throw new TypeError(
            'String.prototype.replaceAll called with a non-global RegExp',
          )
        }
        return String.prototype.replace.call(this, search, replace)
      }
      return String(this).split(String(search)).join(replace)
    },
  })
}

// Promise.allSettled: Chrome 76
if (typeof Promise.allSettled !== 'function') {
  Promise.allSettled = function (items) {
    return Promise.all(
      Array.prototype.map.call(items, function (item) {
        return Promise.resolve(item).then(
          function (value) {
            return { status: 'fulfilled', value: value }
          },
          function (reason) {
            return { status: 'rejected', reason: reason }
          },
        )
      }),
    )
  }
}
