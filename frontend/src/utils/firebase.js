
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCpQQm_V4KnrFlkfEgJn81zvjNj40XmhSw",
  authDomain: "careerbit-72b38.firebaseapp.com",
  projectId: "careerbit-72b38",
  storageBucket: "careerbit-72b38.firebasestorage.app",
  messagingSenderId: "656533549600",
  appId: "1:656533549600:web:dcf8b4372cdc348e35c245"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const storage = getStorage(app);

export { auth, provider, storage };
