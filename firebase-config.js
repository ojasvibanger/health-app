/* Beyond: Firebase settings.
   Paste the firebaseConfig values from Firebase → Project settings → Your apps → Beyond.
   These values are not secret: they only tell the app which Firebase project to talk to.
   Your data is protected by the security rules (firestore.rules), not by hiding these.
   While apiKey is empty, Beyond works as before and saves on the phone only. */
window.BEYOND_FIREBASE = {
  apiKey: "AIzaSyC4c0K7IRPSQ-PNEVt9D8D-R649JOlytTA",
  authDomain: "beyond-czar.firebaseapp.com",
  projectId: "beyond-czar",
  storageBucket: "beyond-czar.firebasestorage.app",
  messagingSenderId: "255734857892",
  appId: "1:255734857892:web:587cdee3821e07cdd92631",
  measurementId: "G-E158BWCELG",
  /* App Check site key (Google Cloud → Security → Fraud Defense → key "Beyond App Check").
     Public, not a secret. Blocks copies of Beyond and bots from using this Firebase.
     Leave empty to switch App Check off in the app. */
  appCheckSiteKey: "6LdpZEwuAAAAANeRKiEOKNagtsotV1cilzviKg4i"
};
/* Firebase itself is loaded by the small loader at the bottom of index.html, after the app
   has drawn its first screen, so Beyond opens straight away. */

/* The account that gets the Admin screen. Must match ADMIN_EMAIL in firestore.rules. */
window.BEYOND_ADMIN_EMAIL = "ojasvibanger13@gmail.com";

/* The name users see in the privacy note when it says who can view their data. */
window.BEYOND_DEVELOPER_NAME = "Ojasvi";

/* Meal photos (mealai.js): 'off' = nobody, 'me' = only the admin email above, 'all' = everyone. */
window.BEYOND_MEAL_PHOTO = "me";
