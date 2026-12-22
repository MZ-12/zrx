(() => {
  "use strict";

  const site = document.getElementById("site");
  if (!site) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ------------------------------------------------------------------------
     Parallaxe douce + projecteur qui suit le pointeur
     ------------------------------------------------------------------------ */

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let targetMx = 0;
  let targetMy = 0;
  let currentMx = 0;
  let currentMy = 0;
  let pointerActive = false;
  let rafId = 0;
  let lastTime = 0;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  function render(now) {
    rafId = 0;

    // Lissage exponentiel basé sur le temps : même rendu à 60, 120 ou 30 Hz.
    if (!lastTime) lastTime = now;
    const dt = clamp((now - lastTime) / 1000, 0.001, 0.1);
    lastTime = now;

    const ease = 1 - Math.exp(-dt * 8);
    const easeSpot = 1 - Math.exp(-dt * 14);

    currentX += (targetX - currentX) * ease;
    currentY += (targetY - currentY) * ease;
    currentMx += (targetMx - currentMx) * easeSpot;
    currentMy += (targetMy - currentMy) * easeSpot;

    site.style.setProperty("--px", currentX.toFixed(3));
    site.style.setProperty("--py", currentY.toFixed(3));
    site.style.setProperty("--mx", `${currentMx.toFixed(1)}px`);
    site.style.setProperty("--my", `${currentMy.toFixed(1)}px`);

    const stillMoving =
      Math.abs(targetX - currentX) > 0.002 ||
      Math.abs(targetY - currentY) > 0.002 ||
      Math.abs(targetMx - currentMx) > 0.4 ||
      Math.abs(targetMy - currentMy) > 0.4;

    if (pointerActive || stillMoving) {
      rafId = window.requestAnimationFrame(render);
    } else {
      lastTime = 0;
    }
  }

  function wake() {
    if (!rafId) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(render);
    }
  }

  function resetPointer() {
    pointerActive = false;
    targetX = 0;
    targetY = 0;
    targetMx = window.innerWidth / 2;
    targetMy = window.innerHeight * 0.42;
    site.classList.remove("has-pointer");
    wake();
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || reduceMotion.matches || !finePointer.matches) return;

      const rect = site.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      targetMx = clamp(x, 0, rect.width);
      targetMy = clamp(y, 0, rect.height);
      targetX = (targetMx / rect.width - 0.5) * 2;
      targetY = (targetMy / rect.height - 0.5) * 2;
      pointerActive = true;
      site.classList.add("has-pointer");
      wake();
    },
    { passive: true }
  );

  document.addEventListener("mouseleave", resetPointer);
  document.documentElement.addEventListener("mouseleave", resetPointer);
  window.addEventListener("blur", resetPointer);

  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) resetPointer();
  });

  /* ------------------------------------------------------------------------
     Impulsion au clic / toucher sur les noms
     ------------------------------------------------------------------------ */

  const timers = new WeakMap();

  document.querySelectorAll(".name").forEach((name) => {
    name.addEventListener("pointerdown", () => {
      if (reduceMotion.matches) return;

      window.clearTimeout(timers.get(name));
      name.classList.remove("is-kick");
      // Force le navigateur à redémarrer l'animation si elle est déjà en cours.
      void name.offsetWidth;
      name.classList.add("is-kick");

      timers.set(
        name,
        window.setTimeout(() => {
          name.classList.remove("is-kick");
        }, 760)
      );
    });
  });
})();
