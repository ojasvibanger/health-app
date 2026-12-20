/* Beyond: Firebase settings.
   Paste the firebaseConfig values from Firebase → Project settings → Your apps → Beyond.
   These values are not secret: they only tell the app which Firebase project to talk to.
   Your data is protected by the security rules (firestore.rules), not by hiding these.
   While apiKey is empty, Beyond works as before and saves on the phone only. */
window.BEYOND_FIREBASE = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  measurementId: ""
};

/* The account that gets the Admin screen. Must match ADMIN_EMAIL in firestore.rules. */
window.BEYOND_ADMIN_EMAIL = "";

/* The name users see in the privacy note when it says who can view their data. */
window.BEYOND_DEVELOPER_NAME = "Ojasvi";
