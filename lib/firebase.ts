import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCuxA-k0TewCGojyGzFc56UFfIodkGfUb0",
  authDomain: "salespilotai-ed0cc.firebaseapp.com",
  projectId: "salespilotai-ed0cc",
  storageBucket: "salespilotai-ed0cc.firebasestorage.app",
  messagingSenderId: "229464142739",
  appId: "1:229464142739:web:d7d900919c0eb917d5ee66",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;