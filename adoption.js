const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

// ===== 開場：橘線與狗狗左右掃過 =====
// 線的上端固定在 header 下方，下端綁在狗狗身上。
// 線右邊顯示 A（領養資訊），左邊顯示 B（你準備好了嗎？）。
(function swing() {
  const stage = document.querySelector("#swing");
  const dog = document.querySelector("#swing-dog");
  const lineSvg = document.querySelector("#swing-line");
  const line = lineSvg.querySelector("line");
  const textA = stage.querySelector(".swing-a");
  const textB = stage.querySelector(".swing-b");

  // 項圈（牽繩綁的位置）在狗狗圖片中的相對位置，面向右邊時
  const COLLAR_X = 0.651;
  const COLLAR_Y = 0.5;

  const HOLD = 1000; // 開始前停在左邊
  const MOVE = 4200; // 單程時間
  const PAUSE = 250; // 在兩端轉身的時間
  const CYCLE = 2 * (MOVE + PAUSE);

  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // time: 0 = 在左邊面向右；回傳 { p: 0~1 位置, s: 1~-1 朝向 }
  function state(time) {
    const t = time % CYCLE;
    if (t < MOVE) return { p: ease(t / MOVE), s: 1 };
    if (t < MOVE + PAUSE) {
      return { p: 1, s: Math.cos(((t - MOVE) / PAUSE) * Math.PI) };
    }
    if (t < 2 * MOVE + PAUSE) {
      return { p: 1 - ease((t - MOVE - PAUSE) / MOVE), s: -1 };
    }
    return { p: 0, s: -Math.cos(((t - 2 * MOVE - PAUSE) / PAUSE) * Math.PI) };
  }

  function draw({ p, s }) {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const dw = dog.offsetWidth;
    const dh = dog.offsetHeight;
    const edge = dw * 0.32; // 狗狗中心離邊緣的距離，小一點就能走得更靠邊
    const centerX = edge + p * (W - edge * 2);
    const top = H - dh - 8;

    // 狗狗：位置 + 水平翻轉（s 由 1 慢慢變 -1，就是轉身）
    dog.style.translate = `${centerX - dw / 2}px ${top}px`;
    dog.style.scale = `${s} 1`;

    // 牽繩綁在項圈；轉身時項圈位置跟著 s 一起移動
    const hx = centerX + (COLLAR_X - 0.5) * dw * s;
    const hy = top + COLLAR_Y * dh;
    const ax = W * (0.1 + p * 0.8); // 線的上端：兩端都靠邊，文字才不會被線擋住
    const bx = ax + ((hx - ax) * H) / hy; // 線延長到底部
    line.setAttribute("x1", ax);
    line.setAttribute("y1", 0);
    line.setAttribute("x2", hx);
    line.setAttribute("y2", hy);

    textA.style.clipPath = `polygon(${ax}px 0, ${W}px 0, ${W}px ${H}px, ${bx}px ${H}px)`;
    textB.style.clipPath = `polygon(0 0, ${ax}px 0, ${bx}px ${H}px, 0 ${H}px)`;
  }

  let frame = 0;
  let start = 0;
  function tick(now) {
    if (!start) start = now;
    const elapsed = now - start;
    draw(elapsed < HOLD ? { p: 0, s: 1 } : state(elapsed - HOLD));
    frame = requestAnimationFrame(tick);
  }

  function run() {
    cancelAnimationFrame(frame);
    start = 0;
    if (reduceMotion.matches) {
      // 靜態：線與狗狗停在左邊，只顯示 A
      stage.classList.remove("live");
      draw({ p: 0, s: 1 });
      textA.style.clipPath = "none";
      return;
    }
    stage.classList.add("live");
    frame = requestAnimationFrame(tick);
  }

  // 離開畫面時暫停，節省效能
  new IntersectionObserver(([entry]) => {
    if (reduceMotion.matches) return;
    if (entry.isIntersecting) {
      if (!frame) run();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      start = 0;
    }
  }).observe(stage);

  addEventListener("resize", () => {
    if (reduceMotion.matches) run();
  });
  reduceMotion.addEventListener("change", run);
  run();
})();

// ===== 滾動導覽：01 → 02 → 03 =====
(function tour() {
  const wrap = document.querySelector("#adopt-tour");
  const panels = [...wrap.querySelectorAll(".adoption-panel")];
  let dots = null;
  let hint = null;
  let current = -1;

  function show(index) {
    if (index === current) return;
    current = index;
    panels.forEach((panel, i) => {
      panel.classList.toggle("active", i === index);
      panel.classList.toggle("passed", i < index);
      panel.setAttribute("aria-hidden", String(i !== index));
    });
    dots.querySelectorAll("button").forEach((button, i) =>
      button.classList.toggle("on", i === index),
    );
  }

  function update() {
    const stage = wrap.firstElementChild;
    const range = wrap.offsetHeight - stage.offsetHeight;
    const stuckAt = parseFloat(getComputedStyle(stage).top) || 0;
    const progress = (stuckAt - wrap.getBoundingClientRect().top) / range;
    show(progress < 0.3 ? 0 : progress < 0.62 ? 1 : 2);
  }

  function enable() {
    if (reduceMotion.matches) {
      wrap.classList.remove("tour-on");
      dots?.remove();
      hint?.remove();
      dots = null;
      hint = null;
      current = -1;
      panels.forEach((panel) => {
        panel.classList.remove("active", "passed");
        panel.removeAttribute("aria-hidden");
      });
      return;
    }
    wrap.classList.add("tour-on");
    if (!dots) {
      dots = document.createElement("nav");
      dots.className = "adopt-dots";
      dots.setAttribute("aria-label", "步驟");
      dots.innerHTML = panels
        .map((_, i) => `<button type="button">0${i + 1}</button>`)
        .join("");
      wrap.firstElementChild.append(dots);
      hint = document.createElement("div");
      hint.className = "adopt-hint";
      hint.setAttribute("aria-hidden", "true");
      hint.innerHTML = "<span>往下滑</span><i>↓</i>";
      wrap.firstElementChild.append(hint);
      // 點圓點：捲到對應的位置
      dots.querySelectorAll("button").forEach((button, i) =>
        button.addEventListener("click", () => {
          const range = wrap.offsetHeight - wrap.firstElementChild.offsetHeight;
          const top =
            wrap.getBoundingClientRect().top + scrollY + range * [0.1, 0.46, 0.85][i];
          scrollTo({ top, behavior: "smooth" });
        }),
      );
    }
    update();
  }

  addEventListener("scroll", () => !reduceMotion.matches && update(), {
    passive: true,
  });
  addEventListener("resize", () => !reduceMotion.matches && update());
  reduceMotion.addEventListener("change", enable);
  enable();
})();

// ===== 尚未設定的社群連結 =====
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

// ===== 領養聯絡表單 =====
const adoptionFormDialog = document.querySelector("#adoption-form-dialog");

const adoptionContactForm = document.querySelector("#adoption-contact-form");

const adoptionFormResult = document.querySelector("#adoption-form-result");

// 開啟表單
document.querySelector("#open-adoption-form").addEventListener("click", () => {
  adoptionFormResult.textContent = "";
  scrollTo(0, 0); // 先回到頁面最上面，表單才不會跑到看不見的地方
  adoptionFormDialog.showModal();
  adoptionFormDialog.scrollTop = 0;
});

// 關閉表單，也支援鍵盤 Esc
document.querySelector("#close-adoption-form").addEventListener("click", () => {
  adoptionFormDialog.close();
});

// 送出表單的動作在 adoption-firebase.js（資料存進 Firebase Firestore）

