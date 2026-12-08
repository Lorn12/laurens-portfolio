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

/* —— Button pulse (real ring + translate3d — iOS freezes ::after / CSS keyframes) —— */
const PULSE_DURATION_MS = 1600;
const pulseDots = [...document.querySelectorAll(".dot--pulse")];
const pulseRings = pulseDots.map((dot) => {
  let ring = dot.querySelector(".dot__ring");
  if (!ring) {
    ring = document.createElement("span");
    ring.className = "dot__ring";
    ring.setAttribute("aria-hidden", "true");
    dot.appendChild(ring);
  }
  ring.style.willChange = "transform, opacity";
  return ring;
});
let pulseFrame = 0;
let pulseTimer = 0;
let pulseLastTime = 0;
let pulseOrigin = performance.now();

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

function paintPulse(now) {
  const cycle = ((now - pulseOrigin) % PULSE_DURATION_MS) / PULSE_DURATION_MS;
  const eased = easeOutCubic(cycle);
  const scale = 1 + eased * 1.75;
  const opacity = String(0.9 * (1 - eased));
  const transform = `translate3d(0,0,0) scale(${scale})`;

  for (const ring of pulseRings) {
    ring.style.transform = transform;
    ring.style.webkitTransform = transform;
    ring.style.opacity = opacity;
  }
}

function tickPulse(now) {
  if (!pulseRings.length) {
    pulseFrame = 0;
    return;
  }
  pulseLastTime = now;
  paintPulse(now);
  pulseFrame = requestAnimationFrame(tickPulse);
}

function startPulse() {
  if (!pulseRings.length) return;
  if (!pulseFrame) {
    pulseFrame = requestAnimationFrame(tickPulse);
  }
  /* Watchdog: iOS Safari can stall rAF while the page is visible */
  if (!pulseTimer) {
    pulseTimer = window.setInterval(() => {
      if (performance.now() - pulseLastTime > 80) {
        tickPulse(performance.now());
      }
    }, 50);
  }
}

if (pulseRings.length) {
  startPulse();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      pulseOrigin = performance.now();
      pulseLastTime = 0;
      startPulse();
    }
  });
}

/* —— Capability marquee (scrollLeft + rAF — same as ABPD; survives iPhone) —— */
const capabilityTrack = document.querySelector("[data-capability-track]");
const capabilityMarquee = document.querySelector("[data-capability-marquee]");
const capabilitySet = document.querySelector("[data-capability-set]");
const CAPABILITY_PX_PER_SECOND = 40;

let capabilitySetWidth = 0;
let capabilityOffset = 0;
let capabilityLastTime = 0;
let capabilityFrame = 0;
let capabilityTimer = 0;
let capabilityViewportWidth = window.innerWidth;

function stopCapabilityMarquee() {
  if (capabilityFrame) {
    cancelAnimationFrame(capabilityFrame);
    capabilityFrame = 0;
  }
  if (capabilityTimer) {
    window.clearInterval(capabilityTimer);
    capabilityTimer = 0;
  }
}

function tickCapabilityMarquee(now) {
  if (!capabilityTrack || !capabilitySetWidth) {
    capabilityFrame = 0;
    return;
  }

  if (!capabilityLastTime) capabilityLastTime = now;
  const delta = Math.min((now - capabilityLastTime) / 1000, 0.05);
  capabilityLastTime = now;
  capabilityOffset = (capabilityOffset + CAPABILITY_PX_PER_SECOND * delta) % capabilitySetWidth;
  capabilityTrack.scrollLeft = capabilityOffset;
  capabilityFrame = requestAnimationFrame(tickCapabilityMarquee);
}

function startCapabilityMarquee() {
  if (!capabilitySetWidth) return;
  if (!capabilityFrame) {
    capabilityLastTime = 0;
    capabilityFrame = requestAnimationFrame(tickCapabilityMarquee);
  }
  /* Watchdog: iOS Safari can stall rAF while the page is visible */
  if (!capabilityTimer) {
    capabilityTimer = window.setInterval(() => {
      if (performance.now() - capabilityLastTime > 80) {
        tickCapabilityMarquee(performance.now());
      }
    }, 50);
  }
}

function updateCapabilityMarquee() {
  if (!capabilityTrack || !capabilityMarquee || !capabilitySet) return;

  stopCapabilityMarquee();
  capabilityMarquee.querySelectorAll("[data-capability-clone]").forEach((node) => node.remove());
  capabilityTrack.scrollLeft = 0;
  capabilityOffset = 0;

  const setWidth = capabilitySet.offsetWidth;
  const trackWidth = capabilityTrack.clientWidth;
  if (!setWidth) return;

  capabilitySetWidth = setWidth;

  const copies = Math.max(2, Math.ceil((trackWidth + setWidth) / setWidth));
  for (let i = 1; i < copies; i += 1) {
    const clone = capabilitySet.cloneNode(true);
    clone.removeAttribute("data-capability-set");
    clone.setAttribute("data-capability-clone", "");
    clone.setAttribute("aria-hidden", "true");
    capabilityMarquee.appendChild(clone);
  }

  startCapabilityMarquee();
}

function onCapabilityViewportChange() {
  if (window.innerWidth === capabilityViewportWidth) return;
  capabilityViewportWidth = window.innerWidth;
  updateCapabilityMarquee();
}

if (capabilityTrack && capabilityMarquee && capabilitySet) {
  updateCapabilityMarquee();
  requestAnimationFrame(() => requestAnimationFrame(updateCapabilityMarquee));
  window.addEventListener("resize", onCapabilityViewportChange);
  window.addEventListener("orientationchange", () => {
    capabilityViewportWidth = -1;
    onCapabilityViewportChange();
  });
  window.addEventListener("pageshow", updateCapabilityMarquee);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      capabilityLastTime = 0;
      startCapabilityMarquee();
    }
  });
  document.fonts?.ready.then(updateCapabilityMarquee);
}
