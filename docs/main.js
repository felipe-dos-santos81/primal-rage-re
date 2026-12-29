(() => {
  const header = document.querySelector(".site-header");
  const progress = document.getElementById("progress-bar");
  const tocLinks = Array.from(document.querySelectorAll(".toc a"));
  const tocList = document.querySelector(".toc ol");
  const mobileToc = window.matchMedia("(max-width: 960px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sections = tocLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  let ticking = false;
  let lastActive = null;

  function update() {
    const y = window.scrollY || window.pageYOffset;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    if (progress) {
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }

    if (header) {
      header.classList.toggle("is-scrolled", y > 8);
    }

    if (sections.length) {
      const probe = y + Math.min(260, window.innerHeight * 0.36);
      let current = sections[0].id;

      for (const section of sections) {
        if (section.offsetTop <= probe) current = section.id;
      }

      if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1].id;
      }

      let activeLink = null;

      for (const link of tocLinks) {
        if (link.getAttribute("href") === `#${current}`) {
          link.setAttribute("aria-current", "location");
          activeLink = link;
        } else {
          link.removeAttribute("aria-current");
        }
      }

      if (current !== lastActive && mobileToc.matches && tocList && activeLink) {
        const listRect = tocList.getBoundingClientRect();
        const linkRect = activeLink.getBoundingClientRect();
        const target =
          tocList.scrollLeft +
          (linkRect.left - listRect.left) -
          (tocList.clientWidth - linkRect.width) / 2;
        tocList.scrollTo({
          left: Math.max(0, target),
          behavior: reducedMotion.matches ? "auto" : "smooth",
        });
      }

      lastActive = current;
    }

    ticking = false;
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  update();

  document.querySelectorAll(".copy-btn").forEach((button) => {
    button.hidden = false;

    button.addEventListener("click", async () => {
      const target = document.getElementById(button.dataset.copyTarget);
      if (!target) return;

      const text = target.innerText.trim();
      const originalLabel = button.dataset.label || button.textContent.trim();
      button.dataset.label = originalLabel;

      try {
        await navigator.clipboard.writeText(text);
        button.textContent = button.dataset.copiedLabel || "Copied";
        button.classList.add("is-copied");
      } catch (error) {
        button.textContent = button.dataset.failedLabel || "Copy failed";
      }

      window.setTimeout(() => {
        button.textContent = originalLabel;
        button.classList.remove("is-copied");
      }, 1600);
    });
  });

  const reel = document.querySelector("[data-reel]");
  if (reel) {
    const video = reel.querySelector(".reel-video");
    const buttons = Array.from(reel.querySelectorAll(".reel-btn"));
    const caption = document.getElementById("reel-caption-text");

    const selectMoment = (button) => {
      buttons.forEach((candidate) => {
        candidate.setAttribute("aria-pressed", candidate === button ? "true" : "false");
      });
      caption.textContent = button.dataset.description;

      const start = () => {
        video.currentTime = Number(button.dataset.time);
        video.play().catch(() => {});
      };
      if (video.readyState >= 1) {
        start();
      } else {
        video.addEventListener("loadedmetadata", start, { once: true });
        video.load();
      }
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => selectMoment(button));
    });
  }

  const gallery = document.querySelector("[data-gallery]");
  const lightbox = document.getElementById("capture-lightbox");

  if (gallery && lightbox && typeof lightbox.showModal === "function") {
    const shots = Array.from(gallery.querySelectorAll(".shot"));
    const image = document.getElementById("lightbox-image");
    const count = document.getElementById("lightbox-count");
    const title = document.getElementById("lightbox-title");
    const caption = document.getElementById("lightbox-caption-text");
    const prev = lightbox.querySelector(".lightbox-prev");
    const next = lightbox.querySelector(".lightbox-next");
    const closeButton = lightbox.querySelector(".lightbox-close");
    let current = 0;
    let opener = null;

    const renderLightbox = () => {
      const shot = shots[current];
      const thumb = shot.querySelector("img");
      image.src = shot.dataset.full || shot.getAttribute("href");
      image.alt = thumb ? thumb.alt : shot.dataset.title || "";
      title.textContent = shot.dataset.title || "";
      caption.textContent = shot.dataset.caption || "";
      count.textContent = `${current + 1} / ${shots.length}`;
    };

    const openLightbox = (index, trigger) => {
      current = index;
      opener = trigger;
      renderLightbox();
      lightbox.showModal();
      document.documentElement.classList.add("is-lightbox-open");
    };

    const closeLightbox = () => {
      lightbox.close();
    };

    const stepLightbox = (delta) => {
      current = (current + delta + shots.length) % shots.length;
      renderLightbox();
    };

    shots.forEach((shot, index) => {
      shot.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        openLightbox(index, shot);
      });
    });

    prev.addEventListener("click", () => stepLightbox(-1));
    next.addEventListener("click", () => stepLightbox(1));
    closeButton.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", (event) => {
      // A backdrop click targets the dialog itself; keyboard clicks have no usable coordinates.
      if (event.target === lightbox) closeLightbox();
    });

    lightbox.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepLightbox(1);
      }
    });

    lightbox.addEventListener("close", () => {
      document.documentElement.classList.remove("is-lightbox-open");
      if (opener) opener.focus();
    });
  }
})();
