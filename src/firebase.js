import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Cấu hình Firebase thật của bạn
const firebaseConfig = {
  apiKey: "AIzaSyBogIXMAv2ILbiWdX0UYVbN0grcKQ-Qdnc",
  authDomain: "hoai-do-an.firebaseapp.com",
  projectId: "hoai-do-an",
  storageBucket: "hoai-do-an.firebasestorage.app",
  messagingSenderId: "704693556556",
  appId: "1:704693556556:web:6eac6e15a8a40851d6ebe9",
  measurementId: "G-9VLRNMZ4QN"
};

// Khởi tạo Firebase
const app = initializeApp(firebaseConfig);

// Xuất các dịch vụ ra để sử dụng ở các file khác
export const auth = getAuth(app);
export const db = getFirestore(app);
