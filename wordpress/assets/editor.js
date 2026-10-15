(function (wp) {
  const h = wp.element.createElement,
    { useState, useEffect, useRef } = wp.element;
  const { Button, Modal, Notice } = wp.components;
  const { MediaUpload, MediaUploadCheck, useBlockProps } = wp.blockEditor;
  const scenes = {
    mint: ["Banking", "Phone & payment card"],
    peach: ["Creative studio", "Desktop & mobile"],
    lavender: ["Content systems", "CMS & connected layers"],
    blue: ["Technology", "Processor & board"],
  };
  const split = (value) =>
    String(value || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  function Edit() {
    const data = wp.data.useSelect((select) => {
      const e = select("core/editor");
      return {
        meta: e.getEditedPostAttribute("meta") || {},
        title: e.getEditedPostAttribute("title") || "",
        slug: e.getEditedPostAttribute("slug") || "",
        status: e.getEditedPostAttribute("status"),
        id: e.getCurrentPostId(),
        saving: e.isSavingPost(),
        autosaving: e.isAutosavingPost(),
        dirty: e.isEditedPostDirty(),
      };
    }, []);
    const { meta } = data;
    const get = (key) => meta["_sviat_" + key] ?? "";
    const set = (key, value) =>
      wp.data
        .dispatch("core/editor")
        .editPost({ meta: { ...meta, ["_sviat_" + key]: value } });
    const image = wp.data.useSelect(
      (select) =>
        get("social_image")
          ? select("core").getMedia(get("social_image"))
          : null,
      [get("social_image")],
    );
    const [preview, setPreview] = useState(false),
      [viewport, setViewport] = useState("desktop"),
      [announce, setAnnounce] = useState("");
    const frame = useRef(null),
      snapshot = useRef(null);
    const frontend = window.sviatEditor.frontend;
    const project = {
      name: data.title,
      slug: data.slug || "draft",
      category: get("category"),
      year: get("year"),
      role: get("role"),
      intro: get("intro"),
      tags: split(get("tags")),
      color: get("color") || "mint",
      url: get("url"),
      challenge: get("challenge"),
      approach: split(get("approach")),
      outcome: get("outcome"),
      seoTitle: get("seo_title"),
      seoDescription: get("seo_description"),
      socialImage: image?.source_url || "",
      order: Number(get("order")) || 0,
    };
    snapshot.current = project;
    const origin = frontend ? new URL(frontend).origin : "";
    function sendPreview() {
      if (frame.current && origin)
        frame.current.contentWindow.postMessage(
          { type: "sviat-preview-data", project: snapshot.current },
          origin,
        );
    }
    useEffect(() => {
      if (!preview) return;
      const listener = (e) => {
        if (
          e.origin === origin &&
          e.source === frame.current?.contentWindow &&
          e.data?.type === "sviat-preview-ready"
        )
          sendPreview();
      };
      window.addEventListener("message", listener);
      return () => window.removeEventListener("message", listener);
    }, [preview, origin]);
    const errors = [];
    if (!data.title.trim()) errors.push(["title", "Project name"]);
    if (data.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug))
      errors.push([
        "slug",
        "Use lowercase letters, numbers and hyphens in the URL slug",
      ]);
    for (const [key, label] of [
      ["category", "Category"],
      ["year", "Period"],
      ["role", "Your role"],
      ["intro", "Introduction"],
      ["challenge", "Challenge"],
      ["outcome", "Outcome"],
    ])
      if (!String(get(key)).trim()) errors.push([key, label]);
    if (!split(get("tags")).length)
      errors.push(["tags", "At least one technology"]);
    if (!split(get("approach")).length)
      errors.push(["approach", "At least one contribution"]);
    if (!scenes[get("color")]) errors.push(["color", "Choose a 3D scene"]);
    try {
      if (get("url")) {
        const u = new URL(get("url"));
        if (u.protocol !== "https:" || u.username || u.password)
          errors.push(["url", "Use a valid HTTPS website URL"]);
      }
    } catch {
      errors.push(["url", "Use a valid HTTPS website URL"]);
    }
    const field = (key, label, help, options = {}) =>
      h(
        "div",
        { className: "sv-field " + (options.wide ? "sv-wide" : ""), key },
        h(
          "label",
          { htmlFor: "sv-" + key },
          label,
          options.optional ? h("small", null, " Optional") : null,
        ),
        h(options.rows ? "textarea" : "input", {
          id: "sv-" + key,
          value: get(key),
          type: options.type || "text",
          rows: options.rows,
          placeholder: options.placeholder,
          "aria-describedby": "sv-help-" + key,
          onChange: (e) =>
            set(
              key,
              options.type === "number"
                ? Math.max(0, parseInt(e.target.value) || 0)
                : e.target.value,
            ),
        }),
        h("p", { id: "sv-help-" + key, className: "sv-help" }, help),
      );
    const repeat = (key, label, help) => {
      const values = String(get(key) || "").split("\n");
      const update = (i, value) => {
        const copy = [...values];
        copy[i] = value;
        set(key, copy.join("\n"));
      };
      const move = (i, dir) => {
        const copy = [...values];
        [copy[i], copy[i + dir]] = [copy[i + dir], copy[i]];
        set(key, copy.join("\n"));
        setAnnounce(label + " moved to position " + (i + dir + 1));
      };
      return h(
        "fieldset",
        { className: "sv-field sv-repeat", id: "sv-" + key },
        h("legend", null, label),
        h("p", { className: "sv-help" }, help),
        ...values.map((value, i) =>
          h(
            "div",
            { className: "sv-repeat-row", key: i },
            h(
              "span",
              { className: "sv-row-number", "aria-hidden": true },
              String(i + 1).padStart(2, "0"),
            ),
            h(key === "approach" ? "textarea" : "input", {
              value,
              rows: key === "approach" ? 3 : undefined,
              "aria-label": label + " " + (i + 1),
              onChange: (e) => update(i, e.target.value),
            }),
            h(
              "div",
              { className: "sv-row-actions" },
              h(
                Button,
                {
                  variant: "tertiary",
                  disabled: i === 0,
                  onClick: () => move(i, -1),
                  "aria-label": "Move " + label + " " + (i + 1) + " up",
                },
                "↑",
              ),
              h(
                Button,
                {
                  variant: "tertiary",
                  disabled: i === values.length - 1,
                  onClick: () => move(i, 1),
                  "aria-label": "Move " + label + " " + (i + 1) + " down",
                },
                "↓",
              ),
              h(
                Button,
                {
                  variant: "tertiary",
                  isDestructive: true,
                  onClick: () => {
                    const copy = values.filter((_, j) => j !== i);
                    set(key, copy.join("\n"));
                    setAnnounce(label + " removed.");
                  },
                  "aria-label": "Remove " + label + " " + (i + 1),
                },
                "Remove",
              ),
            ),
          ),
        ),
        h(
          Button,
          {
            variant: "secondary",
            onClick: () => {
              set(key, values.concat("").join("\n"));
              setAnnounce("New " + label.toLowerCase() + " row added.");
            },
          },
          key === "tags" ? "+ Add technology" : "+ Add contribution",
        ),
      );
    };
    const section = (id, n, title, description, children) =>
      h(
        "section",
        { className: "sv-section", id: "sv-section-" + id },
        h(
          "div",
          { className: "sv-section-heading" },
          h("span", { className: "sv-section-index" }, n),
          h("div", null, h("h2", null, title), h("p", null, description)),
        ),
        children,
      );
    return h(
      "div",
      useBlockProps({ className: "sv-editor" }),
      h(
        "div",
        { className: "sv-editor-top" },
        h(
          "div",
          null,
          h("span", { className: "sv-eyebrow" }, "PORTFOLIO / CASE STUDY"),
          h("p", null, "A focused space to tell the story behind your work."),
        ),
        h(
          Button,
          {
            variant: "primary",
            disabled: !frontend,
            onClick: () => setPreview(true),
          },
          "Preview current edits ↗",
        ),
      ),
      !frontend
        ? h(
            Notice,
            { status: "info", isDismissible: false },
            "An administrator can enable previews in Portfolio → Website connection.",
          )
        : null,
      h(
        "div",
        { className: "sv-status" },
        h("span", { className: "sv-status-dot" }),
        h(
          "strong",
          null,
          data.autosaving
            ? "Saving recovery copy…"
            : data.saving
              ? "Saving in WordPress…"
              : data.status === "auto-draft"
                ? "New draft"
                : data.dirty
                  ? "Unsaved changes"
                  : "Saved in WordPress",
        ),
        h(
          "span",
          null,
          "Publishing here prepares content for the next website build.",
        ),
      ),
      h(
        "nav",
        { className: "sv-jump", "aria-label": "Case study sections" },
        ...["Overview", "Story", "Presentation", "Search & sharing"].map(
          (t, i) =>
            h(
              "a",
              {
                href:
                  "#sv-section-" +
                  ["overview", "story", "presentation", "seo"][i],
                key: t,
              },
              t,
            ),
        ),
      ),
      section(
        "overview",
        "01",
        "The essentials",
        "These details appear on your project card and at the top of the case study.",
        h(
          "div",
          { className: "sv-fields" },
          h(
            "div",
            { className: "sv-field sv-wide" },
            h("label", { htmlFor: "sv-slug" }, "URL slug"),
            h("input", {
              id: "sv-slug",
              value: data.slug,
              disabled: ["publish", "future"].includes(data.status),
              placeholder: "Generated from the project name",
              "aria-describedby": "sv-help-slug",
              onChange: (e) =>
                wp.data
                  .dispatch("core/editor")
                  .editPost({ slug: e.target.value }),
            }),
            h(
              "p",
              { id: "sv-help-slug", className: "sv-help" },
              ["publish", "future"].includes(data.status)
                ? "This published address is protected. A URL change needs a redirect."
                : "Use lowercase letters, numbers and hyphens. Leave blank to generate from the project name.",
            ),
          ),
          field(
            "intro",
            "Introduction",
            "A clear, short summary. Aim for one or two sentences.",
            { rows: 3, wide: true },
          ),
          field(
            "category",
            "Category",
            "For example: WORDPRESS · MULTILINGUAL",
          ),
          field(
            "year",
            "Period",
            "A year or a range, such as 2024 or 2025–now.",
          ),
          field(
            "role",
            "Your role",
            "Describe your contribution and the team you worked with.",
          ),
          field(
            "url",
            "Project website",
            "Optional external link. Use the full HTTPS address.",
            { type: "url", optional: true, placeholder: "https://example.com" },
          ),
          repeat(
            "tags",
            "Technologies",
            "One technology per row. Use the arrows to change their order.",
          ),
        ),
      ),
      section(
        "story",
        "02",
        "Tell the story",
        "Explain the problem, your contribution and the outcome. Keep claims specific and factual.",
        h(
          "div",
          { className: "sv-fields" },
          field(
            "challenge",
            "Challenge",
            "What needed to happen? Give the reader the project context.",
            { rows: 4, wide: true },
          ),
          repeat(
            "approach",
            "Contributions",
            "Describe what you personally built or improved. One point per row.",
          ),
          field(
            "outcome",
            "Outcome",
            "What came together? Use verified results; metrics are optional.",
            { rows: 4, wide: true },
          ),
        ),
      ),
      section(
        "presentation",
        "03",
        "Shape the presentation",
        "Choose a designed 3D study and where this case appears in the portfolio.",
        h(
          "div",
          null,
          h(
            "fieldset",
            { className: "sv-scene-picker", id: "sv-color" },
            h("legend", null, "3D scene preset"),
            ...Object.entries(scenes).map(([value, [title, description]]) =>
              h(
                "label",
                { className: "sv-scene-choice sv-scene-" + value, key: value },
                h("input", {
                  type: "radio",
                  name: "sviat-scene",
                  value,
                  checked: get("color") === value,
                  onChange: () => set("color", value),
                }),
                h(
                  "span",
                  { className: "sv-scene-icon", "aria-hidden": true },
                  value === "mint"
                    ? "▣"
                    : value === "peach"
                      ? "◒"
                      : value === "lavender"
                        ? "▥"
                        : "▦",
                ),
                h("strong", null, title),
                h("small", null, description),
              ),
            ),
          ),
          h(
            "p",
            { className: "sv-help" },
            "This selects the complete 3D composition and its palette, not just a background color. It is a project study, not a product screenshot.",
          ),
          field(
            "order",
            "Display order",
            "Lower numbers appear first on the homepage and in “Up next”.",
            { type: "number" },
          ),
          h(
            "div",
            {
              className: "sv-card-preview sv-scene-" + (get("color") || "mint"),
            },
            h("small", null, "PROJECT CARD · TEXT PREVIEW"),
            h("h3", null, data.title || "Your project name"),
            h("p", null, get("intro") || "Your introduction will appear here."),
            h(
              "div",
              { className: "sv-tags" },
              ...split(get("tags")).map((t, i) => h("span", { key: i }, t)),
            ),
          ),
        ),
      ),
      section(
        "seo",
        "04",
        "Search & sharing",
        "Optional overrides. Empty fields use the case name and introduction.",
        h(
          "div",
          { className: "sv-fields" },
          field(
            "seo_title",
            "SEO title",
            "Shown in the browser tab and search result title. Use a descriptive title, not a keyword list.",
            { optional: true, wide: true },
          ),
          field(
            "seo_description",
            "SEO description",
            "A useful summary for search and sharing. Search engines may choose their own snippet.",
            { optional: true, rows: 3, wide: true },
          ),
          h(
            "div",
            { className: "sv-field sv-wide" },
            h("label", null, "Social image ", h("small", null, "Optional")),
            h(
              "p",
              { className: "sv-help" },
              "Choose a landscape image. This changes the sharing preview, not the 3D scene.",
            ),
            image?.source_url
              ? h("img", {
                  className: "sv-social-preview",
                  src: image.source_url,
                  alt: "",
                })
              : null,
            h(
              MediaUploadCheck,
              null,
              h(MediaUpload, {
                onSelect: (media) => set("social_image", media.id),
                allowedTypes: ["image"],
                value: get("social_image") || 0,
                render: ({ open }) =>
                  h(
                    Button,
                    { variant: "secondary", onClick: open },
                    get("social_image") ? "Replace image" : "Choose image",
                  ),
              }),
            ),
            get("social_image")
              ? h(
                  Button,
                  {
                    variant: "tertiary",
                    isDestructive: true,
                    onClick: () => set("social_image", 0),
                  },
                  "Remove image",
                )
              : null,
          ),
          h(
            "div",
            { className: "sv-search-preview" },
            h("small", null, "SEARCH PREVIEW · APPROXIMATE"),
            h(
              "p",
              null,
              (frontend || "Your website") +
                "/work/" +
                (data.slug || "project-slug") +
                "/",
            ),
            h("h3", null, get("seo_title") || data.title || "Project title"),
            h(
              "p",
              null,
              get("seo_description") ||
                get("intro") ||
                "A short description of the project.",
            ),
          ),
        ),
      ),
      h(
        "section",
        { className: "sv-readiness" },
        h(
          "h2",
          null,
          errors.length
            ? "Before you publish"
            : "Ready for the next website build",
        ),
        errors.length
          ? h(
              "ul",
              null,
              ...errors.map(([key, label]) => h("li", { key }, label)),
            )
          : h(
              "p",
              null,
              "All required content is present. You can still preview and refine it.",
            ),
        h(
          "p",
          null,
          "Incomplete drafts can be saved. Publishing requires the checks above. WordPress revisions keep saved versions of your case fields.",
        ),
        h(
          "p",
          null,
          "Track website builds and retry failed publications in Settings → Website publication. A WordPress save is not yet a live deployment.",
        ),
        h(
          "p",
          { className: "sv-help" },
          "Published URLs are protected. Ask a developer to arrange a redirect before renaming a published slug.",
        ),
      ),
      h(
        "span",
        {
          className: "screen-reader-text",
          role: "status",
          "aria-live": "polite",
        },
        announce,
      ),
      preview
        ? h(
            Modal,
            {
              title: "Preview current edits",
              className: "sv-preview-modal",
              onRequestClose: () => setPreview(false),
            },
            h(
              "div",
              { className: "sv-preview-toolbar" },
              h("p", null, "Unsaved preview · Nothing is published"),
              ...["desktop", "tablet", "mobile"].map((v) =>
                h(
                  Button,
                  {
                    key: v,
                    variant: viewport === v ? "primary" : "secondary",
                    "aria-pressed": viewport === v,
                    onClick: () => setViewport(v),
                  },
                  v[0].toUpperCase() + v.slice(1),
                ),
              ),
              h(
                Button,
                { variant: "secondary", onClick: sendPreview },
                "Refresh preview",
              ),
            ),
            h(
              "div",
              { className: "sv-preview-stage" },
              h("iframe", {
                ref: frame,
                title: "Case study website preview",
                src: frontend + "/preview/",
                style: {
                  width:
                    viewport === "mobile"
                      ? "390px"
                      : viewport === "tablet"
                        ? "768px"
                        : "100%",
                  maxWidth: "100%",
                  height: "65vh",
                  border: 0,
                },
                referrerPolicy: "strict-origin",
              }),
            ),
          )
        : null,
    );
  }
  wp.blocks.registerBlockType("sviat/case-editor", {
    apiVersion: 3,
    title: "Case study editor",
    icon: "portfolio",
    category: "text",
    supports: { html: false, multiple: false, reusable: false },
    edit: Edit,
    save: () => null,
  });
})(window.wp);
