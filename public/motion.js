/**
 * iPhone Chrome/Safari motion — classic script (not type=module).
 * Uses setInterval as the primary driver because iOS Low Power Mode
 * throttles requestAnimationFrame hard. Same approach as ABPD/DCP.
 */
(function () {
  "use strict";

  /* —— Button pulse rings —— */
  var PULSE_MS = 1600;
  var pulseDots = document.querySelectorAll(".dot--pulse");
  var pulseRings = [];
  var pulseOrigin = performance.now();

  for (var i = 0; i < pulseDots.length; i += 1) {
    var dot = pulseDots[i];
    var ring = dot.querySelector(".dot__ring");
    if (!ring) {
      ring = document.createElement("span");
      ring.className = "dot__ring";
      ring.setAttribute("aria-hidden", "true");
      dot.appendChild(ring);
    }
    ring.style.willChange = "transform, opacity";
    pulseRings.push(ring);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function paintPulse(now) {
    if (!pulseRings.length) return;
    var cycle = ((now - pulseOrigin) % PULSE_MS) / PULSE_MS;
    var eased = easeOutCubic(cycle);
    var scale = 1 + eased * 1.75;
    var opacity = String(0.9 * (1 - eased));
    var transform = "translate3d(0,0,0) scale(" + scale + ")";
    for (var r = 0; r < pulseRings.length; r += 1) {
      pulseRings[r].style.webkitTransform = transform;
      pulseRings[r].style.transform = transform;
      pulseRings[r].style.opacity = opacity;
    }
  }

  if (pulseRings.length) {
    paintPulse(performance.now());
    window.setInterval(function () {
      paintPulse(performance.now());
    }, 32);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        pulseOrigin = performance.now();
      }
    });
  }

  /* —— Capabilities marquee (scrollLeft, ABPD pattern) —— */
  var track = document.querySelector("[data-capability-track]");
  var marquee = document.querySelector("[data-capability-marquee]");
  var set = document.querySelector("[data-capability-set]");
  var PX_PER_SEC = 40;
  var setWidth = 0;
  var offset = 0;
  var last = 0;
  var timer = 0;
  var resizeTimer = 0;
  var measureTimer = 0;
  var lastViewWidth = -1;

  function stopMarquee() {
    if (timer) {
      window.clearInterval(timer);
      timer = 0;
    }
  }

  function tickMarquee(now) {
    if (!track || !setWidth) return;
    if (!last) last = now;
    var delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    offset += PX_PER_SEC * delta;
    if (offset >= setWidth) offset -= setWidth;
    track.scrollLeft = offset;
  }

  function startMarquee() {
    if (!setWidth || timer) return;
    last = 0;
    timer = window.setInterval(function () {
      tickMarquee(performance.now());
    }, 32);
  }

  function measureSetWidth() {
    if (!set) return 0;
    /* Prefer exact layout width; round to avoid subpixel loop hitch */
    var rect = set.getBoundingClientRect().width;
    return Math.round(rect) || set.offsetWidth || 0;
  }

  function updateMarquee() {
    if (!track || !marquee || !set) return;
    stopMarquee();

    var clones = marquee.querySelectorAll("[data-capability-clone]");
    for (var c = 0; c < clones.length; c += 1) {
      clones[c].parentNode.removeChild(clones[c]);
    }
    track.scrollLeft = 0;
    offset = 0;

    var width = measureSetWidth();
    var view = track.clientWidth;
    if (!width) {
      /* Layout not ready — retry instead of leaving the ticker stuck */
      window.clearTimeout(measureTimer);
      measureTimer = window.setTimeout(updateMarquee, 120);
      return;
    }

    setWidth = width;
    lastViewWidth = view;

    var copies = Math.max(2, Math.ceil((view + width) / width) + 1);
    for (var n = 1; n < copies; n += 1) {
      var clone = set.cloneNode(true);
      clone.removeAttribute("data-capability-set");
      clone.setAttribute("data-capability-clone", "");
      clone.setAttribute("aria-hidden", "true");
      marquee.appendChild(clone);
    }
    startMarquee();
  }

  function scheduleMarqueeUpdate() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      /* Double rAF so flex/font layout settles after resize */
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(updateMarquee);
      });
    }, 80);
  }

  function onResize() {
    scheduleMarqueeUpdate();
  }

  if (track && marquee && set) {
    updateMarquee();
    window.setTimeout(updateMarquee, 100);
    window.setTimeout(updateMarquee, 500);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", function () {
      scheduleMarqueeUpdate();
    });
    window.addEventListener("pageshow", updateMarquee);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        last = 0;
        if (!timer) startMarquee();
        scheduleMarqueeUpdate();
      }
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateMarquee);
    }
    if (typeof ResizeObserver !== "undefined") {
      var ro = new ResizeObserver(function () {
        if (Math.abs(track.clientWidth - lastViewWidth) < 1 && setWidth) {
          var next = measureSetWidth();
          if (next && Math.abs(next - setWidth) < 1) return;
        }
        scheduleMarqueeUpdate();
      });
      ro.observe(track);
      ro.observe(set);
    }
  }

  /* —— Hero background rotation ——
     Hold ~8s, then a 1500ms ease-in-out crossfade. Zoom is background-only.
     The pipework mask tracks frame 01 and fades with it.
     iPhone notes: setInterval (not rAF), no img.decode(), resolve lazy
     URLs from the frame-01 src (Vite rewrites src but not data-src). */
  var heroRoot = document.querySelector("[data-hero-rotation]");
  var heroFg = document.querySelector("[data-hero-fg]");
  var heroSlides = heroRoot ? heroRoot.querySelectorAll("[data-hero-slide]") : [];
  var heroMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var HERO_HOLD = 8000;
  var HERO_FADE = 1500;
  var HERO_SCALE = 0.04;
  var HERO_LOAD_MS = 10000;

  if (heroRoot && heroSlides.length) {
    var heroList = [];
    for (var h = 0; h < heroSlides.length; h += 1) heroList.push(heroSlides[h]);

    var heroIndex = 0;
    var heroMode = "hold";
    var heroModeStart = performance.now();
    var heroTimer = 0;
    var heroPausedAt = 0;
    var heroReady = false;
    var heroHolds = { hidden: false, offscreen: false };
    var heroLayerImgs = [];

    function collectHeroLayers() {
      heroLayerImgs = [];
      for (var i = 0; i < heroList.length; i += 1) {
        var bg = heroList[i].querySelector(".hero__bg");
        if (bg) heroLayerImgs.push(bg);
      }
      if (heroFg) heroLayerImgs.push(heroFg);
    }

    function armHeroLayers(active) {
      collectHeroLayers();
      for (var i = 0; i < heroLayerImgs.length; i += 1) {
        var img = heroLayerImgs[i];
        img.style.willChange = active ? "transform, opacity" : "auto";
        img.style.webkitBackfaceVisibility = "hidden";
        img.style.backfaceVisibility = "hidden";
        img.style.webkitTransformOrigin = "center center";
        img.style.transformOrigin = "center center";
      }
      for (var s = 0; s < heroList.length; s += 1) {
        heroList[s].style.willChange = active ? "opacity" : "auto";
        heroList[s].style.webkitBackfaceVisibility = "hidden";
        heroList[s].style.backfaceVisibility = "hidden";
        heroList[s].style.webkitTransform = "translate3d(0,0,0)";
        heroList[s].style.transform = "translate3d(0,0,0)";
      }
    }

    function heroEase(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function heroTransform(scale) {
      return "translate3d(0,0,0) scale(" + scale + ")";
    }

    function paintHeroLayer(img, scale) {
      if (!img) return;
      var transform = heroTransform(scale);
      img.style.webkitTransform = transform;
      img.style.transform = transform;
    }

    function paintHeroSlide(slide, opacity, scale, zIndex) {
      slide.style.opacity = String(opacity);
      slide.style.zIndex = String(zIndex);
      paintHeroLayer(slide.querySelector(".hero__bg"), scale);
    }

    function paintHeroFg(opacity, scale) {
      if (!heroFg) return;
      heroFg.style.opacity = String(opacity);
      paintHeroLayer(heroFg, scale);
    }

    function paintHero(now) {
      var count = heroList.length;
      var i;
      if (heroMode === "fade") {
        var fadeT = Math.min((now - heroModeStart) / HERO_FADE, 1);
        var eased = heroEase(fadeT);
        var next = (heroIndex + 1) % count;
        for (i = 0; i < count; i += 1) {
          if (i === heroIndex) paintHeroSlide(heroList[i], 1, 1 + HERO_SCALE, 1);
          else if (i === next) paintHeroSlide(heroList[i], eased, 1, 2);
          else paintHeroSlide(heroList[i], 0, 1, 0);
        }
        if (heroIndex === 0) paintHeroFg(1 - eased, 1 + HERO_SCALE);
        else if (next === 0) paintHeroFg(eased, 1);
        else paintHeroFg(0, 1);
        return;
      }

      var holdT = Math.min((now - heroModeStart) / HERO_HOLD, 1);
      var scale = 1 + HERO_SCALE * holdT;
      for (i = 0; i < count; i += 1) {
        if (i === heroIndex) paintHeroSlide(heroList[i], 1, scale, 1);
        else paintHeroSlide(heroList[i], 0, 1, 0);
      }
      paintHeroFg(heroIndex === 0 ? 1 : 0, heroIndex === 0 ? scale : 1);
    }

    function heroBlocked() {
      return heroHolds.hidden || heroHolds.offscreen || heroMotion.matches || !heroReady;
    }

    function stopHero() {
      if (heroTimer) {
        window.clearInterval(heroTimer);
        heroTimer = 0;
      }
    }

    function syncHero() {
      var now = performance.now();
      if (heroBlocked()) {
        if (!heroPausedAt) heroPausedAt = now;
        stopHero();
        return;
      }
      if (heroPausedAt) {
        heroModeStart += now - heroPausedAt;
        heroPausedAt = 0;
      }
      if (!heroTimer) {
        heroTimer = window.setInterval(function () {
          tickHero(performance.now());
        }, 32);
      }
    }

    function tickHero(now) {
      if (heroBlocked()) return;
      var elapsed = now - heroModeStart;
      if (heroMode === "hold" && elapsed >= HERO_HOLD) {
        heroMode = "fade";
        heroModeStart = now;
      } else if (heroMode === "fade" && elapsed >= HERO_FADE) {
        heroIndex = (heroIndex + 1) % heroList.length;
        heroMode = "hold";
        heroModeStart = now;
      }
      paintHero(now);
    }

    function showHeroStatic() {
      stopHero();
      heroReady = false;
      heroIndex = 0;
      heroMode = "hold";
      heroPausedAt = 0;
      armHeroLayers(false);
      for (var i = 0; i < heroList.length; i += 1) {
        paintHeroSlide(heroList[i], i === 0 ? 1 : 0, 1, i === 0 ? 1 : 0);
      }
      paintHeroFg(1, 1);
    }

    /* Vite rewrites frame-01 src for GitHub Pages base, but leaves data-src alone.
       Prefer img.src/currentSrc — they are always absolute; getAttribute is not. */
    function resolveHeroSrc(src) {
      if (!src) return "";
      var frame1 = heroList[0] && heroList[0].querySelector(".hero__bg");
      var baseSrc = frame1 && (frame1.currentSrc || frame1.src || "");
      var file = String(src).replace(/^.*\//, "");
      if (baseSrc) {
        try {
          return new URL(file, baseSrc.replace(/[^/]+$/, "")).href;
        } catch (err) {
          /* fall through */
        }
      }
      try {
        return new URL(file, window.location.href.replace(/[^/]+$/, "") + "images/").href;
      } catch (err2) {
        return src;
      }
    }

    function loadHeroImage(img) {
      var raw = img.getAttribute("data-src");
      if (!raw) return Promise.resolve(!!(img.complete && img.naturalWidth));
      var src = resolveHeroSrc(raw);
      return new Promise(function (resolve) {
        var settled = false;
        var timer = window.setTimeout(function () {
          finish(!!(img.complete && img.naturalWidth));
        }, HERO_LOAD_MS);

        function finish(ok) {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve(ok);
        }

        /* Skip img.decode() — it can hang on iPhone Chrome/Safari. */
        function ready() {
          finish(true);
        }

        img.onload = ready;
        img.onerror = function () {
          finish(false);
        };
        img.src = src;
        if (img.complete && img.naturalWidth) ready();
      });
    }

    function beginHero() {
      if (heroMotion.matches || heroList.length < 2) {
        showHeroStatic();
        return;
      }
      var restart = !heroReady;
      heroReady = true;
      armHeroLayers(true);
      if (restart) {
        heroIndex = 0;
        heroMode = "hold";
        heroModeStart = performance.now();
        heroPausedAt = 0;
      }
      paintHero(performance.now());
      syncHero();
    }

    function onHeroVisibility() {
      heroHolds.hidden = document.visibilityState !== "visible";
      if (!heroHolds.hidden && heroReady) {
        paintHero(performance.now());
      }
      syncHero();
    }

    document.addEventListener("visibilitychange", onHeroVisibility);
    window.addEventListener("pageshow", function () {
      heroHolds.hidden = document.visibilityState !== "visible";
      if (heroLoaded) beginHero();
      else prepareHero();
    });
    window.addEventListener("orientationchange", function () {
      if (!heroReady) return;
      window.setTimeout(function () {
        paintHero(performance.now());
        syncHero();
      }, 120);
    });

    if (typeof IntersectionObserver !== "undefined") {
      var heroWatch = new IntersectionObserver(
        function (entries) {
          /* threshold 0 — iPhone URL-bar resize was falsely pausing at 0.15 */
          heroHolds.offscreen = !entries[0] || !entries[0].isIntersecting;
          syncHero();
        },
        { threshold: 0, rootMargin: "80px 0px" }
      );
      var heroPanel = heroRoot.closest(".hero");
      heroWatch.observe(heroPanel || heroRoot);
    }

    var heroLoading = false;
    var heroLoaded = false;

    function prepareHero() {
      if (heroMotion.matches) {
        showHeroStatic();
        return;
      }
      if (heroLoaded) {
        beginHero();
        return;
      }
      if (heroLoading) return;
      heroLoading = true;
      var pending = [];
      for (var p = 1; p < heroList.length; p += 1) pending.push(heroList[p]);

      if (!pending.length) {
        heroLoaded = true;
        heroLoading = false;
        beginHero();
        return;
      }

      Promise.all(
        pending.map(function (slide) {
          var img = slide.querySelector(".hero__bg");
          return loadHeroImage(img).then(function (ok) {
            return ok ? slide : null;
          });
        })
      ).then(function (loaded) {
        var kept = [heroList[0]];
        for (var n = 0; n < loaded.length; n += 1) {
          if (loaded[n]) kept.push(loaded[n]);
          else if (pending[n].parentNode) pending[n].parentNode.removeChild(pending[n]);
        }
        heroList = kept;
        heroLoaded = true;
        heroLoading = false;
        if (heroMotion.matches) showHeroStatic();
        else beginHero();
      });
    }

    function onHeroMotionChange() {
      prepareHero();
    }

    if (heroMotion.addEventListener) heroMotion.addEventListener("change", onHeroMotionChange);
    else if (heroMotion.addListener) heroMotion.addListener(onHeroMotionChange);

    armHeroLayers(false);
    paintHeroSlide(heroList[0], 1, 1, 1);
    paintHeroFg(1, 1);
    prepareHero();
  }
})();
