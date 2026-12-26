
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// const firebaseConfig = {
//   apiKey: "YOUR_API_KEY",
//   authDomain: "YOUR_AUTH_DOMAIN",
//   projectId: "YOUR_PROJECT_ID",
//   storageBucket: "YOUR_STORAGE_BUCKET",
//   messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
//   appId: "YOUR_APP_ID",
// };

const firebaseConfig = {
  apiKey: "AIzaSyAKs2PyjMaBi1qGeinkSEuxhekx87DK4iA",
  authDomain: "ecommerce-customer-auth.firebaseapp.com",
  projectId: "ecommerce-customer-auth",
  storageBucket: "ecommerce-customer-auth.firebasestorage.app",
  messagingSenderId: "526783070045",
  appId: "1:526783070045:web:5044f9da0b872e5bc632b4"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;
