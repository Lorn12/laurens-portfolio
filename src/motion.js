/**
 * iPhone Chrome/Safari motion.
 * Uses setInterval as the primary driver because iOS Low Power Mode
 * throttles requestAnimationFrame hard. Same approach as ABPD/DCP.
 * Imported from main.js so the file is content-hashed (no stale /motion.js).
 */
(function () {
  "use strict";

  /* —— Button pulse rings ——
     The ring stays inside the button's existing gap so it does not cross
     the label. Every button keeps the same gap and padding. */
  var PULSE_MS = 1600;
  var PULSE_GROW = 1.75;
  var PULSE_AIR = 3;
  var pulseDots = document.querySelectorAll(".dot--pulse");
  var pulseRings = [];
  var pulseOrigin = performance.now();
  var pulseGrow = PULSE_GROW;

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

  function measurePulseGrow() {
    var limit = PULSE_GROW;
    var fullScale = 1 + PULSE_GROW;
    var i;
    for (i = 0; i < pulseRings.length; i += 1) {
      var dot = pulseRings[i].parentElement;
      var btn = dot && dot.parentElement;
      if (!dot || !btn || !dot.offsetWidth) continue;
      var gap = parseFloat(window.getComputedStyle(btn).columnGap);
      if (!isFinite(gap)) gap = 12;
      var ringHalf = (pulseRings[i].offsetWidth || 10) / 2;
      var room = dot.offsetWidth / 2 + gap;
      if (room - ringHalf * fullScale >= PULSE_AIR) continue;
      var grow = (room - PULSE_AIR) / ringHalf - 1;
      if (grow < limit) limit = grow;
    }
    pulseGrow = Math.max(0.4, Math.min(PULSE_GROW, limit));
  }

  function paintPulse(now) {
    if (!pulseRings.length) return;
    var cycle = ((now - pulseOrigin) % PULSE_MS) / PULSE_MS;
    var eased = easeOutCubic(cycle);
    var scale = 1 + eased * pulseGrow;
    var opacity = String(0.9 * (1 - eased));
    var transform = "translate3d(0,0,0) scale(" + scale + ")";
    for (var r = 0; r < pulseRings.length; r += 1) {
      pulseRings[r].style.webkitTransform = transform;
      pulseRings[r].style.transform = transform;
      pulseRings[r].style.opacity = opacity;
    }
  }

  if (pulseRings.length) {
    measurePulseGrow();
    paintPulse(performance.now());
    window.setInterval(function () {
      paintPulse(performance.now());
    }, 32);
    window.addEventListener("resize", measurePulseGrow);
    window.addEventListener("orientationchange", measurePulseGrow);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        pulseOrigin = performance.now();
        measurePulseGrow();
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
     Desktop (fine pointer): 8s hold + 1500ms opacity crossfade + slight zoom.
     iPhone/touch: hard cut only — opacity fades on full-bleed photos often
     never paint in Chrome iOS even when setInterval is healthy (pulse works).
     prefers-reduced-motion does not freeze this slideshow. It is a slow
     background change, and iOS Reduce Motion is aimed at system motion
     (app switches, icon effects). The Selected Work carousel still pauses. */
  var heroRoot = document.querySelector("[data-hero-rotation]");
  var heroFg = document.querySelector("[data-hero-fg]");
  var heroSlideNodes = heroRoot ? heroRoot.querySelectorAll("[data-hero-slide]") : [];
  var heroMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var heroFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var HERO_HOLD = 8000;
  var HERO_FADE = 1500;
  var HERO_SCALE = heroFinePointer ? 0.04 : 0;

  if (heroRoot && heroSlideNodes.length) {
    var heroList = [];
    var heroIndex = 0;
    var heroMode = "hold";
    var heroModeStart = performance.now();
    var heroTimer = 0;
    var heroPausedAt = 0;
    var heroHidden = document.visibilityState !== "visible";

    for (var h = 0; h < heroSlideNodes.length; h += 1) {
      var slide = heroSlideNodes[h];
      var bg = slide.querySelector(".hero__bg");
      if (!bg) continue;
      slide.style.webkitTransform = "translate3d(0,0,0)";
      slide.style.transform = "translate3d(0,0,0)";
      bg.style.webkitTransform = "translate3d(0,0,0)";
      bg.style.transform = "translate3d(0,0,0)";
      heroList.push({ slide: slide, bg: bg });
    }

    if (heroFg) {
      heroFg.style.webkitTransform = "translate3d(0,0,0)";
      heroFg.style.transform = "translate3d(0,0,0)";
    }

    function heroEase(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function paintHeroLayer(img, opacity, scale) {
      if (!img) return;
      var transform = "translate3d(0,0,0) scale(" + scale + ")";
      img.style.opacity = String(opacity);
      img.style.visibility = opacity > 0.001 ? "visible" : "hidden";
      img.style.webkitTransform = transform;
      img.style.transform = transform;
    }

    /* iPhone path: class + visibility/z-index only (no opacity tween). */
    function paintHeroCut() {
      var count = heroList.length;
      var i;
      for (i = 0; i < count; i += 1) {
        var on = i === heroIndex;
        var entry = heroList[i];
        if (on) entry.slide.classList.add("is-active");
        else entry.slide.classList.remove("is-active");
        entry.slide.style.visibility = on ? "visible" : "hidden";
        entry.slide.style.zIndex = on ? "2" : "0";
        entry.slide.style.opacity = on ? "1" : "0";
        entry.bg.style.opacity = "1";
        entry.bg.style.visibility = "visible";
        entry.bg.style.webkitTransform = "translate3d(0,0,0)";
        entry.bg.style.transform = "translate3d(0,0,0)";
      }
      if (heroFg) {
        var showFg = heroIndex === 0;
        heroFg.style.visibility = showFg ? "visible" : "hidden";
        heroFg.style.opacity = showFg ? "1" : "0";
        heroFg.style.webkitTransform = "translate3d(0,0,0)";
        heroFg.style.transform = "translate3d(0,0,0)";
      }
    }

    function paintHeroSlide(entry, opacity, scale, zIndex) {
      var show = opacity > 0.001;
      entry.slide.style.opacity = String(opacity);
      entry.slide.style.zIndex = String(zIndex);
      entry.slide.style.visibility = show ? "visible" : "hidden";
      if (show) entry.slide.classList.add("is-active");
      else entry.slide.classList.remove("is-active");
      paintHeroLayer(entry.bg, show ? 1 : 0, scale);
    }

    function paintHeroFg(opacity, scale) {
      paintHeroLayer(heroFg, opacity, scale);
    }

    function paintHero(now) {
      var count = heroList.length;
      if (!count) return;

      if (!heroFinePointer) {
        paintHeroCut();
        return;
      }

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

    function showHeroStatic() {
      if (heroTimer) {
        window.clearInterval(heroTimer);
        heroTimer = 0;
      }
      heroIndex = 0;
      heroMode = "hold";
      heroPausedAt = 0;
      paintHero(performance.now());
    }

    function tickHero(now) {
      if (heroHidden || heroList.length < 2) return;
      var elapsed = now - heroModeStart;

      if (!heroFinePointer) {
        if (elapsed >= HERO_HOLD) {
          heroIndex = (heroIndex + 1) % heroList.length;
          heroModeStart = now;
          paintHeroCut();
        }
        return;
      }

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

    function startHero() {
      if (heroList.length < 2) {
        showHeroStatic();
        return;
      }
      if (!heroTimer) {
        heroTimer = window.setInterval(function () {
          tickHero(performance.now());
        }, 32);
      }
      paintHero(performance.now());
    }

    function resumeHeroClock() {
      var now = performance.now();
      if (heroPausedAt) {
        heroModeStart += now - heroPausedAt;
        heroPausedAt = 0;
      }
      startHero();
    }

    function onHeroVisibility() {
      heroHidden = document.visibilityState !== "visible";
      if (heroHidden) {
        if (!heroPausedAt) heroPausedAt = performance.now();
        if (heroTimer) {
          window.clearInterval(heroTimer);
          heroTimer = 0;
        }
        return;
      }
      resumeHeroClock();
    }

    function onHeroMotionChange() {
      if (!heroTimer && !heroHidden) startHero();
      paintHero(performance.now());
    }

    document.addEventListener("visibilitychange", onHeroVisibility);
    window.addEventListener("pageshow", function () {
      heroHidden = document.visibilityState !== "visible";
      heroIndex = 0;
      heroMode = "hold";
      heroModeStart = performance.now();
      heroPausedAt = 0;
      if (heroHidden) showHeroStatic();
      else startHero();
    });

    if (heroMotion.addEventListener) heroMotion.addEventListener("change", onHeroMotionChange);
    else if (heroMotion.addListener) heroMotion.addListener(onHeroMotionChange);

    paintHero(performance.now());
    startHero();
  }
})();
