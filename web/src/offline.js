// Without a service worker the app still works, it just cannot open offline.
navigator.serviceWorker?.register("./sw.js").catch(() => {});
