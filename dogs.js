/* =====================================================
   狗等了｜認識狗狗
   目錄
   1. 狗狗資料      [名字, 年齡, 性別, 體型, 個性標籤, 與其他狗相處, 狀態, 照片檔名]
   2. 小卡片與篩選
   3. 點擊放大與翻面
   4. 社群連結提示
   ===================================================== */

/* ===== 1. 狗狗資料 ===== */
const dogs = [
  [
    "豆花",
    2,
    "女生",
    "中型",
    ["親人", "喜歡散步"],
    "可以，初次見面需慢慢熟悉",
    "等待領養",
    "douhua",
  ],
  [
    "阿黑",
    3,
    "男生",
    "中型",
    ["親人", "活潑"],
    "可以，喜歡與其他狗一起玩",
    "等待領養",
    "ahei",
  ],
  [
    "奶茶",
    1,
    "女生",
    "小型",
    ["慢熟", "溫柔"],
    "需要時間適應，適合溫和的狗狗",
    "等待領養",
    "milk-tea",
  ],
  [
    "饅頭",
    5,
    "男生",
    "大型",
    ["穩定", "喜歡散步"],
    "可以，與其他狗相處較平靜",
    "等待領養",
    "mantou",
  ],
  [
    "芝麻",
    2,
    "女生",
    "中型",
    ["親人", "慢熟"],
    "需先安排見面，觀察互動情況",
    "等待領養",
    "sesame",
  ],
  [
    "布丁",
    4,
    "男生",
    "小型",
    ["活潑", "喜歡散步"],
    "可以，但互動時容易太興奮",
    "媒合中",
    "pudding",
  ],
];

/* ===== 2. 小卡片與篩選 ===== */
const grid = document.querySelector("#dog-grid");
const CARD_RATIO = 1.3926; // 背面卡片 726:1011 的高寬比

// 前 3 張（第一排）直接載入，其餘才 lazy
function card(dog, index, order) {
  const [name, age, gender, size, tags, , , photo] = dog;
  const lazy = order >= 3 ? ' loading="lazy" decoding="async"' : "";
  return `
    <article class="dcard" data-i="${index}" style="--i:${order}" tabindex="0" role="button"
      aria-label="${name}，點擊放大看更多資訊">
      <div class="photo-slot">
        <div class="ph">
          <img src="assets/${photo}.webp" alt="${name}的照片"${lazy}>
        </div>
      </div>
      <div class="fbar">
        <h3>${name}</h3>
        <p>${age}歲 ｜ ${gender} ｜ ${size}</p>
        <div class="tags">${tags.map((t) => `<span>${t}</span>`).join("")}</div>
        <span class="go" aria-hidden="true">↗</span>
      </div>
    </article>`;
}

function render(filter = "全部") {
  let order = 0;
  grid.innerHTML = dogs
    .map((dog, i) =>
      filter === "全部" || dog[4].includes(filter) ? card(dog, i, order++) : "",
    )
    .join("");
  document.querySelector("#results").textContent =
    `顯示 ${grid.children.length} 隻狗狗`;
}

document.querySelectorAll("[data-filter]").forEach((button) =>
  button.addEventListener("click", () => {
    document
      .querySelectorAll("[data-filter]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    // 卡片變少時頁面會變短，瀏覽器可能跟著改捲動位置；把標籤的位置補回原處，標籤就不會跳動
    const bar = document.querySelector(".filters");
    const before = bar.getBoundingClientRect().top;
    render(button.dataset.filter);
    scrollBy(0, bar.getBoundingClientRect().top - before);
  }),
);

/* ===== 3. 點擊放大與翻面 =====
   冒出愛心 → 小卡片放大飛到畫面中間 → 途中翻到背面看完整資訊。
   按「我要領養牠」：先把卡片縮回關掉，再播放轉場換頁。 */
function openZoom(source, x, y) {
  if (document.querySelector(".zoom")) return;

  const [name, age, gender, size, tags, compat, status, photo] =
    dogs[Number(source.dataset.i)];
  const number = String(Number(source.dataset.i) + 1).padStart(3, "0");
  const from = source.getBoundingClientRect();

  const zoom = document.createElement("div");
  zoom.className = "zoom";
  zoom.innerHTML = `
    <div class="zshade"></div>
    <div class="zcard" role="dialog" aria-modal="true" aria-label="${name}的資料">
      <div class="zflip">
        <div class="zface zfront">${source.innerHTML}</div>
        <div class="zface zback">
          <button class="zx" type="button" aria-label="關閉">×</button>
          <h3 class="zn">${name}</h3>
          <span class="zs ${status === "媒合中" ? "matching" : ""}">${status}</span>
          <div class="zph"><img src="assets/${photo}.webp" alt="${name}的照片"></div>
          <p class="zm">${age}歲 / ${gender} / ${size}犬</p>
          <p class="zl zl1"><b>特性｜</b>${tags.join("、")}</p>
          <p class="zl zl2"><b>相處｜</b>${compat}</p>
          <p class="zt">資料為示意，實際請洽工作人員。</p>
          <a class="zadopt" href="adoption.html"><span>我要領養牠 →</span></a>
          <span class="zno">NO · ${number}</span>
        </div>
      </div>
    </div>`;

  const box = zoom.querySelector(".zcard");
  const place = (left, top, width, height) =>
    Object.assign(box.style, {
      left: left + "px",
      top: top + "px",
      width: width + "px",
      height: height + "px",
    });

  place(from.left, from.top, from.width, from.height);
  document.body.append(zoom);
  source.style.visibility = "hidden";
  document.body.style.overflow = "hidden";
  if (window.burst) burst(x, y);

  // 放大後的位置：放在 header 下方，header 永遠在卡片前面
  const headerBottom = document.querySelector(".header")?.getBoundingClientRect().bottom || 0;
  const room = innerHeight - headerBottom - 24;
  const width = Math.min(innerWidth * 0.94, 600, room / CARD_RATIO);
  const height = width * CARD_RATIO;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      place((innerWidth - width) / 2, headerBottom + 12 + (room - height) / 2, width, height);
      zoom.classList.add("open");
      // iPhone 的瀏覽器翻到背面時，正面的字會透出來；翻到一半就把正面整個拿掉
      flipTimer = setTimeout(() => (zoom.querySelector(".zfront").style.display = "none"), 420);
    }),
  );
  let flipTimer = 0;

  // 關閉：翻回正面並縮回原位，結束後才移除；done 可接著做下一件事
  let closing = false;
  function close(done) {
    if (closing) return;
    closing = true;
    clearTimeout(flipTimer);
    zoom.querySelector(".zfront").style.display = ""; // 翻回正面前先把正面放回來
    const back = source.getBoundingClientRect();
    zoom.classList.remove("open");
    place(back.left, back.top, back.width, back.height);
    document.removeEventListener("keydown", onKey);
    setTimeout(() => {
      zoom.remove();
      source.style.visibility = "";
      document.body.style.overflow = "";
      if (done) done();
      else source.focus({ preventScroll: true });
    }, 850);
  }
  const onKey = (event) => event.key === "Escape" && close();
  document.addEventListener("keydown", onKey);

  zoom.querySelector(".zshade").onclick = () => close();
  zoom.querySelector(".zx").onclick = () => close();
  zoom.querySelector(".zadopt").addEventListener("click", (event) => {
    event.preventDefault(); // 交給下面處理：先關卡片，再換頁
    const href = event.currentTarget.href;
    close(() => (window.pageGo ? pageGo(href) : (location.href = href)));
  });
}

grid.addEventListener("click", (event) => {
  const source = event.target.closest(".dcard");
  if (source) openZoom(source, event.clientX, event.clientY);
});

grid.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !event.target.classList.contains("dcard")) return;
  const r = event.target.getBoundingClientRect();
  openZoom(event.target, r.left + r.width / 2, r.top + r.height / 2);
});

/* ===== 4. 社群連結提示 ===== */
const notice = document.querySelector("#notice");
document.querySelectorAll("[data-page]").forEach((button) =>
  button.addEventListener("click", () => {
    document.querySelector("#notice-text").textContent =
      `${button.dataset.page}尚未設定，將於後續製作時接上。`;
    notice.showModal();
  }),
);
document.querySelector("#close-notice").addEventListener("click", () => notice.close());

render();
