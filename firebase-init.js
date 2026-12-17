// =====================================================
// Firebase 共用設定：各頁面都從這裡取得 db（Firestore）
// 直接引用官方 CDN，不需要 npm
// =====================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// ===== Firebase 專案設定（來自 Firebase 主控台）=====
const firebaseConfig = {
  apiKey: "AIzaSyDe0HCiZSHP393H4m1VhhUmCv73ycOu-Ss",
  authDomain: "dog-waiting.firebaseapp.com",
  projectId: "dog-waiting",
  storageBucket: "dog-waiting.firebasestorage.app",
  messagingSenderId: "651908059784",
  appId: "1:651908059784:web:35763b08a9ac28bece853d",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
