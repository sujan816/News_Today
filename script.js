
let DAYS = [];
let ARCHIVE_ARTICLES = [];
let currentDay = 10; // Dec 10, 2026
let activeCategory = "all";
let searchQuery = "";

const paperSheet = document.getElementById("paperSheet");
const dayViewport = document.getElementById("dayViewport");
const datelineText = document.getElementById("datelineText");
const editionVolume = document.getElementById("editionVolume");
const mainNewsBar = document.getElementById("mainNewsBar");
const filterNotice = document.getElementById("filterNotice");
const filterLabel = document.getElementById("filterLabel");
const leftGutter = document.getElementById("leftGutter");
const rightGutter = document.getElementById("rightGutter");
const searchInput = document.getElementById("searchInput");

function getArticleDay(article) {
  if (typeof article.day === "number") return article.day;
  const match = String(article.id || "").match(/^d(\d+)-/);
  return match ? Number(match[1]) : null;
}

function loadNewsDataFromGlobals() {
  DAYS =
    window.NEWS_DAYS ||
    (typeof NEWS_DAYS !== "undefined" ? NEWS_DAYS : null) ||
    [];

  ARCHIVE_ARTICLES =
    window.NEWS_ARCHIVE ||
    (typeof NEWS_ARCHIVE !== "undefined" ? NEWS_ARCHIVE : null) ||
    window.ARCHIVE_ARTICLES ||
    (typeof ARCHIVE_ARTICLES !== "undefined" && ARCHIVE_ARTICLES.length ? ARCHIVE_ARTICLES : []) ||
    [];
}

function fallbackNewsPhoto(label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500">
    <rect width="100%" height="100%" fill="#dfd8c8"/>
    <rect x="12" y="12" width="776" height="476" fill="none" stroke="#171512" stroke-width="2"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
      font-family="Georgia, serif" font-size="22" fill="#171512">${label}</text>
  </svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function photoTag(src, alt, cls) {
  const fb = fallbackNewsPhoto("ARCHIVAL WIRE PHOTO");
  return `<img src="${src}" alt="${alt.replace(/"/g, "&quot;")}" class="bw-photo ${cls}" onerror="this.onerror=null;this.src='${fb}';" />`;
}

function goToDay(targetDay, direction = "none") { 
  if (targetDay < 1 || targetDay > 10 || targetDay === currentDay) return;
  currentDay = targetDay;
  searchQuery = "";
  searchInput.value = "";

  paperSheet.classList.remove("slide-next", "slide-prev");
  void paperSheet.offsetWidth;
  if (direction === "next") paperSheet.classList.add("slide-next");
  if (direction === "prev") paperSheet.classList.add("slide-prev");

  renderEdition();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderHeaderAndMainBar(dayStories) {
  const dayInfo = DAYS.find((d) => d.day === currentDay);
  if (dayInfo) {
    datelineText.textContent = dayInfo.fullDate;
    editionVolume.textContent = dayInfo.vol;
  }

  const lead = dayStories[0];
  if (lead) {
    mainNewsBar.dataset.id = lead.id;
    mainNewsBar.innerHTML = `
      <span class="main-news-tag">MAIN NEWS OF DEC ${currentDay}</span>
      <span class="main-news-headline">${lead.headline} — ${lead.deck}</span>
    `;
  } else {
    mainNewsBar.innerHTML = "";
  }

  leftGutter.classList.toggle("disabled", currentDay <= 1);
  rightGutter.classList.toggle("disabled", currentDay >= 10);
}

function renderEdition() {
  loadNewsDataFromGlobals();

  if (ARCHIVE_ARTICLES.length === 0) {
    dayViewport.innerHTML = `
      <div style="padding: 36px 20px; border: 2px dashed #171512; text-align: center; font-family: monospace;">
        <strong>0 stories loaded from news.js.</strong><br><br>
        Please verify <code>news.js</code> is saved in the same folder as <code>index.html</code>.
      </div>
    `;
    return;
  }

  const dayStories = ARCHIVE_ARTICLES.filter((a) => getArticleDay(a) === currentDay);
  renderHeaderAndMainBar(dayStories);

  const isSearching = searchQuery.trim() !== "";
  const isFiltered = activeCategory !== "all" || isSearching;

  if (isFiltered) {
    let list;
    if (isSearching) {
      const q = searchQuery.trim().toLowerCase();
      list = ARCHIVE_ARTICLES.filter(
        (a) =>
          a.headline.toLowerCase().includes(q) ||
          a.deck.toLowerCase().includes(q) ||
          a.sectionLabel.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      );
      filterLabel.textContent = `SEARCH RESULTS FOR "${searchQuery.toUpperCase()}" (${list.length} FOUND)`;
    } else {
      list = dayStories.filter((a) => a.category === activeCategory);
      filterLabel.textContent = `DEC ${currentDay}, 2026 • SECTION: ${activeCategory.toUpperCase()} (${list.length} STORIES)`;
    }

    filterNotice.classList.remove("hidden");
    renderFilteredStories(list);
    return;
  }

  filterNotice.classList.add("hidden");
  renderFullDayDownslide(dayStories);
}

function renderFullDayDownslide(dayStories) {
  if (dayStories.length === 0) {
    dayViewport.innerHTML = `<p style="padding: 30px; text-align: center;">No stories loaded for December ${currentDay}.</p>`;
    return;
  }

  const lead = dayStories[0];
  const rest = dayStories.slice(1);
  const dayInfo = DAYS.find((d) => d.day === currentDay);

  const standardSections = [
    { key: "nepal", title: "NATIONAL NEWS (NEPAL)" },
    { key: "world", title: "WORLD & INTERNATIONAL" },
    { key: "business", title: "BUSINESS & ECONOMY" },
    { key: "science", title: "SCIENCE & TECHNOLOGY" },
    { key: "opinion", title: "OPINION & EDITORIAL" },
    { key: "sports", title: "SPORTS & ATHLETICS" },
    { key: "culture", title: "ARTS & CULTURE" },
    { key: "lifestyle", title: "LIFESTYLE & HEALTH" }
  ];

  const sectionHtml = standardSections
    .map((sec) => {
      const items = rest.filter((s) => s.category === sec.key);
      if (items.length === 0) return "";
      return `
        <section class="downslide-section">
          <div class="section-band">
            <span>${sec.title}</span>
            <span>DEC ${currentDay}, 2026</span>
          </div>
          <div class="multi-col-stories">
            ${items
              .map(
                (item) => `
              <article class="print-col-card" data-id="${item.id}">
                <div class="col-kicker">${item.sectionLabel} • PAGE ${item.pageRef}</div>
                <h3 class="col-headline">${item.headline}</h3>
                ${photoTag(item.image, item.headline, "col-photo")}
                <p class="col-body drop-cap">${item.paragraphs[0]}</p>
              </article>
            `
              )
              .join("")}
          </div>
        </section>
      `;
    })
    .join("");

  dayViewport.innerHTML = `
    <div class="broadsheet-columns">
      <div class="primary-column-area">
        <article class="banner-story" data-id="${lead.id}">
          <div class="banner-kicker">FRONT PAGE LEAD • ${lead.sectionLabel} • PAGE ${lead.pageRef}</div>
          <h2 class="banner-headline">${lead.headline}</h2>
          <div class="lead-split">
            <div>
              <p class="lead-copy-deck">${lead.deck}</p>
              <div class="byline-print">${lead.byline}</div>
              <p class="lead-text drop-cap">${lead.paragraphs[0]}</p>
              ${lead.paragraphs[1] ? `<p class="lead-text">${lead.paragraphs[1]}</p>` : ""}
            </div>
            <div>
              ${photoTag(lead.image, lead.headline, "lead-photo")}
              <div class="photo-caption">${lead.caption}</div>
            </div>
          </div>
        </article>
        ${sectionHtml}
      </div>

      <aside class="sidebar-column">
        <div class="boxed-panel">
          <h2 class="panel-heading">DEC ${currentDay} PAGE INDEX</h2>
          <ul class="index-list">
            ${dayStories
              .map(
                (s) => `
              <li data-id="${s.id}">
                <span>${s.category.toUpperCase()}: ${s.headline.slice(0, 24)}…</span>
                <strong>${s.pageRef}</strong>
              </li>
            `
              )
              .join("")}
          </ul>
        </div>

        <div class="boxed-panel">
          <h2 class="panel-heading">WEATHER &amp; FORECAST</h2>
          <p style="font-family: var(--font-mono); font-size: 11px; text-align: center;">
            ${dayInfo ? dayInfo.weather : "Clear skies"}
          </p>
        </div>

        <div class="boxed-panel">
          <h2 class="panel-heading">TELETYPE WIRE BRIEFS</h2>
          <div>
            ${rest
              .map(
                (s) => `
              <div class="wire-item" data-id="${s.id}">
                <div class="wire-tag">${s.sectionLabel}</div>
                <div class="wire-headline">${s.headline}</div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="boxed-panel classifieds-box">
          <h2 class="panel-heading">CLASSIFIEDS &amp; NOTICES</h2>
          <div class="classified-item">
            <strong>PUBLIC NOTICE:</strong> Complete December 1–10 archive stored in external news file.
          </div>
          <div class="classified-item">
            <strong>PRINTER’S NOTE:</strong> Click any headline or lead banner to read the full newspaper clipping.
          </div>
        </div>
      </aside>
    </div>
  `;
}

function renderFilteredStories(list) {
  if (list.length === 0) {
    dayViewport.innerHTML = `
      <div style="padding: 46px 16px; text-align: center; border: 1px dashed #171512;">
        <h3 style="font-family: var(--font-headline); font-size: 24px; margin-bottom: 8px;">NO STORIES IN THIS SECTION</h3>
        <p style="font-family: var(--font-mono); font-size: 12px;">Click empty left margin for yesterday or select ALL SECTIONS.</p>
      </div>
    `;
    return;
  }

  dayViewport.innerHTML = `
    <div class="multi-col-stories">
      ${list
        .map(
          (item) => `
        <article class="print-col-card" data-id="${item.id}">
          <div class="col-kicker">DEC ${getArticleDay(item)}, 2026 • ${item.sectionLabel}</div>
          <h3 class="col-headline">${item.headline}</h3>
          ${photoTag(item.image, item.headline, "col-photo")}
          <p class="col-body">${item.deck}</p>
        </article>
      `
        )
        .join("")}
    </div>
  `;
}

function openClipping(id) {
  const item = ARCHIVE_ARTICLES.find((a) => a.id === id);
  if (!item) return;

  document.getElementById("clipKicker").textContent = `DEC ${getArticleDay(item)}, 2026 • ${item.sectionLabel} • PAGE ${item.pageRef}`;
  document.getElementById("clipHeadline").textContent = item.headline;
  document.getElementById("clipMeta").textContent = `${item.byline} | ${item.deck}`;

  const imgEl = document.getElementById("clipImage");
  imgEl.src = item.image;
  imgEl.alt = item.headline;
  imgEl.onerror = function () {
    this.onerror = null;
    this.src = fallbackNewsPhoto("NEWS TODAY ARCHIVE");
  };

  document.getElementById("clipCaption").textContent = item.caption;
  document.getElementById("clipBody").innerHTML = item.paragraphs
    .map((p, idx) => `<p class="${idx === 0 ? "drop-cap" : ""}">${p}</p>`)
    .join("");
  document.getElementById("clipSource").textContent = item.source;

  document.getElementById("clippingModal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeClipping() {
  document.getElementById("clippingModal").classList.add("hidden");
  document.body.style.overflow = "";
}

leftGutter.addEventListener("click", () => {
  if (currentDay > 1) goToDay(currentDay - 1, "prev");
});

rightGutter.addEventListener("click", () => {
  if (currentDay < 10) goToDay(currentDay + 1, "next");
});

document.getElementById("scrollTopBtn").addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.addEventListener("click", (e) => {
  const itemEl = e.target.closest("[data-id]");
  if (itemEl) {
    openClipping(itemEl.dataset.id);
  }
});

document.getElementById("clipCloseBtn").addEventListener("click", closeClipping);
document.getElementById("clippingModal").addEventListener("click", (e) => {
  if (e.target.id === "clippingModal") closeClipping();
});

document.querySelectorAll(".tab-btn[data-cat]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeCategory = btn.dataset.cat;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderEdition();
  });
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderEdition();
});

function resetDayView() {
  searchQuery = "";
  searchInput.value = "";
  activeCategory = "all";
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.cat === "all");
  });
  renderEdition();
}

document.getElementById("resetAllBtn").addEventListener("click", resetDayView);
document.getElementById("brandHome").addEventListener("click", resetDayView);

document.addEventListener("keydown", (e) => {
  const modalOpen = !document.getElementById("clippingModal").classList.contains("hidden");
  if (e.key === "Escape") {
    if (modalOpen) closeClipping();
    else if (searchQuery) resetDayView();
    return;
  }
  if (modalOpen || document.activeElement === searchInput) return;
  if (e.key === "ArrowLeft" && currentDay > 1) {
    goToDay(currentDay - 1, "prev");
  } else if (e.key === "ArrowRight" && currentDay < 10) {
    goToDay(currentDay + 1, "next");
  }
});

window.addEventListener("DOMContentLoaded", () => {
  renderEdition();
});