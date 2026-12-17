// ===== 預約區展開／收合 =====
const bookingToggle = document.querySelector("#booking-toggle");
const bookingPanel = document.querySelector("#booking-panel");
// 主視覺的「預約志工」：捲到預約區並自動展開
document.querySelector(".hero-book").addEventListener("click", (event) => {
  event.preventDefault();
  if (bookingToggle.getAttribute("aria-expanded") !== "true") bookingToggle.click();
  document.querySelector("#booking").scrollIntoView({ behavior: "smooth", block: "center" });
});

bookingToggle.addEventListener("click", () => {
  const expanded = bookingToggle.getAttribute("aria-expanded") === "true";
  bookingToggle.setAttribute("aria-expanded", String(!expanded));
  bookingPanel.hidden = expanded;
  bookingToggle.querySelector("span").textContent = expanded ? "＋" : "−";
});

// ===== 活動照片輪播：滑動、按鈕與鍵盤皆可操作 =====
const track = document.querySelector("#memory-track");
const previous = document.querySelector("#memory-prev");
const next = document.querySelector("#memory-next");
const carouselReducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function movePhoto(direction) {
  // 一步 = 一張卡片寬 + 實際的間距（間距由 CSS 的 --gap 決定）
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  const distance =
    track.querySelector(".memory-card").getBoundingClientRect().width + gap;
  track.scrollBy({
    left: direction * distance,
    behavior: carouselReducedMotion.matches ? "instant" : "smooth",
  });
}

function updateArrows() {
  previous.disabled = track.scrollLeft < 2;
  next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
}
previous.addEventListener("click", () => movePhoto(-1));
next.addEventListener("click", () => movePhoto(1));
track.addEventListener("scroll", updateArrows, {
  passive: true,
});
window.addEventListener("resize", updateArrows);
track.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    movePhoto(event.key === "ArrowLeft" ? -1 : 1);
  }
});
updateArrows();

// ===== 志工日常工作：滾動導覽 01 → 02 → 03 =====
// 往下滑時圓圈轉一圈、內容換成下一項；減少動態效果時保留完整列表。
(function tour() {
  const tasks = document.querySelector(".tasks");
  const items = [...document.querySelectorAll(".tasks .task")];
  if (!tasks || !items.length || carouselReducedMotion.matches) return;

  const section = document.createElement("section");
  section.className = "tour";
  section.setAttribute("aria-hidden", "true"); // 完整列表仍留給螢幕閱讀器
  section.innerHTML = `
    <div class="tour-stick">
      <h2>志工日常工作</h2>
      <div class="tour-task">
        <div class="task-photo"></div>
        <div class="task-copy"></div>
      </div>
      <div class="tour-hint"><span>往下滑</span><i>↓</i></div>
    </div>`;
  tasks.before(section);
  tasks.classList.add("has-tour");

  const photo = section.querySelector(".task-photo");
  const copy = section.querySelector(".task-copy");
  let current = -1;

  function show(index) {
    if (index === current) return;
    const first = current === -1;
    current = index;
    const task = items[index];
    photo.innerHTML = task.querySelector(".task-photo").innerHTML;
    // 圓圈裡的圖片在這裡一定要先載入，不能再延遲
    photo.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
    if (first) {
      copy.innerHTML = task.querySelector(".task-copy").innerHTML;
      return;
    }
    photo.classList.remove("spin");
    void photo.offsetWidth; // 重新啟動旋轉動畫
    photo.classList.add("spin");
    copy.classList.add("swap");
    setTimeout(() => {
      copy.innerHTML = task.querySelector(".task-copy").innerHTML;
      copy.classList.remove("swap");
    }, 350);
  }

  function update() {
    const stick = section.firstElementChild.offsetHeight;
    const range = section.offsetHeight - stick;
    const progress = (scrollY - section.offsetTop) / range;
    const index = progress < 0.3 ? 0 : progress < 0.62 ? 1 : 2;
    section.classList.toggle("at-end", index === 2);
    show(index);
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

// ===== 常見問題：展開／收合 =====
const faq = document.querySelector(".faq");
const faqToggle = document.querySelector("#faq-toggle");
faqToggle.addEventListener("click", () => {
  const open = faqToggle.getAttribute("aria-expanded") === "true";
  faqToggle.setAttribute("aria-expanded", String(!open));
  faq.classList.toggle("closed", open);
  faqToggle.querySelector("span").textContent = open ? "＋" : "−";
});

// ===== 尚未設定的連結 =====
const notice = document.querySelector("#notice");
document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector("#notice-text").textContent =
      `${button.dataset.page}尚未設定，將於後續製作時接上。`;
    notice.showModal();
  });
});
document
  .querySelector("#close-notice")
  .addEventListener("click", () => notice.close());
