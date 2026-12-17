// =====================================================
// 領養表單 → Firebase Firestore
// 用 <script type="module"> 載入；連線設定在 firebase-init.js
// =====================================================
import {
  collection,
  addDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { db } from "./firebase-init.js";

// ===== 送出表單 =====
const form = document.querySelector("#adoption-contact-form");
const result = document.querySelector("#adoption-form-result");
const submitButton = form.querySelector(".form-submit");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  // 欄位名稱要和 Firestore 安全規則的白名單一致
  const data = {
    name: form.name.value.trim(),
    phone: form.phone.value.trim(),
    email: form.email.value.trim(),
    dog: form.dog.value,
    message: form.message.value.trim(),
    createdAt: serverTimestamp(),
  };

  submitButton.disabled = true;
  result.textContent = "送出中⋯⋯";

  try {
    await addDoc(collection(db, "adoptions"), data);
    result.textContent = "已收到你的資料，我們會盡快與你聯絡！";
    form.reset();
  } catch (error) {
    console.error("送出失敗：", error);
    result.textContent = "送出失敗，請稍後再試，或改用 Email 聯絡我們。";
  } finally {
    submitButton.disabled = false;
  }
});
