(function (wp) {
  const h = wp.element.createElement,
    { useState, useEffect, useRef } = wp.element;
  const { Button, Modal, Notice } = wp.components,
    { useBlockProps, MediaUpload, MediaUploadCheck } = wp.blockEditor;
  const groups = [
    ["hero", "First screen"],
    ["work", "Selected work"],
    ["approach", "Approach"],
    ["about", "About & experience"],
    ["contact", "Contacts"],
    ["nav", "Navigation & footer"],
    ["resume", "Résumé"],
  ];
  const labels = {
    heroEyebrow: "Small heading above the title",
    workEyebrow: "Section label",
    approachEyebrow: "Section label",
    aboutEyebrow: "Section label",
    contactEyebrow: "Section label",
    heroBaseline: "Bottom caption, left",
    heroBaselineRight: "Bottom caption, right",
    heroScroll: "Scroll link label",
    heroHeading: "Main heading",
    heroAccent: "Outline heading",
    heroButton: "Primary button label",
    heroButtonUrl: "Primary button destination",
    navContactUrl: "Contact button destination",
    contactEmail: "Contact email",
    heroResumeLabel: "Hero résumé button",
    aboutResumeLabel: "About résumé button",
    contactResumeLabel: "Contact résumé link",
    heroSceneNote: "Caption beside the 3D scene",
    heroFigure: "Figure caption",
    skipLabel: "Skip navigation label",
  };
  function label(key) {
    return (
      labels[key] ||
      key
        .replace(/^(hero|work|approach|about|contact|nav|footer)/, "")
        .replace(/([A-Z])/g, " $1")
        .trim()
        .replace(/^./, (c) => c.toUpperCase())
    );
  }
  function Edit() {
    const config = window.sviatHome;
    const state = wp.data.useSelect((select) => {
      const e = select("core/editor");
      return {
        meta: e.getEditedPostAttribute("meta") || {},
        dirty: e.isEditedPostDirty(),
        saving: e.isSavingPost(),
        autosaving: e.isAutosavingPost(),
      };
    }, []);
    const data = { ...config.defaults, ...state.meta._sviat_home };
    const set = (key, value) =>
      wp.data.dispatch("core/editor").editPost({
        meta: { ...state.meta, _sviat_home: { ...data, [key]: value } },
      });
    const [active, setActive] = useState("hero"),
      [preview, setPreview] = useState(false),
      [width, setWidth] = useState("desktop"),
      [ready, setReady] = useState(false),
      [notice, setNotice] = useState(""),
      [announcement, setAnnouncement] = useState("");
    const frame = useRef(null),
      snapshot = useRef(data);
    snapshot.current = data;
    const origin = config.frontend ? new URL(config.frontend).origin : "";
    const send = () => {
      if (frame.current && origin)
        frame.current.contentWindow.postMessage(
          {
            type: "sviat-home-preview-data",
            home: snapshot.current,
            projects: config.projects,
          },
          origin,
        );
    };
    useEffect(() => {
      if (!preview) return;
      setReady(false);
      setNotice("Connecting to the website preview…");
      const receive = (e) => {
        if (
          e.origin === origin &&
          e.source === frame.current?.contentWindow &&
          e.data?.type === "sviat-home-preview-ready"
        ) {
          send();
          setReady(true);
          setNotice("Current edits · The public website is unchanged.");
        }
      };
      window.addEventListener("message", receive);
      const timer = setTimeout(
        () =>
          setNotice((current) =>
            current === "Connecting to the website preview…"
              ? "Preview is taking longer than expected. Check that the local website server is running."
              : current,
          ),
        12000,
      );
      return () => {
        window.removeEventListener("message", receive);
        clearTimeout(timer);
      };
    }, [preview, origin]);
    const keys = Object.keys(config.defaults).filter(
      (k) =>
        typeof data[k] === "string" &&
        k !== "resumeUrl" &&
        (active === "nav"
          ? /^(nav|footer|skip)/.test(k)
          : k.startsWith(active)),
    );
    const field = (key) => {
      const multiline =
        config.defaults[key].includes("\n") ||
        config.defaults[key].length > 100;
      return h(
        "div",
        { className: "sv-field " + (multiline ? "sv-wide" : ""), key },
        h("label", { htmlFor: "home-" + key }, label(key)),
        h(multiline ? "textarea" : "input", {
          id: "home-" + key,
          value: data[key],
          type: key.endsWith("Url")
            ? "text"
            : key === "contactEmail"
              ? "email"
              : "text",
          rows: multiline ? 3 : undefined,
          onChange: (e) => set(key, e.target.value),
          "aria-describedby": "help-" + key,
        }),
        h(
          "p",
          { className: "sv-help", id: "help-" + key },
          key.endsWith("Url")
            ? "Use an HTTPS address, a local path (/…) or a section anchor (#work)."
            : multiline
              ? "Line breaks are preserved where the design supports them. Plain text only."
              : "Keep the copy concise to fit the existing design.",
        ),
      );
    };
    const move = (key, index, dir) => {
      const rows = [...data[key]];
      [rows[index], rows[index + dir]] = [rows[index + dir], rows[index]];
      set(key, rows);
      setAnnouncement("Moved to position " + (index + dir + 1));
    };
    const actions = (key, i) =>
      h(
        "div",
        { className: "sv-row-actions" },
        h(
          Button,
          {
            variant: "tertiary",
            disabled: i === 0,
            onClick: () => move(key, i, -1),
            "aria-label": "Move row " + (i + 1) + " up",
          },
          "↑",
        ),
        h(
          Button,
          {
            variant: "tertiary",
            disabled: i === data[key].length - 1,
            onClick: () => move(key, i, 1),
            "aria-label": "Move row " + (i + 1) + " down",
          },
          "↓",
        ),
        h(
          Button,
          {
            variant: "tertiary",
            isDestructive: true,
            onClick: () =>
              set(
                key,
                data[key].filter((_, j) => j !== i),
              ),
          },
          "Remove",
        ),
      );
    const rows = (key) =>
      h(
        "div",
        { className: "sv-home-rows" },
        ...data[key].map((row, i) =>
          h(
            "fieldset",
            { className: "sv-home-row", key: i },
            h("legend", null, "Item " + (i + 1)),
            actions(key, i),
            h(
              "div",
              { className: "sv-fields" },
              ...Object.keys(config.defaults[key][0]).map((k) =>
                h(
                  "div",
                  {
                    className: "sv-field " + (k === "body" ? "sv-wide" : ""),
                    key: k,
                  },
                  h("label", { htmlFor: key + "-" + i + "-" + k }, label(k)),
                  h(k === "body" ? "textarea" : "input", {
                    id: key + "-" + i + "-" + k,
                    value: row[k],
                    rows: k === "body" ? 3 : undefined,
                    onChange: (e) => {
                      const next = data[key].map((r, j) =>
                        j === i ? { ...r, [k]: e.target.value } : r,
                      );
                      set(key, next);
                    },
                  }),
                ),
              ),
            ),
          ),
        ),
        h(
          Button,
          {
            variant: "secondary",
            disabled: data[key].length >= 30,
            onClick: () =>
              set(key, [
                ...data[key],
                Object.fromEntries(
                  Object.keys(config.defaults[key][0]).map((k) => [k, ""]),
                ),
              ]),
          },
          "+ Add item",
        ),
      );
    return h(
      "div",
      useBlockProps({ className: "sv-editor sv-home-editor" }),
      h(
        "div",
        { className: "sv-editor-top" },
        h(
          "div",
          null,
          h("span", { className: "sv-eyebrow" }, "PORTFOLIO / HOMEPAGE"),
          h(
            "p",
            null,
            "Your words. The same design, motion and 3D experience.",
          ),
        ),
        h(
          Button,
          {
            variant: "primary",
            disabled: !origin,
            onClick: () => setPreview(true),
          },
          "Preview current edits ↗",
        ),
      ),
      !origin
        ? h(
            Notice,
            { status: "warning", isDismissible: false },
            "Set the website URL in Portfolio → Website connection to enable preview.",
          )
        : null,
      h(
        "p",
        { className: "sv-status", role: "status" },
        state.autosaving
          ? "Saving recovery copy…"
          : state.saving
            ? "Saving in WordPress…"
            : state.dirty
              ? "Unsaved changes"
              : "Saved in WordPress",
      ),
      h(
        "nav",
        { className: "sv-home-tabs", "aria-label": "Homepage sections" },
        ...groups.map(([id, title]) =>
          h(
            Button,
            {
              key: id,
              variant: active === id ? "primary" : "secondary",
              "aria-pressed": active === id,
              onClick: () => setActive(id),
            },
            title,
          ),
        ),
      ),
      h(
        "section",
        { className: "sv-section" },
        h(
          "div",
          { className: "sv-section-heading" },
          h(
            "div",
            null,
            h("h2", null, groups.find((g) => g[0] === active)[1]),
            h(
              "p",
              null,
              active === "work"
                ? "Choose published cases and arrange them. Edit case content under Portfolio."
                : active === "resume"
                  ? "One PDF is shared by every résumé button on the site."
                  : "Edit content without changing the layout or animations.",
            ),
          ),
        ),
        h("div", { className: "sv-fields" }, ...keys.map(field)),
        active === "approach" ? rows("capabilities") : null,
        active === "about" ? rows("experience") : null,
        active === "contact" ? rows("socials") : null,
        active === "work"
          ? h(
              "div",
              { className: "sv-home-rows" },
              h("h3", null, "Cases on the homepage"),
              ...data.featuredProjects.map((slug, i) =>
                h(
                  "div",
                  { className: "sv-home-case", key: slug },
                  h(
                    "span",
                    null,
                    config.projects.find((p) => p.slug === slug)?.name ||
                      slug + " (not published)",
                  ),
                  actions("featuredProjects", i),
                ),
              ),
              h("label", { htmlFor: "home-add-case" }, "Add a published case"),
              h(
                "select",
                {
                  id: "home-add-case",
                  value: "",
                  disabled: data.featuredProjects.length >= 30,
                  onChange: (e) => {
                    if (e.target.value)
                      set("featuredProjects", [
                        ...data.featuredProjects,
                        e.target.value,
                      ]);
                  },
                },
                h("option", { value: "" }, "Select a case…"),
                ...config.projects
                  .filter((p) => !data.featuredProjects.includes(p.slug))
                  .map((p) =>
                    h("option", { key: p.slug, value: p.slug }, p.name),
                  ),
              ),
              h(
                "p",
                { className: "sv-help" },
                "Removing a case here only hides it from the homepage. The case study itself is retained.",
              ),
            )
          : null,
        active === "resume"
          ? h(
              "div",
              { className: "sv-home-resume" },
              h(
                "p",
                null,
                data.resumeId
                  ? "Selected PDF from the Media Library"
                  : "Original résumé bundled with the website",
              ),
              h(
                "a",
                { href: data.resumeUrl, target: "_blank", rel: "noreferrer" },
                "Open current résumé ↗",
              ),
              h(
                MediaUploadCheck,
                null,
                h(MediaUpload, {
                  allowedTypes: ["application/pdf"],
                  value: data.resumeId,
                  onSelect: (media) => {
                    if (media.mime !== "application/pdf") {
                      setAnnouncement("Choose a PDF file.");
                      return;
                    }
                    wp.data.dispatch("core/editor").editPost({
                      meta: {
                        ...state.meta,
                        _sviat_home: {
                          ...data,
                          resumeId: media.id,
                          resumeUrl: media.url,
                        },
                      },
                    });
                  },
                  render: ({ open }) =>
                    h(
                      Button,
                      { variant: "primary", onClick: open },
                      "Choose or upload PDF",
                    ),
                }),
              ),
              data.resumeId
                ? h(
                    Button,
                    {
                      variant: "secondary",
                      onClick: () =>
                        wp.data.dispatch("core/editor").editPost({
                          meta: {
                            ...state.meta,
                            _sviat_home: {
                              ...data,
                              resumeId: 0,
                              resumeUrl: "/resume.pdf",
                            },
                          },
                        }),
                    },
                    "Use original résumé",
                  )
                : null,
            )
          : null,
      ),
      h(
        "p",
        { className: "sv-help" },
        "Save stores the content in WordPress. Follow the build in Settings → Website publication; the website changes after publication succeeds.",
      ),
      h(
        "span",
        { className: "screen-reader-text", role: "status" },
        announcement,
      ),
      preview
        ? h(
            Modal,
            {
              title: "Homepage preview",
              className: "sv-preview-modal",
              onRequestClose: () => setPreview(false),
            },
            h(
              "div",
              { className: "sv-preview-toolbar" },
              h("p", { role: "status" }, notice),
              ...["desktop", "tablet", "mobile"].map((v) =>
                h(
                  Button,
                  {
                    key: v,
                    variant: width === v ? "primary" : "secondary",
                    "aria-pressed": width === v,
                    onClick: () => setWidth(v),
                  },
                  v,
                ),
              ),
              h(
                Button,
                { variant: "secondary", disabled: !ready, onClick: send },
                "Refresh preview",
              ),
            ),
            h(
              "div",
              { className: "sv-preview-stage" },
              h("iframe", {
                ref: frame,
                title: "Homepage website preview",
                src: config.frontend + "/preview/home/",
                style: {
                  width:
                    width === "mobile"
                      ? "390px"
                      : width === "tablet"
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
  wp.blocks.registerBlockType("sviat/home-editor", {
    apiVersion: 3,
    title: "Homepage editor",
    icon: "admin-home",
    category: "text",
    supports: { html: false, multiple: false, reusable: false },
    edit: Edit,
    save: () => null,
  });
})(window.wp);
