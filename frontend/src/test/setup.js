if (typeof globalThis.Iterator === "undefined") {
  globalThis.Iterator = class Iterator {};
  if (!globalThis.Iterator.from) {
    globalThis.Iterator.from = (iterable) => iterable;
  }
}

if (typeof Promise.withResolvers === "undefined") {
  Promise.withResolvers = function () {
    let resolve, reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

import "@testing-library/jest-dom/vitest";
