(function () {
  "use strict";

  const DATA = window.SITE_DATA;
  const appRoot = document.getElementById("app-root");
  const mobileNav = document.getElementById("mobile-nav");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const searchModal = document.getElementById("search-modal");
  const searchInput = document.getElementById("search-input");
  const searchResultsEl = document.getElementById("search-results");
  const openSearchBtn = document.getElementById("open-search-btn");
  const closeSearchBtn = document.getElementById("close-search-btn");
  const readingProgress = document.getElementById("reading-progress");
  const toastEl = document.getElementById("toast");

  const state = {
    articleFilter: "Tümü",
    articleQuery: "",
    writingTab: "yazilar",
    recCategory: "Tümü",
    projectTab: "tubitak",
    readerFontStep: 0, // -1, 0, +1
    focusMode: false
  };

  function esc(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
      showToast(successMsg);
    }
  }

  /* Tema Yönetimi */
  function initTheme() {
    const saved = localStorage.getItem("ha-theme");
    const theme = saved || "light";
    document.documentElement.setAttribute("data-theme", theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("ha-theme", next);
  }

  /* Tüm Okunabilir Metinleri Tek Dizinde Toplama */
  function getAllReadableItems() {
    const a = DATA.articles.map((item) => ({
      ...item,
      kind: "Makale",
      backHash: "#makalelerim",
      backLabel: "Makalelerim"
    }));
    const e = DATA.essays.map((item) => ({
      ...item,
      kind: "Yazı",
      type: item.category,
      backHash: "#yazilar",
      backLabel: "Yazılar"
    }));
    const r = DATA.reviews.map((item) => ({
      ...item,
      kind: "Değerlendirme",
      type: item.category,
      backHash: "#yazilar/degerlendirmeler",
      backLabel: "Değerlendirmeler"
    }));
    const p = DATA.projects.tubitak
      .filter((item) => item.slug && item.sections)
      .map((item) => ({
        ...item,
        kind: "Proje Raporu",
        type: item.badge,
        status: "Proje Raporu",
        date: item.year || "2026–2027",
        venue: item.area,
        summary: item.desc,
        backHash: "#projeler/tubitak",
        backLabel: "TÜBİTAK & MEB Projeleri"
      }));
    return [...a, ...e, ...r, ...p];
  }

  function getRoute() {
    const raw = (window.location.hash || "#ana-sayfa").replace(/^#/, "");
    const parts = raw.split("/").filter(Boolean);
    return {
      page: parts[0] || "ana-sayfa",
      sub: parts[1] || ""
    };
  }

  function setActiveNav(page, sub) {
    let navKey = page;
    if (page === "oku") {
      if (sub.startsWith("proje-")) navKey = "projeler";
      else if (sub.startsWith("yazi-") || sub.startsWith("degerlendirme-")) navKey = "yazilar";
      else navKey = "makalelerim";
    }
    document.querySelectorAll("[data-nav]").forEach((link) => {
      link.classList.toggle("active", link.getAttribute("data-nav") === navKey);
    });
  }

  function closeMobileMenu() {
    mobileNav.hidden = true;
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  }

  function exitFocusMode() {
    if (state.focusMode) {
      state.focusMode = false;
      document.body.classList.remove("focus-mode");
    }
  }

  /* ========================================================================
     TÜRK CUMHURİYETLERİ VE İKİ DEVLET (TÜRKİYE–TÜRKMENİSTAN) BAYRAKLARI
     ======================================================================== */
  const TURKIC_FLAGS = [
    {
      code: "tr",
      name: "Türkiye",
      featured: true,
      svg: `
        <rect width="90" height="60" fill="#E30A17"/>
        <circle cx="34" cy="30" r="14.5" fill="#FFFFFF"/>
        <circle cx="37.8" cy="30" r="11.6" fill="#E30A17"/>
        <polygon fill="#FFFFFF" points="48.3,30 52.58,28.61 52.58,24.1 55.23,27.75 59.52,26.36 56.87,30 59.52,33.64 55.23,32.25 52.58,35.9 52.58,31.39"/>
      `
    },
    {
      code: "tm",
      name: "Türkmenistan",
      featured: true,
      svg: `
        <rect width="90" height="60" fill="#00843D"/>
        <rect x="11" y="0" width="15" height="60" fill="#D22630"/>
        <g stroke="#FFFFFF" stroke-width="0.6">
          <polygon points="18.5,3 23.5,6.5 18.5,10 13.5,6.5" fill="#F4C430"/>
          <polygon points="18.5,13 23.5,16.5 18.5,20 13.5,16.5" fill="#FFFFFF"/>
          <polygon points="18.5,23 23.5,26.5 18.5,30 13.5,26.5" fill="#F4C430"/>
          <polygon points="18.5,33 23.5,36.5 18.5,40 13.5,36.5" fill="#FFFFFF"/>
          <polygon points="18.5,43 23.5,46.5 18.5,50 13.5,46.5" fill="#F4C430"/>
        </g>
        <circle cx="18.5" cy="6.5" r="1.4" fill="#D22630"/>
        <circle cx="18.5" cy="16.5" r="1.4" fill="#00843D"/>
        <circle cx="18.5" cy="26.5" r="1.4" fill="#D22630"/>
        <circle cx="18.5" cy="36.5" r="1.4" fill="#00843D"/>
        <circle cx="18.5" cy="46.5" r="1.4" fill="#D22630"/>
        <path d="M14,55 Q18.5,52.5 23,55" fill="none" stroke="#F4C430" stroke-width="1.3"/>
        <circle cx="47.5" cy="18.5" r="7.5" fill="#FFFFFF"/>
        <circle cx="44.8" cy="16.8" r="6.3" fill="#00843D"/>
        <g fill="#FFFFFF">
          <circle cx="34.5" cy="11.5" r="1.5"/>
          <circle cx="39.2" cy="10.2" r="1.5"/>
          <circle cx="32.2" cy="16.2" r="1.5"/>
          <circle cx="36.8" cy="16.0" r="1.5"/>
          <circle cx="34.8" cy="20.8" r="1.5"/>
        </g>
      `
    },
    {
      code: "az",
      name: "Azerbaycan",
      featured: false,
      svg: `
        <rect width="90" height="20" y="0" fill="#00B5E2"/>
        <rect width="90" height="20" y="20" fill="#EF3340"/>
        <rect width="90" height="20" y="40" fill="#509E2F"/>
        <circle cx="42" cy="30" r="7.2" fill="#FFFFFF"/>
        <circle cx="44.2" cy="30" r="5.8" fill="#EF3340"/>
        <polygon fill="#FFFFFF" points="55.2,30 52.86,30.69 54.03,32.83 51.89,31.66 51.2,34 50.51,31.66 48.37,32.83 49.54,30.69 47.2,30 49.54,29.31 48.37,27.17 50.51,28.34 51.2,26 51.89,28.34 54.03,27.17 52.86,29.31"/>
      `
    },
    {
      code: "kz",
      name: "Kazakistan",
      featured: false,
      svg: `
        <rect width="90" height="60" fill="#00AFCA"/>
        <g fill="#FEC50C">
          <rect x="5" y="4" width="2.2" height="52" rx="1"/>
          <rect x="8.5" y="7" width="3.5" height="5" rx="1"/>
          <rect x="8.5" y="16" width="3.5" height="5" rx="1"/>
          <rect x="8.5" y="25" width="3.5" height="5" rx="1"/>
          <rect x="8.5" y="34" width="3.5" height="5" rx="1"/>
          <rect x="8.5" y="43" width="3.5" height="5" rx="1"/>
          <circle cx="50" cy="26" r="7.2"/>
          <g stroke="#FEC50C" stroke-width="1.3">
            <line x1="50" y1="14" x2="50" y2="17"/>
            <line x1="50" y1="35" x2="50" y2="38"/>
            <line x1="38" y1="26" x2="41" y2="26"/>
            <line x1="59" y1="26" x2="62" y2="26"/>
            <line x1="41.5" y1="17.5" x2="43.8" y2="19.8"/>
            <line x1="56.2" y1="32.2" x2="58.5" y2="34.5"/>
            <line x1="58.5" y1="17.5" x2="56.2" y2="19.8"/>
            <line x1="43.8" y1="32.2" x2="41.5" y2="34.5"/>
          </g>
          <path d="M33,38 Q42,45 50,41 Q58,45 67,38 Q59,49 50,45 Q41,49 33,38 Z"/>
        </g>
      `
    },
    {
      code: "kg",
      name: "Kırgızistan",
      featured: false,
      svg: `
        <rect width="90" height="60" fill="#E8112D"/>
        <g stroke="#FFEF00" stroke-width="1.5">
          <line x1="45" y1="11" x2="45" y2="49"/>
          <line x1="26" y1="30" x2="64" y2="30"/>
          <line x1="31.5" y1="16.5" x2="58.5" y2="43.5"/>
          <line x1="58.5" y1="16.5" x2="31.5" y2="43.5"/>
          <line x1="37" y1="12.5" x2="53" y2="47.5"/>
          <line x1="53" y1="12.5" x2="37" y2="47.5"/>
          <line x1="27.5" y1="22" x2="62.5" y2="38"/>
          <line x1="62.5" y1="22" x2="27.5" y2="38"/>
        </g>
        <circle cx="45" cy="30" r="11.5" fill="#FFEF00"/>
        <circle cx="45" cy="30" r="9.3" fill="#E8112D"/>
        <path d="M38,24 Q45,30 52,36 M38,36 Q45,30 52,24" fill="none" stroke="#FFEF00" stroke-width="1.6"/>
        <path d="M40.5,22.2 Q45,28 49.5,22.2 M40.5,37.8 Q45,32 49.5,37.8" fill="none" stroke="#FFEF00" stroke-width="1.2"/>
      `
    },
    {
      code: "uz",
      name: "Özbekistan",
      featured: false,
      svg: `
        <rect width="90" height="19" y="0" fill="#0099B5"/>
        <rect width="90" height="1.6" y="19" fill="#CE1126"/>
        <rect width="90" height="18.8" y="20.6" fill="#FFFFFF"/>
        <rect width="90" height="1.6" y="39.4" fill="#CE1126"/>
        <rect width="90" height="19" y="41" fill="#1EB53A"/>
        <circle cx="13" cy="9.5" r="5.5" fill="#FFFFFF"/>
        <circle cx="15" cy="9.5" r="4.5" fill="#0099B5"/>
        <g fill="#FFFFFF">
          <circle cx="30" cy="5.2" r="1.1"/><circle cx="34.5" cy="5.2" r="1.1"/><circle cx="39" cy="5.2" r="1.1"/>
          <circle cx="25.5" cy="9.5" r="1.1"/><circle cx="30" cy="9.5" r="1.1"/><circle cx="34.5" cy="9.5" r="1.1"/><circle cx="39" cy="9.5" r="1.1"/>
          <circle cx="21" cy="13.8" r="1.1"/><circle cx="25.5" cy="13.8" r="1.1"/><circle cx="30" cy="13.8" r="1.1"/><circle cx="34.5" cy="13.8" r="1.1"/><circle cx="39" cy="13.8" r="1.1"/>
        </g>
      `
    },
    {
      code: "kktc",
      name: "KKTC",
      featured: false,
      svg: `
        <rect width="90" height="60" fill="#FFFFFF"/>
        <rect width="90" height="6" y="6" fill="#E30A17"/>
        <rect width="90" height="6" y="48" fill="#E30A17"/>
        <circle cx="39" cy="30" r="10.2" fill="#E30A17"/>
        <circle cx="42" cy="30" r="8.2" fill="#FFFFFF"/>
        <polygon fill="#E30A17" points="48.9,30 52.08,28.97 52.08,25.63 54.04,28.33 57.22,27.3 55.26,30 57.22,32.7 54.04,31.67 52.08,34.37 52.08,31.03"/>
      `
    }
  ];

  function renderFlagSvg(flag, sizeClass) {
    return `<svg class="flag-svg ${sizeClass || ""}" viewBox="0 0 90 60" role="img" aria-label="${esc(flag.name)} Bayrağı">${flag.svg}</svg>`;
  }

  function renderTurkicBand() {
    const tr = TURKIC_FLAGS[0];
    const tm = TURKIC_FLAGS[1];
    return `
      <section class="turkic-band" aria-label="Türk Cumhuriyetleri ve İki Devlet Türkiye–Türkmenistan">
        <div class="container turkic-layout">
          <div class="twin-states-card">
            <span class="eyebrow">İki Devlet • Gönül ve Bilim Köprüsü</span>
            <div class="twin-states-flags">
              <div class="twin-flag-box">
                ${renderFlagSvg(tr, "flag-svg-lg")}
                <span>Türkiye</span>
              </div>
              <span class="twin-divider" aria-hidden="true">✦</span>
              <div class="twin-flag-box">
                ${renderFlagSvg(tm, "flag-svg-lg")}
                <span>Türkmenistan</span>
              </div>
            </div>
            <h2 class="twin-states-title">Türkiye – Türkmenistan</h2>
            <p class="twin-states-sub">
              Mahtumkulu Firaki, Dövletmemmet Azadi ve çağdaş Türkmen edebiyatı ekseninde ortak dil, kültür ve değerler köprüsü.
            </p>
          </div>

          <div class="republics-panel">
            <div class="republics-head">
              <div>
                <span class="eyebrow">Türk Dünyası</span>
                <h2>Bağımsız Türk Cumhuriyetleri</h2>
              </div>
              <span class="pill pill-brass">Ortak Dil • Ortak Bellek</span>
            </div>
            <div class="republics-grid">
              ${TURKIC_FLAGS.map(
                (f) => `
                <div class="flag-item ${f.featured ? "is-featured" : ""}" title="${esc(f.name)}">
                  ${renderFlagSvg(f)}
                  <span class="flag-label">${esc(f.name)}</span>
                </div>
              `
              ).join("")}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderFooterFlags() {
    const el = document.getElementById("footer-flags-bar");
    if (!el) return;
    el.innerHTML = `
      <span class="footer-flags-label">İki Devlet: Türkiye – Türkmenistan • Türk Cumhuriyetleri</span>
      <div class="footer-flags-list">
        ${TURKIC_FLAGS.map(
          (f) => `
          <span class="footer-flag-chip ${f.featured ? "is-featured" : ""}">
            ${renderFlagSvg(f, "flag-svg-sm")}
            <span>${esc(f.name)}</span>
          </span>
        `
        ).join("")}
      </div>
    `;
  }

  /* ========================================================================
     1. ANA SAYFA
     ======================================================================== */
  function renderHome() {
    const latestArticles = DATA.articles.slice(0, 2);
    const latestWritings = [DATA.essays[0], DATA.reviews[0]];
    const featuredWorks = DATA.works.slice(0, 2);
    const featuredRecs = DATA.recommendations.slice(0, 4);

    return `
      <section class="home-hero">
        <div class="container hero-grid">
          <div>
            <span class="eyebrow">${esc(DATA.meta.motto)}</span>
            <h1 class="hero-title">${esc(DATA.meta.siteName)}</h1>
            <p class="hero-subtitle">${esc(DATA.meta.subtitle)}</p>
            <p class="hero-lead">${esc(DATA.meta.heroLead)}</p>
            <div class="hero-actions">
              <a href="#makalelerim" class="btn btn-primary">Makalelerim ve Yayınlar</a>
              <a href="#biyografi" class="btn btn-secondary">Biyografi ve Özgeçmiş</a>
            </div>
            <div class="hero-badges">
              ${DATA.meta.badges.map((b) => `<span class="hero-badge">${esc(b)}</span>`).join("")}
            </div>
          </div>

          <aside class="hero-crest-card" aria-label="Disiplinlerarası profil özeti">
            <div class="crest-emblem" aria-hidden="true">HA</div>
            <h2 class="crest-motto">Disiplinlerarası Araştırma &amp; Eğitim</h2>
            <p class="crest-note">
              Türkoloji ve karşılaştırmalı edebiyat ekseninde klasik mirası çağdaş pedagoji ve dijital etikle buluşturan çalışmalar.
            </p>
            <div class="crest-disciplines">
              <span>Türkoloji</span>
              <span>Edebiyat</span>
              <span>Felsefe</span>
              <span>Siyaset Bilimi</span>
              <span>Uluslararası İlişkiler</span>
              <span>Eğitim Yönetimi</span>
            </div>
          </aside>
        </div>
      </section>

      <section class="stats-strip" aria-label="Öne çıkan göstergeler">
        <div class="container stats-grid">
          ${DATA.stats
            .map(
              (s) => `
            <div class="stat-item">
              <div class="stat-value">${esc(s.value)}</div>
              <div class="stat-label">${esc(s.label)}</div>
              <div class="stat-note">${esc(s.note)}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </section>

      ${renderTurkicBand()}

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Güncel Gelişmeler</span>
              <h2 class="section-title">Öne Çıkan Akademik ve Kurumsal Dönüm Noktaları</h2>
            </div>
          </div>
          <div class="highlights-grid">
            ${DATA.highlights
              .map(
                (h) => `
              <a href="${esc(h.link)}" class="highlight-card">
                <span class="highlight-tag">${esc(h.tag)}</span>
                <h3>${esc(h.title)}</h3>
                <p>${esc(h.desc)}</p>
              </a>
            `
              )
              .join("")}
          </div>
        </div>
      </section>

      <section class="section section-border">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Akademik Arşiv</span>
              <h2 class="section-title">Son Makalelerim ve Uluslararası Bildiriler</h2>
            </div>
            <a href="#makalelerim" class="section-link">Tüm Makalelerim →</a>
          </div>
          <div class="cards-grid-2">
            ${latestArticles.map(renderArticleCard).join("")}
          </div>
        </div>
      </section>

      <section class="section section-border">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Okuma Odası</span>
              <h2 class="section-title">Yazılar ve Değerlendirmeler</h2>
            </div>
            <a href="#yazilar" class="section-link">Tüm Yazılar &amp; Değerlendirmeler →</a>
          </div>
          <div class="cards-grid-2">
            ${latestWritings.map(renderWritingCard).join("")}
          </div>
        </div>
      </section>

      <section class="section section-border">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Yayın Vitrini</span>
              <h2 class="section-title">Seçkin Eserlerim</h2>
            </div>
            <a href="#eserlerim" class="section-link">Eserlerimin Tamamı →</a>
          </div>
          <div class="works-grid">
            ${featuredWorks.map(renderWorkCard).join("")}
          </div>
        </div>
      </section>

      <section class="section section-border">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Kütüphane Seçkisi</span>
              <h2 class="section-title">Okuma ve Araştırma Tavsiyeleri</h2>
            </div>
            <a href="#yazilar/tavsiyeler" class="section-link">Tüm Tavsiyeler →</a>
          </div>
          <div class="rec-grid">
            ${featuredRecs.map(renderRecommendationCard).join("")}
          </div>
        </div>
      </section>
    `;
  }

  /* ========================================================================
     2. BİYOGRAFİ
     ======================================================================== */
  function renderBiography() {
    return `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Akademik Özgeçmiş</span>
          <h1>Biyografi</h1>
          <p>${esc(DATA.meta.bioSummary)}</p>
        </div>
      </section>

      <section class="section">
        <div class="container bio-layout">
          <div>
            <div class="bio-prose">
              ${DATA.meta.bioParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
            </div>

            <div class="section-tight">
              <div class="section-head">
                <div>
                  <span class="eyebrow">Akademik Yolculuk</span>
                  <h2 class="section-title">Lisans ve Lisansüstü Eğitim</h2>
                </div>
              </div>
              <div class="timeline">
                ${DATA.education
                  .map(
                    (edu) => `
                  <article class="timeline-item ${edu.status === "Devam Ediyor" ? "active-edu" : ""}">
                    <div class="timeline-top">
                      <span class="timeline-period">${esc(edu.period)}</span>
                      <span class="pill ${edu.status === "Devam Ediyor" ? "pill-burgundy" : "pill-accent"}">
                        ${esc(edu.degree)} • ${esc(edu.status)}
                      </span>
                    </div>
                    <h3 class="timeline-program">${esc(edu.program)}</h3>
                    <p class="timeline-inst">${esc(edu.institution)}</p>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </div>
          </div>

          <aside class="bio-aside-card" id="iletisim-bilgi">
            <h3>Kimlik &amp; İletişim</h3>
            <p class="crest-note">
              <strong>Hasan Açıkgöz</strong><br />
              Uzman Öğretmen • Türk Dili ve Edebiyatı • Türkolog<br />
              15 Yıllık Fiilî Hizmet Süresi • ${esc(DATA.meta.location)}
            </p>
            <div class="contact-list">
              ${DATA.meta.contacts
                .map(
                  (c) => `
                <a href="${esc(c.href)}" class="contact-item" ${c.external ? 'target="_blank" rel="noopener noreferrer"' : ""} ${c.placeholder ? 'data-placeholder-link="true"' : ""}>
                  <span class="contact-label">${esc(c.label)}</span>
                  <span class="contact-val">${esc(c.value)}</span>
                </a>
              `
                )
                .join("")}
            </div>
          </aside>
        </div>
      </section>

      <section class="section section-border">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Sürekli Gelişim</span>
              <h2 class="section-title">Akademiler, Eğitici Eğitimleri ve Hizmet İçi Çalışmalar</h2>
              <p class="section-desc">
                Ağustos 2025’ten bu yana tamamlanan merkezi eğitimler, akademiler ve dijital pedagoji sertifikasyonları.
              </p>
            </div>
          </div>

          <div class="accordion-list">
            ${DATA.trainings
              .map(
                (grp, idx) => `
              <div class="accordion-group ${idx === 0 ? "open" : ""}">
                <button type="button" class="accordion-trigger" aria-expanded="${idx === 0 ? "true" : "false"}">
                  <span class="accordion-title">${esc(grp.group)}</span>
                  <span class="accordion-right">
                    <span>${grp.items.length} eğitim</span>
                    <svg class="accordion-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </span>
                </button>
                <div class="accordion-panel" ${idx === 0 ? "" : "hidden"}>
                  ${grp.items
                    .map(
                      (item) => `
                    <div class="training-row ${item.highlight ? "is-highlight" : ""}">
                      <span class="training-name">${esc(item.title)}</span>
                      <span class="training-date">${esc(item.date)}</span>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  /* ========================================================================
     3. MAKALELERİM
     ======================================================================== */
  function renderArticleCard(item) {
    return `
      <article class="editorial-card">
        <div>
          <div class="card-meta">
            <span class="pill pill-accent">${esc(item.type)}</span>
            <span class="pill pill-brass">${esc(item.status)}</span>
            <span>${esc(item.date)}</span>
            <span>•</span>
            <span>${esc(item.readingTime)}</span>
          </div>
          <h3><a href="#oku/${esc(item.slug)}">${esc(item.title)}</a></h3>
          <p class="card-venue">${esc(item.venue)}</p>
          <p class="card-summary">${esc(item.summary)}</p>
        </div>
        <div class="card-footer">
          <div class="tag-list">
            ${item.tags.slice(0, 3).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-ghost" data-copy-apa="${esc(item.slug)}">APA Kopyala</button>
            <a href="#oku/${esc(item.slug)}" class="section-link">İncele →</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderArticlesPage() {
    const types = ["Tümü", "Uluslararası Bildiri", "Bilimsel Makale", "Kitap Bölümü"];
    const q = state.articleQuery.trim().toLocaleLowerCase("tr");
    const filtered = DATA.articles.filter((item) => {
      const matchType = state.articleFilter === "Tümü" || item.type === state.articleFilter;
      const hay = `${item.title} ${item.venue} ${item.summary} ${item.tags.join(" ")}`.toLocaleLowerCase("tr");
      const matchQuery = !q || hay.includes(q);
      return matchType && matchQuery;
    });

    return `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Akademik Yayınlar</span>
          <h1>Makalelerim ve Uluslararası Bildiriler</h1>
          <p>
            Türkoloji, karşılaştırmalı edebiyat, değerler eğitimi ve siyaset felsefesi alanlarında yayımlanmış veya uluslararası sempozyumlarda sunulmuş bilimsel çalışmalar.
          </p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="tabs-bar">
            <div class="tabs-group" role="tablist" aria-label="Yayın türü filtresi">
              ${types
                .map(
                  (t) => `
                <button type="button" class="tab-btn ${state.articleFilter === t ? "active" : ""}" data-article-filter="${esc(t)}">
                  ${esc(t)}
                </button>
              `
                )
                .join("")}
            </div>
            <div class="inline-search">
              <label for="article-filter-input" class="sr-only">Makalelerde ara</label>
              <input
                id="article-filter-input"
                type="search"
                value="${esc(state.articleQuery)}"
                placeholder="Başlık, konu veya sempozyum ara…"
              />
            </div>
          </div>

          ${
            filtered.length
              ? `<div class="cards-grid-2">${filtered.map(renderArticleCard).join("")}</div>`
              : `<div class="search-empty">Aradığınız ölçüte uygun akademik yayın bulunamadı.</div>`
          }
        </div>
      </section>
    `;
  }

  /* ========================================================================
     4. YAZILAR, DEĞERLENDİRMELER VE TAVSİYELER
     ======================================================================== */
  function renderWritingCard(item) {
    const isReview = item.category === "Değerlendirmeler";
    return `
      <article class="editorial-card">
        <div>
          <div class="card-meta">
            <span class="pill ${isReview ? "pill-burgundy" : "pill-accent"}">${esc(item.category)}</span>
            <span>${esc(item.date)}</span>
            <span>•</span>
            <span>${esc(item.readingTime)}</span>
          </div>
          <h3><a href="#oku/${esc(item.slug)}">${esc(item.title)}</a></h3>
          ${
            isReview
              ? `<p class="card-venue">${esc(item.workAuthor)} — ${esc(item.workTitle)}</p>`
              : ""
          }
          ${item.quote ? `<blockquote class="card-quote">${esc(item.quote)}</blockquote>` : ""}
          <p class="card-summary">${esc(item.summary)}</p>
        </div>
        <div class="card-footer">
          <div class="tag-list">
            ${item.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
          </div>
          <a href="#oku/${esc(item.slug)}" class="section-link">Yazıyı Oku →</a>
        </div>
      </article>
    `;
  }

  function renderRecommendationCard(rec) {
    return `
      <article class="rec-card">
        <div class="rec-header">
          <span class="pill pill-brass">${esc(rec.category)}</span>
        </div>
        <h3>${esc(rec.title)}</h3>
        <div class="rec-creator">${esc(rec.creator)}</div>
        <p class="rec-note">${esc(rec.note)}</p>
      </article>
    `;
  }

  function renderWritingsPage(sub) {
    if (sub === "degerlendirmeler") state.writingTab = "degerlendirmeler";
    else if (sub === "tavsiyeler") state.writingTab = "tavsiyeler";
    else if (sub === "yazilar") state.writingTab = "yazilar";

    const recCategories = ["Tümü", ...new Set(DATA.recommendations.map((r) => r.category))];
    const filteredRecs =
      state.recCategory === "Tümü"
        ? DATA.recommendations
        : DATA.recommendations.filter((r) => r.category === state.recCategory);

    let bodyHtml = "";
    if (state.writingTab === "yazilar") {
      bodyHtml = `<div class="cards-grid-2">${DATA.essays.map(renderWritingCard).join("")}</div>`;
    } else if (state.writingTab === "degerlendirmeler") {
      bodyHtml = `<div class="cards-grid-2">${DATA.reviews.map(renderWritingCard).join("")}</div>`;
    } else {
      bodyHtml = `
        <div class="tabs-group" style="margin-bottom: 22px;">
          ${recCategories
            .map(
              (c) => `
            <button type="button" class="tab-btn ${state.recCategory === c ? "active" : ""}" data-rec-cat="${esc(c)}">
              ${esc(c)}
            </button>
          `
            )
            .join("")}
        </div>
        <div class="rec-grid">${filteredRecs.map(renderRecommendationCard).join("")}</div>
      `;
    }

    return `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Okuma ve Düşünce Odası</span>
          <h1>Yazılar, Değerlendirmeler ve Tavsiyeler</h1>
          <p>
            Edebiyat, felsefe, Türkoloji ve dijital pedagoji üzerine denemeler; klasik ve çağdaş eser değerlendirmeleri ile özenle seçilmiş okuma tavsiyeleri.
          </p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="tabs-bar">
            <div class="tabs-group" role="tablist" aria-label="İçerik sekmeleri">
              <button type="button" class="tab-btn ${state.writingTab === "yazilar" ? "active" : ""}" data-writing-tab="yazilar">
                Yazılar (${DATA.essays.length})
              </button>
              <button type="button" class="tab-btn ${state.writingTab === "degerlendirmeler" ? "active" : ""}" data-writing-tab="degerlendirmeler">
                Değerlendirmeler (${DATA.reviews.length})
              </button>
              <button type="button" class="tab-btn ${state.writingTab === "tavsiyeler" ? "active" : ""}" data-writing-tab="tavsiyeler">
                Tavsiyeler (${DATA.recommendations.length})
              </button>
            </div>
          </div>
          ${bodyHtml}
        </div>
      </section>
    `;
  }

  /* ========================================================================
     5. ESERLERİM
     ======================================================================== */
  function renderWorkCard(work) {
    return `
      <article class="work-card">
        <div class="book-cover palette-${esc(work.palette)}" aria-hidden="true">
          <div class="book-cover-top">${esc(work.publisher)}</div>
          <div class="book-cover-title">${esc(work.title)}</div>
          <div class="book-cover-bottom">Hasan Açıkgöz • ${esc(work.year)}</div>
        </div>
        <div class="work-body">
          <div>
            <div class="card-meta">
              <span class="pill pill-accent">${esc(work.type)}</span>
              <span>${esc(work.year)}</span>
            </div>
            <h3>${esc(work.title)}</h3>
            <p class="work-contrib">${esc(work.contribution)}</p>
            <p class="work-desc">${esc(work.description)}</p>
          </div>
          <div class="card-footer">
            <span class="tag">${esc(work.publisher)}</span>
            <a href="${esc(work.link)}" class="section-link">Detayı Gör →</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderWorksPage() {
    return `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Yayın Vitrini</span>
          <h1>Eserlerim</h1>
          <p>
            Yayımlanmış kitap bölümleri, hakemli dergi yayınları, Bakanlık iyi örnek seçkileri ve hazırlık sürecindeki telif çalışmaları.
          </p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="works-grid">
            ${DATA.works.map(renderWorkCard).join("")}
          </div>
        </div>
      </section>
    `;
  }

  /* ========================================================================
     6. PROJELER, KOORDİNATÖRLÜK VE DANIŞMANLIK
     ======================================================================== */
  function renderProjectsPage(sub) {
    if (["tubitak", "liderlik", "toplum", "danismanlik"].includes(sub)) {
      state.projectTab = sub;
    }

    let content = "";
    if (state.projectTab === "tubitak") {
      content = `
        <div class="cards-grid-2">
          ${DATA.projects.tubitak
            .map(
              (p) => `
            <article class="editorial-card">
              <div>
                <div class="card-meta">
                  <span class="pill pill-accent">${esc(p.badge)}</span>
                  <span class="pill pill-brass">${esc(p.area)}</span>
                  ${p.year ? `<span>${esc(p.year)}</span>` : ""}
                </div>
                <h3>${
                  p.slug
                    ? `<a href="#oku/${esc(p.slug)}">${esc(p.title)}</a>`
                    : esc(p.title)
                }</h3>
                <p class="card-summary">${esc(p.desc)}</p>
              </div>
              ${
                p.metrics || p.slug
                  ? `
                <div class="card-footer">
                  <div class="tag-list">
                    ${(p.metrics || []).map((m) => `<span class="tag">${esc(m)}</span>`).join("")}
                  </div>
                  ${p.slug ? `<a href="#oku/${esc(p.slug)}" class="section-link">Rapor Özetini İncele →</a>` : ""}
                </div>
              `
                  : ""
              }
            </article>
          `
            )
            .join("")}
        </div>
      `;
    } else if (state.projectTab === "liderlik") {
      content = `
        <div class="cards-grid-2">
          ${DATA.projects.leadership
            .map(
              (l) => `
            <article class="editorial-card">
              <div>
                <div class="card-meta">
                  <span class="pill pill-burgundy">${esc(l.role)}</span>
                  <span>${esc(l.period)}</span>
                </div>
                <h3>${esc(l.title)}</h3>
                <p class="card-summary">${esc(l.desc)}</p>
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      `;
    } else if (state.projectTab === "toplum") {
      content = `
        <div class="cards-grid-3">
          ${DATA.projects.community
            .map(
              (c) => `
            <article class="editorial-card">
              <div>
                <div class="card-meta">
                  <span class="pill pill-brass">${esc(c.metric)}</span>
                </div>
                <h3>${esc(c.title)}</h3>
                <p class="card-summary">${esc(c.desc)}</p>
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      `;
    } else {
      const m = DATA.projects.mentorship;
      content = `
        ${m.awards
          .map(
            (a) => `
          <div class="award-banner">
            <div>
              <span class="eyebrow">Yarışma Koçluğu ve Derece</span>
              <h3>${esc(a.student)} — ${esc(a.achievement)}</h3>
              <p>${esc(a.note)}</p>
            </div>
            <span class="pill pill-burgundy">Denizli İl Birinciliği</span>
          </div>
        `
          )
          .join("")}

        <div class="mentorship-grid">
          <div class="mentorship-box">
            <h3>Siyaset ve Devlet Felsefesi Araştırma Rehberlikleri</h3>
            <ul class="student-list">
              ${m.philosophyGroup
                .map(
                  (s) => `
                <li>
                  <div class="student-name">${esc(s.student)}</div>
                  <div class="student-topic">${esc(s.topic)}</div>
                </li>
              `
                )
                .join("")}
            </ul>
          </div>

          <div class="mentorship-box">
            <h3>21. Yüzyıl Becerileri ve Değerlerimiz Sempozyumu Rehberlikleri</h3>
            <ul class="student-list">
              ${m.symposiumGroup
                .map(
                  (s) => `
                <li>
                  <div class="student-name">${esc(s.student)}</div>
                  <div class="student-topic">${esc(s.topic)}</div>
                </li>
              `
                )
                .join("")}
            </ul>
          </div>
        </div>
      `;
    }

    return `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Bilimsel ve Kurumsal Liderlik</span>
          <h1>Projeler, Koordinatörlükler ve Akademik Rehberlik</h1>
          <p>
            TÜBİTAK 2204-A ve 4006 bilimsel araştırma-tasarım projeleri, MEB merkezi koordinatörlükleri, okul-aile-çevre girişimleri ve öğrenci sempozyum danışmanlıkları.
          </p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="tabs-bar">
            <div class="tabs-group" role="tablist" aria-label="Proje kategorileri">
              <button type="button" class="tab-btn ${state.projectTab === "tubitak" ? "active" : ""}" data-project-tab="tubitak">
                TÜBİTAK &amp; MEB Projeleri (${DATA.projects.tubitak.length})
              </button>
              <button type="button" class="tab-btn ${state.projectTab === "liderlik" ? "active" : ""}" data-project-tab="liderlik">
                Kurumsal Koordinatörlükler
              </button>
              <button type="button" class="tab-btn ${state.projectTab === "toplum" ? "active" : ""}" data-project-tab="toplum">
                Okul–Aile–Çevre &amp; Siber-İrfan
              </button>
              <button type="button" class="tab-btn ${state.projectTab === "danismanlik" ? "active" : ""}" data-project-tab="danismanlik">
                Sempozyum Danışmanlıkları &amp; Ödüller
              </button>
            </div>
          </div>
          ${content}
        </div>
      </section>
    `;
  }

  /* ========================================================================
     7. TAM METİN OKUMA GÖRÜNÜMÜ (#oku/slug)
     ======================================================================== */
  function renderReaderPage(slug) {
    const all = getAllReadableItems();
    const index = all.findIndex((x) => x.slug === slug);
    if (index === -1) {
      return `
        <section class="section">
          <div class="container">
            <h1>İçerik bulunamadı</h1>
            <p class="section-desc">Aradığınız makale veya yazı taşınmış olabilir.</p>
            <p style="margin-top: 20px;"><a href="#ana-sayfa" class="btn btn-primary">Ana Sayfaya Dön</a></p>
          </div>
        </section>
      `;
    }

    const item = all[index];
    const prev = index > 0 ? all[index - 1] : null;
    const next = index < all.length - 1 ? all[index + 1] : null;
    const tocItems = (item.sections || []).map((s, i) => ({
      id: `bolum-${i + 1}`,
      heading: s.heading
    }));

    return `
      <section class="reader-shell">
        <div class="container">
          <div class="reader-topbar">
            <a href="${esc(item.backHash)}" class="section-link">← ${esc(item.backLabel)} sayfasına dön</a>
            <div class="reader-controls">
              <button type="button" class="btn btn-ghost" id="font-dec-btn" title="Yazı boyutunu küçült">A-</button>
              <button type="button" class="btn btn-ghost" id="font-reset-btn" title="Varsayılan yazı boyutu">A</button>
              <button type="button" class="btn btn-ghost" id="font-inc-btn" title="Yazı boyutunu büyüt">A+</button>
              <button type="button" class="btn btn-ghost" id="focus-mode-btn">
                ${state.focusMode ? "Odak Modundan Çık" : "Odak Modu"}
              </button>
            </div>
          </div>

          <div class="reader-grid">
            <aside class="reader-toc" aria-label="İçindekiler">
              <h4>İçindekiler</h4>
              ${tocItems.map((t) => `<a href="#${t.id}" data-scroll-to="${t.id}">${esc(t.heading)}</a>`).join("")}
            </aside>

            <article class="reader-article">
              <header>
                <div class="card-meta">
                  <span class="pill pill-accent">${esc(item.type)}</span>
                  ${item.status ? `<span class="pill pill-brass">${esc(item.status)}</span>` : ""}
                  <span>${esc(item.date)}</span>
                  <span>•</span>
                  <span>${esc(item.readingTime)}</span>
                </div>
                <h1>${esc(item.title)}</h1>
                ${item.venue ? `<p class="card-venue">${esc(item.venue)}</p>` : ""}
                ${
                  item.workTitle
                    ? `<p class="card-venue">İncelenen Eser: ${esc(item.workAuthor)} — ${esc(item.workTitle)}</p>`
                    : ""
                }
                <p class="reader-lead">${esc(item.summary)}</p>
                ${item.quote ? `<blockquote class="card-quote">${esc(item.quote)}</blockquote>` : ""}
                <div class="tag-list">
                  ${(item.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
                </div>
              </header>

              ${
                item.citationAPA
                  ? `
                <div class="citation-box">
                  <div class="citation-head">
                    <span class="citation-title">Akademik Kaynak Gösterimi</span>
                    <div class="card-actions">
                      <button type="button" class="btn btn-ghost" data-copy-apa="${esc(item.slug)}">APA Kopyala</button>
                      <button type="button" class="btn btn-ghost" data-copy-mla="${esc(item.slug)}">MLA Kopyala</button>
                    </div>
                  </div>
                  <p class="citation-text">${esc(item.citationAPA)}</p>
                </div>
              `
                  : ""
              }

              <div class="reader-body">
                ${(item.sections || [])
                  .map(
                    (sec, idx) => `
                  <h2 id="bolum-${idx + 1}">${esc(sec.heading)}</h2>
                  ${sec.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
                `
                  )
                  .join("")}
              </div>

              <nav class="reader-nav" aria-label="Diğer içerikler">
                ${
                  prev
                    ? `
                  <a href="#oku/${esc(prev.slug)}" class="reader-nav-link prev">
                    <span class="reader-nav-dir">← Önceki ${esc(prev.kind)}</span>
                    <span class="reader-nav-title">${esc(prev.title)}</span>
                  </a>
                `
                    : "<div></div>"
                }
                ${
                  next
                    ? `
                  <a href="#oku/${esc(next.slug)}" class="reader-nav-link next">
                    <span class="reader-nav-dir">Sonraki ${esc(next.kind)} →</span>
                    <span class="reader-nav-title">${esc(next.title)}</span>
                  </a>
                `
                    : "<div></div>"
                }
              </nav>
            </article>
          </div>
        </div>
      </section>
    `;
  }

  /* ========================================================================
     HIZLI ARAMA (Ctrl+K)
     ======================================================================== */
  function buildSearchIndex() {
    const items = [];
    DATA.articles.forEach((a) =>
      items.push({
        type: `Makale • ${a.type}`,
        title: a.title,
        desc: `${a.venue} — ${a.summary}`,
        href: `#oku/${a.slug}`
      })
    );
    DATA.essays.forEach((e) =>
      items.push({
        type: "Yazı",
        title: e.title,
        desc: e.summary,
        href: `#oku/${e.slug}`
      })
    );
    DATA.reviews.forEach((r) =>
      items.push({
        type: "Değerlendirme",
        title: r.title,
        desc: `${r.workAuthor} — ${r.workTitle}. ${r.summary}`,
        href: `#oku/${r.slug}`
      })
    );
    DATA.recommendations.forEach((rec) =>
      items.push({
        type: `Tavsiye • ${rec.category}`,
        title: `${rec.title} (${rec.creator})`,
        desc: rec.note,
        href: "#yazilar/tavsiyeler"
      })
    );
    DATA.works.forEach((w) =>
      items.push({
        type: `Eser • ${w.type}`,
        title: w.title,
        desc: `${w.publisher} — ${w.contribution}`,
        href: "#eserlerim"
      })
    );
    DATA.projects.tubitak.forEach((p) =>
      items.push({
        type: p.badge,
        title: p.title,
        desc: `${p.area} — ${p.desc}`,
        href: p.slug ? `#oku/${p.slug}` : "#projeler/tubitak"
      })
    );
    DATA.projects.leadership.forEach((l) =>
      items.push({
        type: `Koordinatörlük • ${l.role}`,
        title: l.title,
        desc: l.desc,
        href: "#projeler/liderlik"
      })
    );
    DATA.projects.community.forEach((c) =>
      items.push({
        type: "Sosyal Sorumluluk",
        title: c.title,
        desc: c.desc,
        href: "#projeler/toplum"
      })
    );
    [...DATA.projects.mentorship.philosophyGroup, ...DATA.projects.mentorship.symposiumGroup].forEach((s) =>
      items.push({
        type: "Sempozyum Danışmanlığı",
        title: `${s.student} — ${s.topic}`,
        desc: "Akademik bildiri ve araştırma rehberliği",
        href: "#projeler/danismanlik"
      })
    );
    return items;
  }

  const SEARCH_INDEX = buildSearchIndex();

  function renderSearchResults(query) {
    const q = query.trim().toLocaleLowerCase("tr");
    const matches = q
      ? SEARCH_INDEX.filter((item) =>
          `${item.type} ${item.title} ${item.desc}`.toLocaleLowerCase("tr").includes(q)
        ).slice(0, 12)
      : SEARCH_INDEX.slice(0, 7);

    if (!matches.length) {
      searchResultsEl.innerHTML = `<div class="search-empty">“${esc(query)}” için eşleşen kayıt bulunamadı.</div>`;
      return;
    }

    searchResultsEl.innerHTML = matches
      .map(
        (m) => `
      <a href="${esc(m.href)}" class="search-item" data-search-hit="true">
        <div class="search-item-type">${esc(m.type)}</div>
        <div class="search-item-title">${esc(m.title)}</div>
        <div class="search-item-desc">${esc(m.desc)}</div>
      </a>
    `
      )
      .join("");
  }

  function openSearch() {
    searchModal.hidden = false;
    searchInput.value = "";
    renderSearchResults("");
    setTimeout(() => searchInput.focus(), 20);
  }

  function closeSearch() {
    searchModal.hidden = true;
  }

  /* ========================================================================
     ROUTER VE OLAY BAĞLAMA
     ======================================================================== */
  function applyReaderFontSize() {
    const sizes = { "-1": "1rem", "0": "1.125rem", "1": "1.26rem" };
    document.documentElement.style.setProperty(
      "--reader-font-size",
      sizes[String(state.readerFontStep)] || "1.125rem"
    );
  }

  function render() {
    const { page, sub } = getRoute();
    if (page !== "oku") exitFocusMode();
    closeMobileMenu();
    setActiveNav(page, sub);

    let html = "";
    let pageTitle = "Hasan Açıkgöz — Türk Dili ve Edebiyatı Öğretmeni & Türkolog";

    switch (page) {
      case "biyografi":
        html = renderBiography();
        pageTitle = "Biyografi — Hasan Açıkgöz";
        break;
      case "makalelerim":
        html = renderArticlesPage();
        pageTitle = "Makalelerim — Hasan Açıkgöz";
        break;
      case "yazilar":
        html = renderWritingsPage(sub);
        pageTitle = "Yazılar, Değerlendirmeler ve Tavsiyeler — Hasan Açıkgöz";
        break;
      case "eserlerim":
        html = renderWorksPage();
        pageTitle = "Eserlerim — Hasan Açıkgöz";
        break;
      case "projeler":
        html = renderProjectsPage(sub);
        pageTitle = "Projeler ve Rehberlik — Hasan Açıkgöz";
        break;
      case "oku": {
        html = renderReaderPage(sub);
        const found = getAllReadableItems().find((i) => i.slug === sub);
        if (found) pageTitle = `${found.title} — Hasan Açıkgöz`;
        break;
      }
      default:
        html = renderHome();
        break;
    }

    document.title = pageTitle;
    appRoot.innerHTML = `<div class="view-enter">${html}</div>`;
    window.scrollTo({ top: 0, behavior: "instant" });
    updateReadingProgress();
    bindViewEvents();
  }

  function bindViewEvents() {
    // Makale filtreleme
    appRoot.querySelectorAll("[data-article-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.articleFilter = btn.getAttribute("data-article-filter");
        render();
      });
    });

    const articleInput = document.getElementById("article-filter-input");
    if (articleInput) {
      articleInput.addEventListener("input", (e) => {
        state.articleQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const nextInput = document.getElementById("article-filter-input");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    // Yazılar sekmeleri
    appRoot.querySelectorAll("[data-writing-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.writingTab = btn.getAttribute("data-writing-tab");
        window.location.hash = state.writingTab === "yazilar" ? "#yazilar" : `#yazilar/${state.writingTab}`;
      });
    });

    appRoot.querySelectorAll("[data-rec-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.recCategory = btn.getAttribute("data-rec-cat");
        render();
      });
    });

    // Projeler sekmeleri
    appRoot.querySelectorAll("[data-project-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.projectTab = btn.getAttribute("data-project-tab");
        window.location.hash = `#projeler/${state.projectTab}`;
      });
    });

    // Akordeon (Hizmet içi eğitimler)
    appRoot.querySelectorAll(".accordion-trigger").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const group = trigger.closest(".accordion-group");
        const panel = group.querySelector(".accordion-panel");
        const isOpen = group.classList.toggle("open");
        trigger.setAttribute("aria-expanded", String(isOpen));
        panel.hidden = !isOpen;
      });
    });

    // Kaynakça kopyalama
    appRoot.querySelectorAll("[data-copy-apa]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-copy-apa");
        const item = DATA.articles.find((a) => a.slug === slug);
        if (item) copyText(item.citationAPA, "APA kaynakçası panoya kopyalandı.");
      });
    });

    appRoot.querySelectorAll("[data-copy-mla]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-copy-mla");
        const item = DATA.articles.find((a) => a.slug === slug);
        if (item) copyText(item.citationMLA, "MLA kaynakçası panoya kopyalandı.");
      });
    });

    // Placeholder iletişim linki uyarısı
    appRoot.querySelectorAll("[data-placeholder-link]").forEach((a) => {
      a.addEventListener("click", (e) => {
        if (a.getAttribute("href").startsWith("#")) {
          e.preventDefault();
          showToast("Akademik profil bağlantınızı data/content.js dosyasından ekleyebilirsiniz.");
        }
      });
    });

    // Okuma görünümü kontrolleri
    const decBtn = document.getElementById("font-dec-btn");
    const resetBtn = document.getElementById("font-reset-btn");
    const incBtn = document.getElementById("font-inc-btn");
    const focusBtn = document.getElementById("focus-mode-btn");

    if (decBtn) {
      decBtn.addEventListener("click", () => {
        state.readerFontStep = Math.max(-1, state.readerFontStep - 1);
        applyReaderFontSize();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.readerFontStep = 0;
        applyReaderFontSize();
      });
    }
    if (incBtn) {
      incBtn.addEventListener("click", () => {
        state.readerFontStep = Math.min(1, state.readerFontStep + 1);
        applyReaderFontSize();
      });
    }
    if (focusBtn) {
      focusBtn.addEventListener("click", () => {
        state.focusMode = !state.focusMode;
        document.body.classList.toggle("focus-mode", state.focusMode);
        focusBtn.textContent = state.focusMode ? "Odak Modundan Çık" : "Odak Modu";
      });
    }

    // İçindekiler yumuşak kaydırma
    appRoot.querySelectorAll("[data-scroll-to]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.getElementById(link.getAttribute("data-scroll-to"));
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function updateReadingProgress() {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) {
      readingProgress.style.width = "0%";
      return;
    }
    const pct = Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100));
    readingProgress.style.width = `${pct}%`;
  }

  /* Genel Olay Dinleyicileri */
  themeToggleBtn.addEventListener("click", toggleTheme);

  mobileMenuBtn.addEventListener("click", () => {
    const isHidden = mobileNav.hidden;
    mobileNav.hidden = !isHidden;
    mobileMenuBtn.setAttribute("aria-expanded", String(isHidden));
  });

  openSearchBtn.addEventListener("click", openSearch);
  closeSearchBtn.addEventListener("click", closeSearch);
  searchModal.addEventListener("click", (e) => {
    if (e.target === searchModal) closeSearch();
  });
  searchInput.addEventListener("input", (e) => renderSearchResults(e.target.value));
  searchResultsEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-search-hit]")) closeSearch();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (searchModal.hidden) openSearch();
      else closeSearch();
    } else if (e.key === "Escape" && !searchModal.hidden) {
      closeSearch();
    }
  });

  window.addEventListener("hashchange", render);
  window.addEventListener("scroll", updateReadingProgress, { passive: true });

  initTheme();
  applyReaderFontSize();
  renderFooterFlags();
  render();
})();
