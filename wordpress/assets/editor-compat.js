/* Recover an uninitialized editor frame in embedded browsers that cannot open blob URLs.
 * Use WordPress's own document, only for an empty same-origin editor frame. */
(function () {
  let attempts = 0;
  const poll = window.setInterval(function () {
    const frame = document.querySelector('iframe[name="editor-canvas"]');
    if (++attempts > 20) window.clearInterval(poll);
    if (!frame) return;
    window.clearInterval(poll);
    window.setTimeout(async function () {
      const source = frame.getAttribute("src") || "";
      const empty = () =>
        frame.isConnected &&
        frame.getAttribute("src") === source &&
        !frame.hasAttribute("srcdoc") &&
        frame.contentDocument?.head?.childNodes.length === 0 &&
        frame.contentDocument?.body?.childNodes.length === 0 &&
        !frame.contentDocument?.documentElement.classList.contains(
          "block-editor-iframe__html",
        );
      if (
        !source.startsWith("blob:" + window.location.origin + "/") ||
        !empty()
      )
        return;
      try {
        const response = await fetch(source);
        if (!response.ok) return;
        const documentHTML = await response.text();
        if (empty()) {
          frame.srcdoc = documentHTML;
          const observer = new MutationObserver(function () {
            if (frame.getAttribute("src") !== source) {
              frame.removeAttribute("srcdoc");
              observer.disconnect();
            }
          });
          observer.observe(frame, {
            attributes: true,
            attributeFilter: ["src"],
          });
        }
      } catch {
        console.warn(
          "Portfolio editor: unable to initialize the embedded browser canvas.",
        );
      }
    }, 2500);
  }, 500);
})();
