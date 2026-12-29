const getArticlePreview = (list) => {
  const items = [...list.children];

  if (items.length === 0) {
    return { height: 0, fade: 0 };
  }

  if (items.length <= 4) {
    const listRect = list.getBoundingClientRect();

    return {
      height:
        Math.max(...items.map((item) => item.getBoundingClientRect().bottom)) -
        listRect.top,
      fade: 0,
    };
  }

  const listRect = list.getBoundingClientRect();
  const fifthRect = items[4].getBoundingClientRect();
  const rowItems = items.filter(
    (item) => Math.abs(item.getBoundingClientRect().top - fifthRect.top) < 1,
  );
  const rowHeight = Math.max(
    ...rowItems.map((item) => item.getBoundingClientRect().height),
  );
  const fade = rowHeight / 5;

  return { height: fifthRect.top - listRect.top + fade, fade };
};

const getFeedFade = (list, previewHeight) => {
  const listTop = list.getBoundingClientRect().top;

  for (const item of list.children) {
    const rect = item.getBoundingClientRect();
    const top = rect.top - listTop;

    if (top < previewHeight && rect.bottom - listTop > previewHeight) {
      return previewHeight - top;
    }
  }

  return 0;
};

customElements.define(
  "sidebar-preview",
  class extends HTMLElement {
    connectedCallback() {
      const articleList = this.querySelector(".pf-v6-x-c-recent-articles");
      const feedList = this.querySelector(".twitterfeed__tweets");
      const articleFooter = this.querySelector(".pf-v6-x-c-card__footer");
      const feedFooter = this.querySelector(".twitterfeed__footer");

      if (!articleList) {
        return;
      }

      const update = () => {
        const { height, fade } = getArticlePreview(articleList);

        if (!Number.isFinite(height) || height <= 0) {
          return;
        }

        this.style.setProperty(
          "--pf-x-sidebar-preview-height",
          `${Math.round(height)}px`,
        );
        this.style.setProperty(
          "--pf-x-sidebar-preview-fade-height",
          `${Math.round(
            Math.max(fade, articleFooter?.getBoundingClientRect().height ?? 0),
          )}px`,
        );

        if (feedList) {
          this.style.setProperty(
            "--pf-x-sidebar-preview-feed-fade-height",
            `${Math.round(
              Math.max(
                getFeedFade(feedList, height),
                feedFooter?.getBoundingClientRect().height ?? 0,
              ),
            )}px`,
          );
        }
      };

      this.observer = new ResizeObserver(update);
      this.observer.observe(articleList);

      for (const item of articleList.children) {
        this.observer.observe(item);
      }

      if (articleFooter) {
        this.observer.observe(articleFooter);
      }

      if (feedFooter) {
        this.observer.observe(feedFooter);
      }

      const observeFeed = () => {
        if (!feedList) {
          return;
        }

        this.observer.observe(feedList);

        for (const item of feedList.children) {
          this.observer.observe(item);
        }
      };

      observeFeed();

      if (feedList) {
        this.feedMutations = new MutationObserver(() => {
          observeFeed();
          update();
        });
        this.feedMutations.observe(feedList, { childList: true });
      }

      document.fonts?.ready.then(update);
      update();
    }

    disconnectedCallback() {
      this.observer?.disconnect();
      this.feedMutations?.disconnect();
    }
  },
);
