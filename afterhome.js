// =====================================================
// 回家後：貼文牆（資料存在 Firebase Firestore，所有人看到同一份）
// 用 <script type="module"> 載入；連線設定在 firebase-init.js
// 目錄
//   1. 範例貼文（固定顯示，不開放留言）
//   2. 即時讀取貼文
//   3. 畫面：卡片牆與分類
//   4. 發表貼文
//   5. 貼文內頁與留言
//   6. 社群連結提示
// =====================================================
import {
  collection,
  addDoc,
  doc,
  writeBatch,
  increment,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { db } from "./firebase-init.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const label = { daily: "日常分享", ask: "照顧提問" };

// ===== 1. 範例貼文（固定顯示，不開放留言）=====
const seed = [
  { id: "seed-1", seed: true, type: "daily", title: "阿黑到家的第一個月", img: "assets/ahei.webp", author: "小安", text: "剛到家時牠幾乎不吃東西，只敢待在沙發旁。現在每天早上都會在門口等我換鞋，一起散步變成我們最喜歡的時間。", comments: [{ a: "阿芸", t: "好溫暖！一個月就這麼多進步。" }, { a: "志工小林", t: "謝謝你給牠一個家。" }] },
  { id: "seed-2", seed: true, type: "ask", title: "剛到家一直躲在角落，可以怎麼陪牠適應？", img: "assets/sesame.webp", author: "Mia", text: "芝麻到家第三天了，大部分時間都躲在角落。我怕太靠近會嚇到牠，大家一開始是怎麼陪的呢？", comments: [{ a: "小安", t: "我們先給牠一個安靜的小角落，不勉強互動，慢慢等牠自己走過來。" }, { a: "阿芸", t: "加油！每隻狗的步調都不一樣。" }] },
  { id: "seed-3", seed: true, type: "daily", title: "第一次一起去公園", img: "assets/mantou.webp", author: "大川", text: "饅頭第一次走進公園，每一棵樹都要聞一下。走了整整一小時才繞完一圈，我們都很開心。", comments: [] },
  { id: "seed-4", seed: true, type: "ask", title: "換飼料要怎麼慢慢換？", img: "", author: "小蓁", text: "收容所給的飼料快吃完了，想換成新的牌子。想請問大家是怎麼安排的？", comments: [{ a: "大川", t: "我是一點一點混著換，也有請教過獸醫。" }] },
  { id: "seed-5", seed: true, type: "daily", title: "奶茶學會握手了", img: "assets/milk-tea.webp", author: "Ruby", text: "一開始很怕生，現在只要看到零食就會主動把手伸過來，超可愛！", comments: [{ a: "Mia", t: "太厲害了！" }] },
  { id: "seed-6", seed: true, type: "ask", title: "晚上會哀鳴，怎麼辦？", img: "", author: "阿宏", text: "豆花到家一週了，夜裡偶爾會叫。想知道大家的經驗，如果持續的話我也會問獸醫。", comments: [] },
];

// ===== 2. 即時讀取貼文 =====
let live = []; // 來自 Firestore 的貼文（新到舊）
let loadError = false;
let tab = "all";
const grid = document.querySelector("#posts");

onSnapshot(
  query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(60)),
  (snap) => {
    loadError = false;
    live = snap.docs.map((d) => ({ id: d.id, ...d.data(), comments: null }));
    render();
  },
  (error) => {
    console.error("讀取貼文失敗：", error);
    loadError = true;
    render();
  },
);

// ===== 3. 畫面：卡片牆與分類 =====
const allPosts = () => [...live, ...seed];

function render() {
  const list = allPosts().filter((p) => tab === "all" || p.type === tab);
  const count = (p) => (p.seed ? p.comments.length : p.commentCount || 0);
  grid.innerHTML =
    (loadError ? '<p style="text-align:center;grid-column:1/-1">貼文暫時讀取不到，先顯示範例內容。</p>' : "") +
    list
      .map(
        (p, i) =>
          `<button class="pcard" data-id="${esc(p.id)}" style="--i:${i}" type="button">${
            p.img
              ? `<img src="${esc(p.img)}" alt="" ${i < 3 ? "" : 'loading="lazy" decoding="async"'}>`
              : '<div class="ph0" aria-hidden="true">🐾</div>'
          }<div class="pb"><span class="badge ${p.type}">${label[p.type]}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p><small>${esc(p.author)} ・ 💬 ${count(p)}</small></div></button>`,
      )
      .join("");
}

document.querySelectorAll("[data-t]").forEach((b) =>
  b.addEventListener("click", () => {
    tab = b.dataset.t;
    document.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    render();
  }),
);

const pd = document.querySelector("#post-dialog");
const vd = document.querySelector("#view-dialog");
const vb = document.querySelector("#view-body");
let stopComments = null; // 關閉內頁時停止監聽留言

document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
[pd, vd].forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target === d) d.close();
  }),
);
vd.addEventListener("close", () => {
  stopComments?.();
  stopComments = null;
});
document.querySelector("#new-post").addEventListener("click", () => pd.showModal());

// ===== 4. 發表貼文 =====
// 照片縮小後直接存成文字存進貼文（不需要 Firebase Storage）。限制約 400KB 以內。
const MAX_IMG = 400000;
const shrink = (file) =>
  new Promise((ok) => {
    if (!file || !file.size) return ok("");
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 640 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        let q = 0.75;
        let out = c.toDataURL("image/jpeg", q);
        while (out.length > MAX_IMG && q > 0.3) {
          q -= 0.1;
          out = c.toDataURL("image/jpeg", q);
        }
        ok(out.length > MAX_IMG ? "" : out);
      };
      im.onerror = () => ok("");
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });

const postForm = document.querySelector("#post-form");
postForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(postForm);
  const button = postForm.querySelector(".ah-send");
  button.disabled = true;
  button.textContent = "送出中⋯⋯";
  try {
    // 欄位名稱要和 Firestore 安全規則的白名單一致
    await addDoc(collection(db, "posts"), {
      type: f.get("type"),
      title: f.get("title").trim(),
      text: f.get("text").trim(),
      img: await shrink(f.get("img")),
      author: f.get("author").trim() || "匿名",
      commentCount: 0,
      createdAt: serverTimestamp(),
    });
    postForm.reset();
    pd.close();
    tab = "all";
    document.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.t === "all"));
    if (window.burst) burst(innerWidth / 2, innerHeight / 2);
  } catch (error) {
    console.error("發表失敗：", error);
    alert("發表失敗，請稍後再試。");
  } finally {
    button.disabled = false;
    button.textContent = "送出貼文";
  }
});

// ===== 5. 貼文內頁與留言 =====
function commentsHtml(list) {
  return list.map((c) => `<li><b>${esc(c.a)}</b>${esc(c.t)}</li>`).join("");
}

function view(p) {
  vb.innerHTML = `<span class="badge ${p.type}">${label[p.type]}</span><h2 id="vd-title">${esc(p.title)}</h2><small>${esc(p.author)}</small>${
    p.img ? `<img class="vi" src="${esc(p.img)}" alt="">` : ""
  }<p class="vt">${esc(p.text)}</p><h3>留言（<span id="cm-count">${p.seed ? p.comments.length : 0}</span>）</h3><ul class="cms" id="cm-list">${
    p.seed ? commentsHtml(p.comments) : ""
  }</ul>${
    p.seed
      ? '<p class="ah-note">這是範例貼文，不開放留言。</p>'
      : '<form id="cm-form"><input name="a" maxlength="12" placeholder="暱稱（選填）" aria-label="暱稱"><input name="t" required maxlength="120" placeholder="分享你的做法，或給對方打氣" aria-label="留言"><button class="ah-send" type="submit">留言</button></form>'
  }`;
  if (p.seed) return;

  // 即時讀取留言
  stopComments = onSnapshot(
    query(collection(db, "posts", p.id, "comments"), orderBy("createdAt", "asc"), limit(100)),
    (snap) => {
      const list = snap.docs.map((d) => d.data());
      vb.querySelector("#cm-count").textContent = list.length;
      vb.querySelector("#cm-list").innerHTML = commentsHtml(list);
    },
  );

  vb.querySelector("#cm-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const f = new FormData(form);
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      // 新增留言，同時把貼文的留言數 +1（一起成功或一起失敗）
      const batch = writeBatch(db);
      batch.set(doc(collection(db, "posts", p.id, "comments")), {
        a: f.get("a").trim() || "匿名",
        t: f.get("t").trim(),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, "posts", p.id), { commentCount: increment(1) });
      await batch.commit();
      form.reset();
      if (window.burst) burst(innerWidth / 2, innerHeight / 2);
    } catch (error) {
      console.error("留言失敗：", error);
      alert("留言失敗，請稍後再試。");
    } finally {
      button.disabled = false;
    }
  });
}

grid.addEventListener("click", (e) => {
  const c = e.target.closest(".pcard");
  if (!c) return;
  const p = allPosts().find((x) => String(x.id) === c.dataset.id);
  if (!p) return;
  stopComments?.();
  view(p);
  vd.showModal();
});

// ===== 6. 社群連結提示 =====
const notice = document.querySelector("#notice");
document.querySelectorAll("[data-page]").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelector("#notice-text").textContent = `${b.dataset.page}尚未設定，將於後續製作時接上。`;
    notice.showModal();
  }),
);
document.querySelector("#close-notice").addEventListener("click", () => notice.close());

render();
