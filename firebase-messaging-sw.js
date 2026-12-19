// V125 NOTIFICATION CLICK PRIORITY
self.addEventListener(
  "notificationclick",
  function(event){

    event.stopImmediatePropagation();
    event.notification.close();

    const target = resolveNotificationTarget(
      event.notification.data || {},
      self.registration.scope
    );

    event.waitUntil(
      clients.openWindow(target)
    );

  }
);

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

  projectId:
    "team-wolfpack-app",

  storageBucket:
    "team-wolfpack-app.firebasestorage.app",

  messagingSenderId:
    "1070414578856",

  appId:
    "1:1070414578856:web:df14e7d387e658eeae2e9d"

});


const messaging =
  firebase.messaging();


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

messaging.onBackgroundMessage(function(payload){

  const notification =
    payload.notification || {};

  const title =
    notification.title ||
    "TEAM WOLFPACK";

  const options = {

    body:
      notification.body ||
      "New Team Wolfpack update.",

    icon:
      "/icon-192.png",

    badge:
      "/icon-192.png",

    data:
      payload.data || {}

  };


  self.registration.showNotification(
    title,
    options
  );

});
