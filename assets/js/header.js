const initHeader = () => {
  const header = document.querySelector("[data-header]");
  const main = document.querySelector("#main");

  if (!header || !main) {
    return;
  }
  const trigger = document.createElement("div");
  trigger.className = "pf-v6-x-header-trigger";
  trigger.setAttribute("aria-hidden", "true");
  main.prepend(trigger);

  const nodeBreakpoint = header.dataset.headerBreakpoint;
  const breakpointName =
    nodeBreakpoint && nodeBreakpoint !== "never" ? nodeBreakpoint : "lg";
  const breakpoint = getComputedStyle(document.documentElement)
    .getPropertyValue(`--pf-t--global--breakpoint--${breakpointName}`)
    .trim();
  const desktop = matchMedia(`(width >= ${breakpoint})`);
  const overscroll = 8;
  let touching = false;
  let covered = false;

  const sync = () => {
    const active = desktop.matches ? touching : covered;
    header.classList.toggle("pf-v6-x-u-blur", active);
    header.classList.toggle("pf-v6-u-box-shadow-sm", active);
  };

  const watch = (onChange, rootMargin) => {
    new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          onChange(!entry.isIntersecting);
        }

        sync();
      },
      {
        rootMargin,
      },
    ).observe(trigger);
  };

  watch(
    (value) => {
      touching = value;
    },
    `-${header.offsetHeight - overscroll}px 0px 0px 0px`,
  );

  watch((value) => {
    covered = value;
  }, `${overscroll}px 0px 0px 0px`);

  desktop.addEventListener("change", sync);
};

initHeader();
