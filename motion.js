/* =====================================================
   狗等了｜共用動態效果
   對應樣式：motion.css
   目錄
   1. 初始設定
   2. 手繪愛心            window.burst(x, y)
   3. 換頁轉場            window.pageGo(url)
   4. 捲動浮現
   5. 領養表單的骨頭雨
   6. 滑鼠軌跡
   7. 導覽列（漢堡選單、header 高度）
   8. 啟動
   ===================================================== */
(() => {
  /* ===== 1. 初始設定 ===== */
  const root = document.documentElement;
  const store = sessionStorage;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 換頁後第一個畫面：先蓋住頁面，等轉場遮罩接手
  let arrived = false;
  try {
    arrived = store.getItem("arrive") === "1";
    store.removeItem("arrive");
  } catch (e) {}
  if (!reduced && arrived) root.classList.add("arr");

  /* ===== 2. 手繪愛心 ===== */
  const HEART_COLORS = ["#ff7a1a", "#ff8fa3", "#ffd95e", "#ff6a5a"];
  const HEART_SVG = (color) =>
    `<svg viewBox="0 0 100 92"><path d="M50 86C22 66 6 50 9 31C12 13 37 7 50 27C63 5 89 12 91 32C93 51 76 67 50 86Z" fill="${color}" stroke="#3a2013" stroke-width="6" stroke-linejoin="round"/><path d="M24 27C27 20 34 18 39 21" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/></svg>`;

  window.burst = (x, y) => {
    if (reduced) return;

    // 9 顆大小不一的愛心
    for (let i = 0; i < 9; i++) {
      const heart = document.createElement("span");
      const size = 24 + Math.random() * 30;
      heart.className = "heart";
      heart.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;--x:${Math.random() * 240 - 120}px;--y:${-110 - Math.random() * 140}px;--rot:${Math.random() * 60 - 30}deg;animation-delay:${i * 0.05}s`;
      heart.innerHTML = HEART_SVG(HEART_COLORS[i % 4]);
      document.body.append(heart);
      setTimeout(() => heart.remove(), 1900);
    }

    // 8 條放射短線
    for (let i = 0; i < 8; i++) {
      const dash = document.createElement("i");
      dash.className = "dash";
      dash.style.cssText = `left:${x}px;top:${y}px;--a:${i * 45 + Math.random() * 20}deg`;
      document.body.append(dash);
      setTimeout(() => dash.remove(), 700);
    }
  };

  /* ===== 3. 換頁轉場 ===== */
  function setupTransition() {
    const overlay = document.createElement("div");
    overlay.id = "tx";
    overlay.setAttribute("aria-hidden", "true");

    const dog = document.createElement("img");
    dog.src = "assets/page-transition.webp";
    dog.alt = "";
    overlay.append(dog);
    root.append(overlay);

    const duration = 1300; // 狗狗跑過畫面的時間（毫秒）
    let navigating = false;
    overlay.style.setProperty("--travel-duration", `${duration}ms`);

    // 新頁：先用不透明遮罩，圖片與字型就緒後再揭開
    if (arrived) {
      overlay.style.transition = "none";
      overlay.classList.add("on");
      void overlay.offsetWidth;
      root.classList.remove("arr");

      const images = [...document.images].filter((img) => img.loading !== "lazy");
      const ready = Promise.allSettled([
        document.fonts.ready,
        ...images.map((img) => img.decode()),
      ]);
      Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 2000))]).then(() =>
        requestAnimationFrame(() => {
          overlay.style.transition = "";
          requestAnimationFrame(() => overlay.classList.remove("on"));
        }),
      );
    }

    // 播放轉場，結束後換頁
    async function go(destination) {
      if (navigating) return;
      navigating = true;

      const prefetch = document.createElement("link");
      prefetch.rel = "prefetch";
      prefetch.href = destination.href;
      document.head.append(prefetch);

      overlay.classList.add("on");
      // 等待 GIF 解碼；載入較慢時也會繼續換頁
      await Promise.race([
        dog.decode().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
      dog.className = "r1";
      setTimeout(() => {
        try { store.setItem("arrive", "1"); } catch (e) {}
        location.href = destination.href;
      }, duration);
    }

    // 其他腳本（例如狗狗卡片）也能呼叫：pageGo("adoption.html")
    window.pageGo = (href) => go(new URL(href, location.href));

    // 一般連結：同站 .html 頁面才播放轉場
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (
        !link || event.defaultPrevented || event.button ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        link.target || link.hasAttribute("download")
      ) return;

      const destination = new URL(link.href, location.href);
      if (
        destination.origin !== location.origin ||
        destination.pathname === location.pathname ||
        !/\.html$|\/$/.test(destination.pathname)
      ) return;

      event.preventDefault();
      go(destination);
    });

    // 按瀏覽器「上一頁」回來時，清掉轉場畫面
    addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      overlay.classList.remove("on");
      dog.className = "";
      root.classList.remove("arr");
      navigating = false;
    });
  }

  /* ===== 4. 捲動浮現 =====
     [選擇器, 動畫 class]：進入畫面時播放，每個只播一次 */
  function setupReveal() {
    const targets = [
      [".waiting .intro", "rv rv-l"],
      [".counter", "rv rv-r"],
      [".footer-dog", "rv rv-f"],
      [".preparation-card", "rv rv-u"],
      [".faq", "rv rv-u"],
      [".memories", "rv rv-u"],
      [".adoption-action", "rv rv-p"],
    ];

    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }),
      { threshold: 0.2 },
    );

    targets.forEach(([selector, classes]) =>
      document.querySelectorAll(selector).forEach((el, i) => {
        el.classList.add(...classes.split(" "));
        el.style.setProperty("--d", (i % 3) * 0.12 + "s");
        observer.observe(el);
      }),
    );
  }

  /* ===== 5. 領養表單的骨頭雨 ===== */
  let rain = null;

  function stopRain() {
    if (!rain) return;
    clearInterval(rain.timer);
    rain.box.remove();
    rain = null;
  }

  document.addEventListener(
    "click",
    (event) => {
      if (reduced || !event.target.closest("#open-adoption-form")) return;
      stopRain();

      // 放在 top layer，會在表單後面
      const box = document.createElement("div");
      box.className = "bones";
      box.setAttribute("popover", "manual");
      box.setAttribute("aria-hidden", "true");
      document.body.append(box);
      try { box.showPopover(); } catch (e) {}

      let count = 0;
      const timer = setInterval(() => {
        if (count++ > 55) return clearInterval(timer);
        const bone = document.createElement("i");
        bone.className = "bone";
        bone.style.cssText = `left:${Math.random() * 100}%;width:${70 + Math.random() * 110}px;--r0:${Math.random() * 360}deg;--t:${2.5 + Math.random() * 2.5}s;--r:${Math.random() * 720 - 360}deg`;
        bone.addEventListener("animationend", () => bone.remove());
        box.append(bone);
      }, 90);
      rain = { box, timer };
    },
    true,
  );

  /* ===== 6. 滑鼠軌跡：沿移動方向留下腳印，左右交替、保持間距 ===== */
  function setupTrail() {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const layer = document.createElement("div");
    layer.id = "trail";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);

    const SPACING = 46; // 腳印間距（px）
    let lastX = null;
    let lastY = null;
    let side = 1;

    document.addEventListener("pointermove", (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      if (lastX === null) {
        lastX = event.clientX;
        lastY = event.clientY;
        return;
      }

      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      if (Math.hypot(dx, dy) < SPACING) return; // 滑鼠停止或太慢就不產生

      const angle = Math.atan2(dy, dx);
      const x = event.clientX + Math.cos(angle + Math.PI / 2) * 9 * side;
      const y = event.clientY + Math.sin(angle + Math.PI / 2) * 9 * side;
      side = -side;
      lastX = event.clientX;
      lastY = event.clientY;

      const paw = document.createElement("i");
      paw.className = "paw-t";
      paw.style.cssText = `left:${x}px;top:${y}px;rotate:${(angle * 180) / Math.PI + 90}deg`;
      paw.addEventListener("animationend", () => paw.remove());
      layer.append(paw);
    });
    document.addEventListener("pointerleave", () => { lastX = null; });
  }

  /* ===== 7. 導覽列：漢堡選單與 header 高度 ===== */
  function setupHeader() {
    const header = document.querySelector(".header");
    if (!header) return;

    // 其他腳本與樣式可用 var(--header-h)
    const syncHeight = () =>
      root.style.setProperty("--header-h", header.offsetHeight + "px");
    syncHeight();
    addEventListener("resize", syncHeight);

    const toggle = header.querySelector(".nav-toggle");
    if (!toggle) return;

    const setOpen = (open) => {
      header.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open);
      toggle.setAttribute("aria-label", open ? "關閉選單" : "開啟選單");
    };
    toggle.addEventListener("click", () => setOpen(!header.classList.contains("open")));
    document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
    document.addEventListener("click", (e) => !header.contains(e.target) && setOpen(false));
    header.querySelectorAll("nav a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    matchMedia("(min-width:1001px)").addEventListener("change", () => setOpen(false));
  }

  /* ===== 8. 啟動 ===== */
  addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#adoption-form-dialog");
    if (form) form.addEventListener("close", stopRain);

    setupHeader(); // 漢堡選單不受「減少動態」影響，功能必須保留
    if (reduced) return;

    setupTransition();
    setupTrail();
    setupReveal();
  });
})();
