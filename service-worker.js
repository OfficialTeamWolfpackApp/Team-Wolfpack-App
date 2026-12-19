/* =========================================================
   TEAM WOLFPACK APP
   SERVICE WORKER
   PWA CACHE + FIREBASE CLOUD MESSAGING
========================================================= */


/* =========================================================
   FIREBASE CLOUD MESSAGING
========================================================= */

// V125 NOTIFICATION CLICK PRIORITY
self.addEventListener("notificationclick", (event) => {
  event.stopImmediatePropagation();
  event.notification.close();

  const notificationData = event.notification.data || {};

  const absoluteURL = resolveNotificationTarget(notificationData,self.registration.scope);

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((windowClients) => {

      for (const client of windowClients) {
        if ("navigate" in client) {
          return client.navigate(absoluteURL).then(navigated => navigated ? navigated.focus() : clients.openWindow(absoluteURL)).catch(() => clients.openWindow(absoluteURL));
        }
      }

      return clients.openWindow(absoluteURL);
    })
  );
});

importScripts(
  "https://www.gstatic.com/firebasejs/12.2.1/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/12.2.1/firebase-messaging-compat.js"
);


firebase.initializeApp({
  apiKey:
    "AIzaSyC06RDrqpXodbYBJqyeGvRkmtxQGapaaPY",

  authDomain:
    "team-wolfpack-app.firebaseapp.com",

  databaseURL:
    "https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app",

  projectId:
    "team-wolfpack-app",

  storageBucket:
    "team-wolfpack-app.firebasestorage.app",

  messagingSenderId:
    "1070414578856",

  appId:
    "1:1070414578856:web:df14e7d387e658eeae2e9d",

  measurementId:
    "G-6JTCE2N9LZ"
});


const messaging =
  firebase.messaging();


/* =========================================================
   FIREBASE BACKGROUND MESSAGES
========================================================= */

// WOLFPACK NOTIFICATION TARGET START
function resolveNotificationTarget(payload,base){
 const fallback=new URL("./updates.html",base);
 const data=payload?.data||payload||{},fcm=data.FCM_MSG||payload?.FCM_MSG||{},nested=fcm.data||{};
 const updateId=data.updateId||nested.updateId;
 if(typeof updateId==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(updateId)){
  fallback.searchParams.set("update",updateId);return fallback.href;
 }
 const raw=data.url||data.Link||data.link||nested.url||nested.Link||nested.link||fcm.fcmOptions?.link||data.fcmOptions?.link||payload?.fcmOptions?.link;
 if(typeof raw!=="string"||!raw.trim())return fallback.href;
 try{
  const url=new URL(raw,base);
  if(url.origin!==fallback.origin||!["https:","http:"].includes(url.protocol)||url.username||url.password)return fallback.href;
  const allowed=["","index.html","home.html","updates.html","fights.html","pack.html","mrs-wolfie.html","mr-wolfie.html","greig-sloan.html","gallery.html","merch.html","sponsors.html","live.html","contact.html","socials.html","about.html","sponsorship-application.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","partnership-recognition.html"];
  if(!allowed.some(page=>new URL("./"+page,base).pathname===url.pathname))return fallback.href;
  if(url.search&&(!url.pathname.endsWith("/updates.html")||[...url.searchParams.keys()].some(key=>key!=="update")||url.searchParams.getAll("update").length!==1||!/^[A-Za-z0-9_-]{1,128}$/.test(url.searchParams.get("update"))))return fallback.href;
  if(url.hash&&!/^#[A-Za-z0-9_-]{1,100}$/.test(url.hash))return fallback.href;
  return url.href;
 }catch{return fallback.href}
}
// WOLFPACK NOTIFICATION TARGET END

messaging.onBackgroundMessage(
  (payload) => {

    console.log(
      "[Team Wolfpack] Background notification received:",
      payload
    );

    const data =
      payload.data || {};

    const notification =
      payload.notification || {};

    const title =
      notification.title ||
      data.title ||
      "TEAM WOLFPACK";

    const body =
      notification.body ||
      data.body ||
      "A new Team Wolfpack update is available.";

    const targetURL = resolveNotificationTarget(payload,self.registration.scope);


    /*
      If Firebase supplied a notification payload,
      the browser may already display it.

      For data-only messages, display the
      notification ourselves.
    */

    if (!payload.notification) {

      return self.registration.showNotification(
        title,
        {
          body: body,

          icon:
            "./icon-192.png",

          badge:
            "./icon-192.png",

          tag:
            data.tag ||
            "team-wolfpack-update",

          renotify:
            true,

          data: {
            url:
              targetURL
          }
        }
      );

    }

  }
);


/* =========================================================
   NOTIFICATION CLICK
========================================================= */

/* =========================================================
   NOTIFICATION CLICK
========================================================= */




/* =========================================================
   CACHE VERSION
========================================================= */

const CACHE_NAME =
  "team-wolfpack-v62-direct2027";


/* =========================================================
   CORE APP FILES
========================================================= */

/* V47 OPTIMIZED ASSET CACHE START */
// Immutable-by-release allowlist: original artwork and admin-editable images remain network-first.
const OPTIMIZED_IMAGE_GROUPS = [
  ["./assets/optimized/v61/enquiry-800.webp", "./assets/optimized/v61/enquiry-1600.webp"],
  ["./assets/optimized/v61/enquiry-1024.webp", "./assets/optimized/v61/enquiry-2048.webp"],
  ["./assets/optimized/v60/about-800.webp", "./assets/optimized/v60/about-1600.webp"],
  ["./assets/optimized/v60/about-1024.webp", "./assets/optimized/v60/about-2048.webp"],
  ["./assets/optimized/v59/socials-800.webp", "./assets/optimized/v59/socials-1600.webp"],
  ["./assets/optimized/v59/socials-1024.webp", "./assets/optimized/v59/socials-2048.webp"],
  ["./assets/optimized/v58/contact-800.webp", "./assets/optimized/v58/contact-1600.webp"],
  ["./assets/optimized/v58/contact-1024.webp", "./assets/optimized/v58/contact-2048.webp"],
  [
    "./assets/optimized/v47/bry-kelly-480.webp",
    "./assets/optimized/v47/bry-kelly-960.webp"
  ],
  [
    "./assets/optimized/v53/updates-800.webp", "./assets/optimized/v53/updates-1600.webp"
  ],
  [
    "./assets/optimized/v53/updates-1024.webp", "./assets/optimized/v53/updates-2048.webp"
  ],
  [
    "./assets/optimized/v52/fight-800.webp", "./assets/optimized/v52/fight-1600.webp"
  ],
  [
    "./assets/optimized/v52/fight-1024.webp", "./assets/optimized/v52/fight-2048.webp"
  ],
  [
    "./assets/optimized/v55/gallery-800.webp", "./assets/optimized/v55/gallery-1600.webp"
  ],
  [
    "./assets/optimized/v55/gallery-1024.webp", "./assets/optimized/v55/gallery-2048.webp"
  ],
  [
    "./assets/optimized/v56/merch-800.webp", "./assets/optimized/v56/merch-1600.webp"
  ],
  [
    "./assets/optimized/v56/merch-1024.webp", "./assets/optimized/v56/merch-2048.webp"
  ],
  [
    "./assets/optimized/v47/mrs-wolfie-banner-768.webp",
    "./assets/optimized/v47/mrs-wolfie-banner-1983.webp"
  ],
  [
    "./assets/optimized/v54/team-800.webp", "./assets/optimized/v54/team-1600.webp"
  ],
  [
    "./assets/optimized/v54/team-1024.webp", "./assets/optimized/v54/team-2048.webp"
  ],
  [
    "./assets/optimized/v57/sponsors-800.webp", "./assets/optimized/v57/sponsors-1600.webp"
  ],
  [
    "./assets/optimized/v57/sponsors-1024.webp", "./assets/optimized/v57/sponsors-2048.webp"
  ],
  [
    "./assets/optimized/v51/pack-800.webp", "./assets/optimized/v51/pack-1600.webp"
  ],
  [
    "./assets/optimized/v51/pack-1024.webp", "./assets/optimized/v51/pack-2048.webp"
  ]
];
const OPTIMIZED_IMAGE_URLS = new Map();
for(const group of OPTIMIZED_IMAGE_GROUPS){
 const urls=group.map(path=>new URL(path,self.registration.scope).href);
 for(const url of urls)OPTIMIZED_IMAGE_URLS.set(url,urls);
}
const OPTIMIZED_IMAGE_PATHS=new Set([...OPTIMIZED_IMAGE_URLS.keys()].map(url=>new URL(url).pathname));
function isCacheableOptimizedImage(response){
 return response.status===200&&/^image\/webp(?:\s*;|$)/i.test(response.headers.get("Content-Type")||"");
}
/* V47 OPTIMIZED ASSET CACHE END */

const APP_FILES = [
  "./",
  "./index.html",
  "./welcome-to-pack.html",
  "./home.html",
  "./assets/optimized/v52/fight-800.webp",
  "./assets/optimized/v52/fight-1024.webp",
  "./assets/optimized/v51/pack-800.webp",
  "./assets/optimized/v51/pack-1024.webp",
  "./wolfpack-home-countdown.js",
  "./wolfpack-home-countdown.css",
  "./team-wolfpack-welcome.png",
  "./wolf-howl.mp3",
  "./notifications.js",
  "./mrs-wolfie.html",
  "./mr-wolfie.html",
  "./greig-sloan.html",
  "./pack.html",
  "./assets/optimized/v54/team-800.webp",
  "./assets/optimized/v54/team-1024.webp",
  "./sponsors.html",
  "./assets/optimized/v57/sponsors-800.webp",
  "./assets/optimized/v57/sponsors-1024.webp",
  "./sponsorship-application.html",
  "./sponsorship-packages.html",
  "./supporter-packages.html",
  "./creator-packages.html",
  "./brand-partner-packages.html",
  "./partnership-recognition.html",
  "./gallery.html",
  "./assets/optimized/v55/gallery-800.webp",
  "./assets/optimized/v55/gallery-1024.webp",
  "./merch.html",
  "./assets/optimized/v56/merch-800.webp",
  "./assets/optimized/v56/merch-1024.webp",
  "./contact.html",
  "./assets/optimized/v58/contact-800.webp",
  "./assets/optimized/v58/contact-1024.webp",
  "./socials.html",
  "./assets/optimized/v59/socials-800.webp",
  "./assets/optimized/v59/socials-1024.webp",
  "./about.html",
  "./assets/optimized/v61/enquiry-800.webp",
  "./assets/optimized/v61/enquiry-1024.webp",
  "./assets/optimized/v60/about-800.webp",
  "./assets/optimized/v60/about-1024.webp",
  "./updates.html",
  "./assets/optimized/v53/updates-800.webp",
  "./assets/optimized/v53/updates-1024.webp",
  "./live.html",
  "./icon-192.png",
  "./icon-512.png",
  "./manifest.json"
];


/* =========================================================
   INSTALL
========================================================= */

self.addEventListener(
  "install",
  (event) => {

    event.waitUntil(

      caches
        .open(CACHE_NAME)
        .then(
          async (cache) => {

            // Limit concurrent installation downloads to three; a single failure
            // does not prevent other public shell files from being cached.
            async function cacheFile(file){
              try{
                const response=await fetch(file,{cache:"reload"});
                const optimized=OPTIMIZED_IMAGE_URLS.has(new URL(file,self.registration.scope).href);
                if(response.ok&&(!optimized||isCacheableOptimizedImage(response)))await cache.put(file,response);
              }catch(error){console.warn("Could not cache:",file,error)}
            }
            for(let i=0;i<APP_FILES.length;i+=3){
              await Promise.all(APP_FILES.slice(i,i+3).map(cacheFile));
            }

          }
        )

    );

    self.skipWaiting();

  }
);


/* =========================================================
   ACTIVATE
========================================================= */

self.addEventListener(
  "activate",
  (event) => {

    event.waitUntil(

      (async () => {

        const cacheNames =
          await caches.keys();

        await Promise.all(

          cacheNames.map(
            (cacheName) => {

              if (
                cacheName.startsWith(
                  "team-wolfpack-"
                ) &&
                cacheName !== CACHE_NAME
              ) {

                return caches.delete(
                  cacheName
                );

              }

              return Promise.resolve();

            }
          )

        );

        await self.clients.claim();

      })()

    );

  }
);


/* =========================================================
   FETCH
========================================================= */

self.addEventListener(
  "fetch",
  (event) => {

    if (
      event.request.method !==
      "GET"
    ) {

      return;

    }

    const requestURL =
      new URL(
        event.request.url
      );


    /*
      Only handle files from
      Team Wolfpack itself.
    */

    if (
      requestURL.origin !==
      self.location.origin
    ) {

      return;

    }


    /* =====================================================
       SERVICE WORKER
       Never serve cached worker.
    ===================================================== */

    if (
      requestURL.pathname.endsWith(
        "/service-worker.js"
      )
    ) {

      event.respondWith(

        fetch(
          event.request,
          {
            cache: "no-store"
          }
        )

      );

      return;

    }


    /* =====================================================
       MANIFEST
    ===================================================== */

    if (
      requestURL.pathname.endsWith(
        "/manifest.json"
      )
    ) {

      event.respondWith(

        fetch(
          event.request,
          {
            cache: "no-store"
          }
        )

      );

      return;

    }


    /* V48: authenticated requests never use CacheStorage. */
    if (event.request.headers?.has("Authorization")) {
      event.respondWith(fetch(event.request,{cache:"no-store"}).catch(() =>
        new Response("Reconnect to access this Team Wolfpack resource.",{
          status:503,headers:{"Content-Type":"text/plain","Cache-Control":"no-store"}
        })
      ));
      return;
    }

    /* Administration pages always require a fresh network response. */
    if (/\/admin(?:-[^/]+)?\.html$/i.test(requestURL.pathname)) {
      event.respondWith(fetch(event.request,{cache:"no-store"}).catch(() =>
        new Response("Connect to the internet to access Team Wolfpack administration.",{
          status:503,headers:{"Content-Type":"text/plain","Cache-Control":"no-store"}
        })
      ));
      return;
    }

    /* Manual enquiry forms must use current package and submission settings. */
    if (requestURL.pathname.endsWith("/sponsorship-apply.html")) {
      event.respondWith(fetch(event.request,{cache:"no-store"}).catch(() =>
        new Response("Connect to the internet for the current Team Wolfpack partnership enquiry form.",{status:503,headers:{"Content-Type":"text/plain","Cache-Control":"no-store"}})
      ));
      return;
    }

    /* Shared announcement links need a fresh publication check. */
    if (requestURL.pathname.endsWith("/updates.html") && requestURL.searchParams.has("update")) {
      event.respondWith(fetch(event.request,{cache:"no-store"}).catch(() =>
        new Response("Connect to the internet to view this Team Wolfpack announcement.",{
          status:503,headers:{"Content-Type":"text/plain","Cache-Control":"no-store"}
        })
      ));
      return;
    }

    /* Member-specific pages require a fresh network response.
       Never persist their HTML or use cached data as a fallback. */
    if (["/supporter-account.html", "/member-badges.html", "/supporter-profile.html"].some(path => requestURL.pathname.endsWith(path))) {
      event.respondWith(fetch(event.request, {cache:"no-store"}).catch(() =>
        new Response("Connect to the internet to view Team Wolfpack member pages.", {
          status:503, headers:{"Content-Type":"text/plain","Cache-Control":"no-store"}
        })
      ));
      return;
    }

    /* Fight information and this fighter image retain their network-only policy. */
    if (requestURL.pathname.endsWith("/fights.html")) {
      event.respondWith(fetch(event.request,{cache:"no-store"}).catch(() =>
        new Response("Connect to the internet for current Team Wolfpack fight and ticket information.",{status:503,headers:{"Content-Type":"text/plain","Cache-Control":"no-store"}})
      ));
      return;
    }
    if (requestURL.pathname.endsWith("/mia-serrio.jpeg")) {
      event.respondWith(fetch(event.request, {cache:"no-store"}));
      return;
    }

    /* V47: versioned WebP assets are cache-first, fetched on demand.
       Only the small homepage banner is pre-cached; never download all variants. */
    if(OPTIMIZED_IMAGE_PATHS.has(requestURL.pathname)){
      if(!OPTIMIZED_IMAGE_URLS.has(requestURL.href)||event.request.headers?.get("Range")){
        event.respondWith(fetch(event.request,{cache:"no-store"}));
        return;
      }
      event.respondWith((async()=>{
        const cache=await caches.open(CACHE_NAME);
        const cached=await cache.match(event.request);
        if(cached)return cached;
        try{
          const response=await fetch(event.request,{cache:"no-cache"});
          if(isCacheableOptimizedImage(response)){
            try{await cache.put(event.request,response.clone())}catch(error){console.warn("Could not cache optimised artwork:",error)}
          }
          return response;
        }catch(error){
          // If offline after a screen-size change, use a cached rendition of the same image.
          for(const alternative of OPTIMIZED_IMAGE_URLS.get(requestURL.href)){
            if(alternative===requestURL.href)continue;
            const fallback=await cache.match(alternative);
            if(fallback)return fallback;
          }
          return new Response("Optimised artwork unavailable offline.",{status:503,headers:{"Content-Type":"text/plain","Cache-Control":"no-store"}});
        }
      })());
      return;
    }

    /* =====================================================
       HTML PAGES
       Network first.
    ===================================================== */

    if (
      event.request.mode ===
        "navigate" ||
      requestURL.pathname.endsWith(
        ".html"
      )
    ) {

      event.respondWith(

        (async () => {

          try {

            const response =
              await fetch(
                event.request,
                {
                  cache: "no-store"
                }
              );

            if (
              response &&
              response.ok
            ) {

              const cache =
                await caches.open(
                  CACHE_NAME
                );

              await cache.put(
                event.request,
                response.clone()
              );

            }

            return response;

          } catch (error) {

            const cached =
              await (await caches.open(CACHE_NAME)).match(event.request);

            if (cached) {

              return cached;

            }

            // Never display the welcome/index page in place of an
            // unavailable admin page: it looks like a broken redirect.
            return new Response(
              "This Team Wolfpack page is unavailable offline. Please reconnect and try again.",
              {
                status: 503,

                headers: {
                  "Content-Type":
                    "text/plain"
                }
              }
            );

          }

        })()

      );

      return;

    }

     /* =====================================================
   TEAM WOLFPACK FAST WELCOME ASSETS
   Cache-first for welcome artwork and wolf howl
===================================================== */

const FAST_WELCOME_FILES = [
  "/team-wolfpack-welcome.png",
  "/wolf-howl.mp3"
];

if (
  FAST_WELCOME_FILES.includes(requestURL.pathname)
) {

  event.respondWith(

    (async () => {

      const cache = await caches.open(CACHE_NAME);

      // Check the local cache first.
      const cached = await cache.match(event.request);

      if (cached) {
        return cached;
      }

      // Download the file if it isn't cached.
      const response = await fetch(event.request);

      if (response.ok) {
        await cache.put(
          event.request,
          response.clone()
        );
      }

      return response;

    })()

  );

  return;
}

    /* =====================================================
       IMAGES / STATIC FILES
    ===================================================== */

    event.respondWith(

      (async () => {

        try {

          const response =
            await fetch(
              event.request,
              {
                cache: "no-cache"
              }
            );

          if (
            response &&
            response.ok
          ) {

            const cache =
              await caches.open(
                CACHE_NAME
              );

            await cache.put(
              event.request,
              response.clone()
            );

          }

          return response;

        } catch (error) {

          const cached =
            await (await caches.open(CACHE_NAME)).match(event.request);

          if (cached) {

            return cached;

          }

          throw error;

        }

      })()

    );

  }
);
