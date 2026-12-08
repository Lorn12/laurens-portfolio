import "./style.css";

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
    image: asset("images/project-dcp.webp"),
    imageAlt: "Commercial interior construction site with framing and unfinished ceiling systems",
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
    image: asset("images/project-abpd-thumb.webp"),
    imageAlt: "Pier drilling equipment on a construction site",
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
    image: asset("images/about-secondary.webp"),
    imageAlt: "Industrial interior atmosphere pending approved Tasquantum project photography",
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
    const swap = () => {
      image.src = project.image;
      image.alt = project.imageAlt;
      image.classList.remove("is-fading");
    };

    if (image.getAttribute("src") && image.getAttribute("src") !== project.image) {
      image.classList.add("is-fading");
      window.setTimeout(swap, 120);
    } else {
      swap();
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

renderCarousel(0);

/* Pulse + capabilities marquee live in /motion.js (classic script for iPhone). */
