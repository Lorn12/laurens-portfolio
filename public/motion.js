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
})();
