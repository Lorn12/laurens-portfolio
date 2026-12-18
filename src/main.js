import "./style.css";
/* Side-effect motion (hero / marquee / pulse). Bundled + hashed so iPhone
   cannot keep a stale /motion.js from public/. Still uses setInterval. */
import "./motion.js";

const asset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;

const projects = [
  {
    id: "dcp",
    kicker: "COMMERCIAL INTERIOR CONSTRUCTION",
    title: "DCP Construction",
    description:
      "Commercial and industrial interior construction website focused on communicating trade capabilities, selected work and bid opportunities.",
    industry: "Commercial construction",
    role: "UX/UI, design systems",
    tools: "Figma, reusable components",
    focus: "Interior trade services",
    image: asset("images/project-dcp-ui.webp?v=live"),
    imageAlt:
      "Live DCP Construction homepage showing Commercial Interior Construction That Keeps Projects Moving hero, navigation and bid CTAs",
  },
  {
    id: "abpd",
    kicker: "FOUNDATION / PIER DRILLING",
    title: "Affordable Bellbottom Pier Drilling",
    description:
      "Houston-area pier drilling website organized around specialized foundation services and clear quote pathways.",
    industry: "Foundation drilling",
    role: "UX/UI, website structure",
    tools: "Figma, WordPress, Elementor",
    focus: "Service clarity and quotes",
    image: asset("images/project-abpd-ui.webp"),
    imageAlt:
      "Live Affordable Bellbottom Pier Drilling homepage showing Pier Drilling in Greater Houston hero, navigation and quote CTAs",
  },
  {
    id: "tasquantum",
    kicker: "INDUSTRIAL EQUIPMENT",
    title: "Tasquantum",
    description:
      "Specialized equipment website organized so visitors can find drilling tools by machine type and move toward a quote.",
    industry: "Industrial equipment",
    role: "UX/UI, information architecture",
    tools: "Figma, website development",
    focus: "Equipment discovery",
    image: asset("images/project-tasquantum-ui.webp"),
    imageAlt: "Tasquantum homepage showing Precision Direct from Texas headline and industrial tooling imagery",
  },
];

const menuToggle = document.querySelector("[data-menu-toggle]");
const mobileNav = document.querySelector("[data-mobile-nav]");

menuToggle?.addEventListener("click", () => {
  const open = mobileNav?.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mobileNav.classList.remove("is-open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open menu");
  });
});

const carousel = document.querySelector("[data-carousel]");
let index = 0;
let enterToken = 0;

function renderCarousel(nextIndex) {
  if (!carousel) return;
  index = (nextIndex + projects.length) % projects.length;
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  const image = carousel.querySelector("[data-carousel-image]");
  const kicker = carousel.querySelector("[data-carousel-kicker]");
  const title = carousel.querySelector("[data-carousel-title]");
  const desc = carousel.querySelector("[data-carousel-desc]");
  const industry = carousel.querySelector("[data-carousel-industry]");
  const role = carousel.querySelector("[data-carousel-role]");
  const tools = carousel.querySelector("[data-carousel-tools]");
  const focus = carousel.querySelector("[data-carousel-focus]");
  const nextImage = carousel.querySelector("[data-carousel-next-image]");
  const nextName = carousel.querySelector("[data-carousel-next-name]");

  if (image) {
    const changing = image.getAttribute("src") && image.getAttribute("src") !== project.image;
    image.src = project.image;
    image.alt = project.imageAlt;
    image.classList.remove("is-entering");
    if (changing && !reducedMotion()) {
      const token = ++enterToken;
      image.classList.add("is-entering");
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (token !== enterToken) return;
          image.classList.remove("is-entering");
        });
      });
    }
  }
  if (kicker) kicker.textContent = project.kicker;
  if (title) title.textContent = project.title;
  if (desc) desc.textContent = project.description;
  if (industry) industry.textContent = project.industry;
  if (role) role.textContent = project.role;
  if (tools) tools.textContent = project.tools;
  if (focus) focus.textContent = project.focus;
  if (nextImage) {
    nextImage.src = next.image;
    nextImage.alt = "";
  }
  if (nextName) nextName.textContent = next.title;

  const caseLink = carousel.querySelector(".carousel__case");
  if (caseLink) caseLink.setAttribute("href", `${asset("work.html")}#work-${project.id}`);

  const indexLabel = carousel.querySelector("[data-carousel-index]");
  const totalLabel = carousel.querySelector("[data-carousel-total]");
  if (indexLabel) indexLabel.textContent = String(index + 1).padStart(2, "0");
  if (totalLabel) totalLabel.textContent = ` / ${String(projects.length).padStart(2, "0")}`;
  resetProgress();
  paintProgress(reducedMotion() ? 1 : 0);
}

function bindCarouselControl(selector, delta) {
  const control = carousel?.querySelector(selector);
  if (!control) return;

  control.addEventListener("click", (event) => {
    event.preventDefault();
    renderCarousel(index + delta);
  });
}

bindCarouselControl("[data-carousel-prev]", -1);
bindCarouselControl("[data-carousel-next]", 1);

const carouselImage = carousel?.querySelector(".carousel__image");
if (carouselImage) {
  let startX = 0;
  let tracking = false;

  carouselImage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      tracking = true;
      startX = event.clientX;
      carouselImage.setPointerCapture?.(event.pointerId);
    },
    { passive: true },
  );

  carouselImage.addEventListener("pointerup", (event) => {
    if (!tracking) return;
    tracking = false;
    const deltaX = event.clientX - startX;
    if (Math.abs(deltaX) < 40) return;
    renderCarousel(index + (deltaX < 0 ? 1 : -1));
  });

  carouselImage.addEventListener("pointercancel", () => {
    tracking = false;
  });
}

carousel?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    renderCarousel(index - 1);
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    renderCarousel(index + 1);
  }
});

const SLIDE_MS = 7000;
const segmentsRoot = carousel?.querySelector("[data-carousel-segments]");
const segmentFills = [];
const progressHolds = new Set();
let progressOrigin = performance.now();
let progressFrozen = 0;
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function reducedMotion() {
  return motionQuery.matches;
}

if (segmentsRoot) {
  projects.forEach(() => {
    const segment = document.createElement("span");
    segment.className = "carousel__segment";
    const fill = document.createElement("span");
    fill.className = "carousel__segment-fill";
    segment.appendChild(fill);
    segmentsRoot.appendChild(segment);
    segmentFills.push(fill);
  });
}

function holdProgress(reason) {
  if (progressHolds.has(reason)) return;
  if (progressHolds.size === 0) progressFrozen = performance.now();
  progressHolds.add(reason);
}

function releaseProgress(reason) {
  if (!progressHolds.has(reason)) return;
  progressHolds.delete(reason);
  if (progressHolds.size === 0 && progressFrozen) {
    progressOrigin += performance.now() - progressFrozen;
    progressFrozen = 0;
  }
}

function resetProgress() {
  progressOrigin = progressHolds.size ? progressFrozen : performance.now();
}

function progressAmount() {
  const end = progressHolds.size ? progressFrozen : performance.now();
  return Math.min(1, Math.max(0, (end - progressOrigin) / SLIDE_MS));
}

const nextProgress = carousel?.querySelector("[data-carousel-next-progress]");

function paintProgress(amount) {
  segmentFills.forEach((fill, segmentIndex) => {
    let scale = 0;
    if (segmentIndex < index) scale = 1;
    else if (segmentIndex === index) scale = amount;
    fill.style.transform = `scaleX(${scale})`;
  });
  if (nextProgress) nextProgress.style.transform = `scaleX(${amount})`;
}

if (carousel && segmentFills.length) {
  if (reducedMotion()) holdProgress("reduced");
  holdProgress("offscreen");

  carousel.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") holdProgress("hover");
  });
  carousel.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") releaseProgress("hover");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") holdProgress("hidden");
    else releaseProgress("hidden");
  });
  motionQuery.addEventListener("change", () => {
    if (reducedMotion()) holdProgress("reduced");
    else releaseProgress("reduced");
    paintProgress(reducedMotion() ? 1 : progressAmount());
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) releaseProgress("offscreen");
        else holdProgress("offscreen");
      });
    },
    { threshold: 0.35 },
  );
  observer.observe(carousel);

  window.setInterval(() => {
    if (reducedMotion() || progressHolds.size) return;
    const amount = progressAmount();
    if (amount >= 1) {
      renderCarousel(index + 1);
      return;
    }
    paintProgress(amount);
  }, 50);
}

renderCarousel(0);

/* Pulse + capabilities marquee + hero rotation live in ./motion.js. */
