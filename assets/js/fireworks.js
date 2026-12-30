import "@fireworks-js/web";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const syncFireworks = () => {
  document.querySelectorAll(".fireworks").forEach((node) => {
    if (!node.fireworks) {
      return;
    }
    if (reducedMotion.matches) {
      node.fireworks.stop();
    } else {
      node.fireworks.start();
    }
  });
};

syncFireworks();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", syncFireworks, { once: true });
}

reducedMotion.addEventListener("change", syncFireworks);
