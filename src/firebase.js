// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD4FSVPTG8KCdYtS8Q-81qBf5v6-9Gq21g",
  authDomain: "time-table-18a48.firebaseapp.com",
  projectId: "time-table-18a48",
  storageBucket: "time-table-18a48.firebasestorage.app",
  messagingSenderId: "796607151880",
  appId: "1:796607151880:web:52369e8e63e838f082f6bd",
  measurementId: "G-HR0NT6C5FE"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const db = getFirestore(app);
