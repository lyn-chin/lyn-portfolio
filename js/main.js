/* ==========================================================================
   網站主邏輯（雙語切換、作品渲染、分類篩選、手機選單、捲動偵測）
   ========================================================================== */

(function () {
  "use strict";

  document.documentElement.classList.add("js-reveal");

  const STORAGE_LANG_KEY = "lyn_portfolio_lang";
  let currentLang = getInitialLanguage();
  let selectedProjectId = null;
  let previewProjectId = null;

  function getInitialLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === "en" || saved === "zh-TW") {
        return saved;
      }
    } catch (err) {
      // 忽略瀏覽器儲存空間限制
    }
    return "en";
  }

  function getTranslation(path, lang) {
    const dict = window.LYN_I18N[lang] || window.LYN_I18N.en;
    const keys = path.split(".");
    let value = dict;
    for (const key of keys) {
      if (value && Object.prototype.hasOwnProperty.call(value, key)) {
        value = value[key];
      } else {
        value = null;
        break;
      }
    }
    if (value !== null) return value;

    let fallback = window.LYN_I18N.en;
    for (const key of keys) {
      if (fallback && Object.prototype.hasOwnProperty.call(fallback, key)) {
        fallback = fallback[key];
      } else {
        return "";
      }
    }
    return fallback;
  }

  function pickLocalized(obj, lang) {
    if (!obj) return "";

    if (typeof obj === "string") {
      return obj;
    }

    // 如果是陣列，直接回傳
    if (Array.isArray(obj)) {
      return obj;
    }

    // 如果是雙語物件，依照目前語言選擇
    return obj[lang] || obj.en || "";
  }

  function applyStaticTranslations() {
    document.documentElement.lang = currentLang === "zh-TW" ? "zh-Hant" : "en";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const text = getTranslation(key, currentLang);
      if (text) {
        el.textContent = text;
      }
    });

    document.querySelectorAll("[data-lang-label]").forEach((span) => {
      const target = span.getAttribute("data-lang-label");
      span.classList.toggle("is-current", target === currentLang);
    });
  }



  function renderProjectVisual(project) {
    const imagePath = typeof project.image === "string"
      ? project.image.trim()
      : "";

    // 沒有圖片路徑時，顯示佔位方塊
    if (!imagePath) {
      return `
      <div class="work-placeholder">
        <span class="work-placeholder-label">IMAGE NOT AVAILABLE</span>
        <span class="work-placeholder-number">${escapeHtml(project.id)}</span>
      </div>
    `;
    }

    // 判斷目前是否在作品詳細頁面
    const prefix = document.querySelector("#project-detail") ? "../" : "";

    // 有圖片路徑時，顯示圖片
    return `
    <img
      src="${prefix}${escapeHtml(imagePath)}"
      alt="${escapeHtml(pickLocalized(project.title, currentLang))}"
      loading="lazy"
      onerror="
        const placeholder = document.createElement('div');
        placeholder.className = 'work-placeholder';
        placeholder.innerHTML = '<span class=&quot;work-placeholder-label&quot;>IMAGE NOT AVAILABLE</span>';
        this.replaceWith(placeholder);
      "
    />
  `;
  }


  function renderWorks() {
    const grid = document.getElementById("works-grid");
    if (!grid || !window.LYN_DATA) return;

    const projects = window.LYN_DATA.projects;
    if (!projects || projects.length === 0) {
      grid.innerHTML = "<p>No projects available.</p>";
      return;
    }

    // 如果尚未選擇作品，預設使用 featured: true 的作品
    // 如果沒有設定 featured，則預設使用第一個作品
    if (!selectedProjectId || !projects.some(p => p.id === selectedProjectId)) {
      const featured = projects.find(p => p.featured);
      selectedProjectId = featured ? featured.id : projects[0].id;
    }

    if (!previewProjectId || !projects.some(p => p.id === previewProjectId)) {
      previewProjectId = selectedProjectId;
    }

    const selectedProject = projects.find(p => p.id === selectedProjectId);
    const previewProject = projects.find(p => p.id === previewProjectId);

    const getProjectTitle = (project) =>
      pickLocalized(project.title, currentLang);

    const getProjectCategory = (project) =>
      pickLocalized(project.category, currentLang);

    const getProjectDescription = (project) =>
      pickLocalized(project.description, currentLang);

    // 檢查是否有有效的外部作品連結
    const getProjectLink = (project) => {
      const url = project.url?.trim() || "";
      return /^https?:\/\//i.test(url) ? url : "";
    };

    // 更新主視覺
    const renderPreview = (project) => {
      const title = escapeHtml(getProjectTitle(project));
      const category = escapeHtml(getProjectCategory(project));

      return `
      <div class="gallery-main-visual">
        <div class="gallery-main-image">
          ${renderProjectVisual(project, false)}
        </div>
        <div class="gallery-main-heading">
          <span class="mono-label">${category}</span>
          <h3>${title}</h3>
        </div>
      </div>
    `;
    };

    // 更新下方作品資訊
    const renderDetails = (project) => {
      const title = escapeHtml(getProjectTitle(project));
      const category = escapeHtml(getProjectCategory(project));
      const description = escapeHtml(getProjectDescription(project));
      const url = getProjectLink(project);

      return `
      <div class="gallery-details">
        <div class="gallery-details-info">
          <span class="mono-label">${category}</span>
          <h3>${title}</h3>
          <p>${description}</p>
        </div>

        ${url
          ? `<a class="gallery-project-link"
                 href="${escapeHtml(url)}"
                 target="_blank"
                 rel="noopener noreferrer">
                 VIEW PROJECT <span aria-hidden="true">↗</span>
               </a>`
          : ""
        }
      </div>
    `;
    };

    // 初次建立作品展示區
    grid.innerHTML = `
    <div class="gallery-layout">
      <div class="gallery-main" id="gallery-main">
        ${renderPreview(previewProject)}
      </div>

      <div class="gallery-thumbnails" aria-label="Select a project">
        ${projects.map((project, index) => `
          <button
            type="button"
            class="gallery-thumb ${project.id === previewProjectId ? "is-previewing" : ""} ${project.id === selectedProjectId ? "is-selected" : ""}"
            data-project-id="${escapeHtml(project.id)}"
            aria-label="Preview ${escapeHtml(getProjectTitle(project))}"
            aria-pressed="${project.id === selectedProjectId}"
          >
            <span class="gallery-thumb-number">
              ${String(index + 1).padStart(2, "0")}
            </span>
            <span class="gallery-thumb-title">
              ${escapeHtml(getProjectTitle(project))}
            </span>
          </button>
        `).join("")}
      </div>
    </div>

    <div id="gallery-details">
      ${renderDetails(selectedProject)}
    </div>
  `;

    const main = document.getElementById("gallery-main");
    const details = document.getElementById("gallery-details");
    const thumbnails = grid.querySelectorAll(".gallery-thumb");

    // 更新主視覺，不更改已選定的作品資訊
    function updatePreview(project) {
      previewProjectId = project.id;

      // 更新左側主視覺
      main.innerHTML = renderPreview(project);

      // 同時更新下方作品說明
      details.innerHTML = renderDetails(project);

      // 更新右側作品清單的預覽狀態
      thumbnails.forEach((button) => {
        button.classList.toggle(
          "is-previewing",
          button.dataset.projectId === project.id
        );
      });
    }

    // 點擊後選定作品，並更新下方資訊
    function selectProject(project) {
      selectedProjectId = project.id;
      previewProjectId = project.id;

      updatePreview(project);

      thumbnails.forEach((button) => {
        const isSelected = button.dataset.projectId === project.id;

        button.classList.toggle("is-selected", isSelected);
        button.setAttribute("aria-pressed", String(isSelected));
      });
    }

    thumbnails.forEach((button) => {
      const project = projects.find(
        p => p.id === button.dataset.projectId
      );

      // 電腦：滑鼠移過去時預覽作品
      button.addEventListener("mouseenter", () => {
        updatePreview(project);
      });

      // 鍵盤操作：焦點移到作品時也能預覽
      button.addEventListener("focus", () => {
        updatePreview(project);
      });

      // 點擊或手機觸控：選定作品
      button.addEventListener("click", () => {
        selectProject(project);
      });
    });

    // 滑鼠離開整個作品區時，恢復已選定的作品
    grid.addEventListener("mouseleave", () => {
      const selected = projects.find(p => p.id === selectedProjectId);
      if (selected) updatePreview(selected);
    });
  }

  function renderExperiments() {
    const grid = document.getElementById("experiments-grid");
    if (!grid || !window.LYN_DATA) return;

    grid.innerHTML = window.LYN_DATA.experiments
      .map((exp) => {
        const title = escapeHtml(pickLocalized(exp.title, currentLang));
        const category = escapeHtml(pickLocalized(exp.category, currentLang));
        return `
          <article class="experiment-item">
            <div class="experiment-thumb" aria-hidden="true">
              <span class="experiment-symbol">${escapeHtml(exp.symbol)}</span>
            </div>
            <span class="mono-label">${category}</span>
            <h3 class="experiment-title">${title}</h3>
          </article>
        `;
      })
      .join("");
  }

  function renderAboutLists() {
    const interestsEl = document.getElementById("interests-list");
    const skillsEl = document.getElementById("skills-grid");
    if (!window.LYN_DATA) return;

    if (interestsEl) {
      interestsEl.innerHTML = window.LYN_DATA.interests
        .map((item) => `<li class="interest-item">${escapeHtml(pickLocalized(item, currentLang))}</li>`)
        .join("");
    }

    if (skillsEl) {
      skillsEl.innerHTML = window.LYN_DATA.skills
        .map((group) => {
          const groupTitle = escapeHtml(pickLocalized(group.group, currentLang));
          const listItems = group.items
            .map((skill) => `<li>${escapeHtml(skill)}</li>`)
            .join("");
          return `
            <div>
              <h5 class="skill-group-title">${groupTitle}</h5>
              <ul class="skill-list">${listItems}</ul>
            </div>
          `;
        })
        .join("");
    }
  }

  function renderExperience() {
    const container = document.getElementById("experience-list");
    if (!container || !window.LYN_DATA) return;

    container.innerHTML = window.LYN_DATA.experience
      .map((group) => {
        const cat = escapeHtml(pickLocalized(group.category, currentLang));
        const entries = group.entries
          .map((entry) => {
            const title = escapeHtml(pickLocalized(entry.title, currentLang));
            const detail = escapeHtml(pickLocalized(entry.detail, currentLang));
            const meta = escapeHtml(pickLocalized(entry.meta, currentLang));
            return `
              <div class="experience-entry">
                <div>
                  <h3 class="experience-entry-title">${title}</h3>
                  <p class="experience-entry-detail">${detail}</p>
                </div>
                <span class="experience-entry-meta">${meta}</span>
              </div>
            `;
          })
          .join("");

        return `
          <div class="experience-group">
            <div class="experience-category">${cat}</div>
            <div class="experience-items">${entries}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderContact() {
    const container = document.getElementById("contact-list");
    if (!container || !window.LYN_DATA) return;

    container.innerHTML = window.LYN_DATA.contact
      .map((item) => {
        const label = escapeHtml(pickLocalized(item.label, currentLang));
        const display = escapeHtml(pickLocalized(item.display, currentLang));
        const hasUrl = Boolean(item.url && item.url.trim() !== "");

        if (hasUrl) {
          return `
            <li class="contact-row">
              <a class="contact-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">
                <span class="contact-label">${label}</span>
                <span class="contact-value">${display} <span aria-hidden="true">&nearr;</span></span>
              </a>
            </li>
          `;
        }

        return `
          <li class="contact-row">
            <div class="contact-placeholder">
              <span class="contact-label">${label}</span>
              <span class="contact-value">[ ${display} ]</span>
            </div>
          </li>
        `;
      })
      .join("");
  }

  function renderCaseStudy() {
    const root = document.getElementById("project-detail");
    if (!root || !window.LYN_DATA) return;

    const projectId = root.getAttribute("data-project-id");
    const projects = window.LYN_DATA.projects;
    const index = projects.findIndex((p) => p.id === projectId);
    const project = index >= 0 ? projects[index] : projects[0];
    const currentIndex = index >= 0 ? index : 0;

    const title = pickLocalized(project.title, currentLang);
    const category = pickLocalized(project.categoryLabel, currentLang);
    const intro = pickLocalized(project.intro, currentLang);

    document.title = `${title} — LYN.`;

    const metaCodeEl = document.getElementById("case-meta-code");
    const catEl = document.getElementById("case-category");
    const yearEl = document.getElementById("case-year");
    const titleEl = document.getElementById("case-title");
    const introEl = document.getElementById("case-intro");
    const heroMediaEl = document.getElementById("case-hero-media");
    const overviewEl = document.getElementById("case-overview");
    const rolesEl = document.getElementById("case-roles");
    const toolsEl = document.getElementById("case-tools");
    const processEl = document.getElementById("case-process");
    const outcomeEl = document.getElementById("case-outcome");
    const reflectionEl = document.getElementById("case-reflection");

    if (metaCodeEl) metaCodeEl.textContent = `CASE STUDY / 0${currentIndex + 1}`;
    if (catEl) catEl.textContent = category;
    if (yearEl) yearEl.textContent = project.year || "";
    if (titleEl) titleEl.textContent = title;
    if (introEl) introEl.textContent = intro;
    if (heroMediaEl) heroMediaEl.innerHTML = renderProjectVisual(project, true);

    if (overviewEl) {
      const paragraphs = pickLocalized(project.overview, currentLang) || [];
      overviewEl.innerHTML = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    }

    if (rolesEl) {
      const roles = pickLocalized(project.roles, currentLang) || [];
      rolesEl.innerHTML = roles.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    }

    if (toolsEl) {
      toolsEl.textContent = project.tools || "";
    }

    if (processEl) {
      processEl.innerHTML = (project.process || [])
        .map((step) => {
          const stepTitle = escapeHtml(pickLocalized(step.title, currentLang));
          const stepDesc = escapeHtml(pickLocalized(step.desc, currentLang));
          return `
            <article class="process-step">
              <span class="mono-label">STEP ${escapeHtml(step.step)}</span>
              <h3 class="process-step-title">${stepTitle}</h3>
              <p class="process-step-desc">${stepDesc}</p>
              <div class="process-step-visual">[ PROCESS VISUAL / SKETCH SLOT ]</div>
            </article>
          `;
        })
        .join("");
    }

    if (outcomeEl) {
      const outcomeText = escapeHtml(pickLocalized(project.outcome, currentLang));
      outcomeEl.innerHTML = `
        <div class="case-outcome-frame">
          ${renderProjectVisual(project, true)}
        </div>
        <p class="case-outcome-note">${outcomeText}</p>
      `;
    }

    if (reflectionEl) {
      const refParagraphs = pickLocalized(project.reflection, currentLang) || [];
      reflectionEl.innerHTML = refParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    }

    const prevProject = projects[(currentIndex - 1 + projects.length) % projects.length];
    const nextProject = projects[(currentIndex + 1) % projects.length];

    const prevLink = document.getElementById("case-prev");
    const prevTitle = document.getElementById("case-prev-title");
    const nextLink = document.getElementById("case-next");
    const nextTitle = document.getElementById("case-next-title");

    if (prevLink && prevTitle) {
      prevLink.href = `${prevProject.id}.html`;
      prevTitle.textContent = pickLocalized(prevProject.title, currentLang);
    }

    if (nextLink && nextTitle) {
      nextLink.href = `${nextProject.id}.html`;
      nextTitle.textContent = pickLocalized(nextProject.title, currentLang);
    }
  }

  function setupLanguageToggle() {
    const toggleBtn = document.getElementById("lang-toggle");
    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", () => {
      const scrollY = window.scrollY;
      currentLang = currentLang === "en" ? "zh-TW" : "en";

      try {
        localStorage.setItem(STORAGE_LANG_KEY, currentLang);
      } catch (err) {
        // 忽略儲存錯誤
      }

      renderAll();
      window.scrollTo(0, scrollY);
    });
  }

  function setupFilters() {
    const buttons = document.querySelectorAll(".filter-btn");
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-filter") || "all";
        buttons.forEach((b) => {
          const isActive = b === btn;

          b.classList.toggle("is-active", isActive);
          b.setAttribute("aria-pressed", String(isActive));
        });

        renderWorks();
      });
    });
  }

  function setupMobileMenu() {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const mobileMenu = document.getElementById("mobile-menu");
    if (!menuBtn || !mobileMenu) return;

    function closeMenu() {
      mobileMenu.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    }

    menuBtn.addEventListener("click", () => {
      const isOpen = !mobileMenu.hidden;
      mobileMenu.hidden = isOpen;
      menuBtn.setAttribute("aria-expanded", String(!isOpen));
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 767 && !mobileMenu.hidden) {
        closeMenu();
      }
    });
  }

  function setupScrollSpy() {
    const sections = document.querySelectorAll("main > section[id]");
    const navLinks = document.querySelectorAll(".main-nav .nav-link");
    if (!sections.length || !navLinks.length) return;
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            const activeTarget = id === "experiments" ? "works" : id;
            navLinks.forEach((link) => {
              link.classList.toggle(
                "is-active",
                link.getAttribute("data-section") === activeTarget
              );
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
  }

  function setupSectionReveal() {
    const targets = document.querySelectorAll(".section");
    if (!targets.length || !("IntersectionObserver" in window)) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    targets.forEach((section, idx) => {
      if (idx > 0) section.classList.add("reveal-target");
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    targets.forEach((section, idx) => {
      if (idx > 0) observer.observe(section);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderAll() {
    applyStaticTranslations();
    renderWorks();
    renderExperiments();
    renderAboutLists();
    renderExperience();
    renderContact();
    renderCaseStudy();
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderAll();
    setupLanguageToggle();
    setupFilters();
    setupMobileMenu();
    setupScrollSpy();
    setupSectionReveal();
  });
})();

function resizeStudentCard() {
  const wrapper = document.querySelector(".student-card-wrapper");
  const card = document.querySelector(".student-card");

  if (!wrapper || !card) return;

  const designWidth = 600;
  const scale = Math.min(
    wrapper.clientWidth / designWidth,
    1
  );

  card.style.transform = `scale(${scale})`;

  wrapper.style.height = `${350 * scale}px`;
}

window.addEventListener("resize", resizeStudentCard);

resizeStudentCard();

