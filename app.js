/* =========================================================================
   app.js — renders both pages from portfolio.json
   -------------------------------------------------------------------------
   - Fetches the single content file with a cache-busting query string so a
     deployed update shows up immediately after the host rebuilds.
   - Escapes every string that comes from portfolio.json before it touches
     innerHTML, and only allows safe http(s)/mailto/relative URLs.
   - Works on index.html (hero, featured projects, skills, experience) and on
     projects.html (filters, results count, full project list).
   No build step, no dependencies.
   ========================================================================= */

(function () {
  "use strict";

  /** Where the content lives. Relative so it works on any static host. */
  var DATA_URL = "./portfolio.json";

  /** Characters that must be escaped before text is placed in HTML. */
  var HTML_ESCAPES = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };

  /* ---------------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------------ */

  /** Escape a value for safe interpolation into HTML text or attributes. */
  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value).replace(/[&<>"']/g, function (ch) {
      return HTML_ESCAPES[ch];
    });
  }

  /**
   * Return a URL that is safe to put in href/src.
   * Accepts http(s), mailto and plain relative paths (no scheme).
   * Anything else — javascript:, data:, vbscript:, ... — falls back.
   */
  function safeUrl(raw, fallback) {
    var fallbackUrl = fallback || "#";
    if (!raw) return fallbackUrl;

    var value = String(raw).trim();
    if (!value) return fallbackUrl;

    // Protocol-relative URLs are not needed here; treat them as unsafe.
    if (value.indexOf("//") === 0) return fallbackUrl;

    if (/^https?:\/\//i.test(value) || /^mailto:/i.test(value)) {
      return value;
    }

    // Any other explicit scheme is rejected.
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
      return fallbackUrl;
    }

    return value;
  }

  /** True when a URL should be rendered at all. */
  function hasUrl(raw) {
    return Boolean(raw && String(raw).trim());
  }

  /** Build a list of escaped <li> tags, or an empty string. */
  function listItems(values, className) {
    if (!Array.isArray(values) || values.length === 0) return "";
    var cls = className ? ' class="' + className + '"' : "";
    return values
      .map(function (item) {
        return "<li" + cls + ">" + escapeHtml(item) + "</li>";
      })
      .join("");
  }

  /** Build the tech-stack tag list markup. */
  function techTags(values) {
    if (!Array.isArray(values) || values.length === 0) return "";
    return (
      '<ul class="tags" aria-label="Technologies">' +
      listItems(values, "tag") +
      "</ul>"
    );
  }

  /** A small inline icon for external links. */
  var EXTERNAL_ICON =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /** Query all elements matching a selector (scoped, null-safe). */
  function all(selector, root) {
    return Array.prototype.slice.call(
      (root || document).querySelectorAll(selector)
    );
  }

  /** Set the text of every element carrying a data attribute. */
  function setText(selector, value) {
    all(selector).forEach(function (node) {
      node.textContent = value == null ? "" : String(value);
    });
  }

  /* ---------------------------------------------------------------------
     Navigation toggle (mobile)
     ------------------------------------------------------------------ */

  function initNav() {
    var toggle = document.querySelector("[data-nav-toggle]");
    var nav = document.querySelector("[data-nav]");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });

    // Close the menu after tapping a link.
    nav.addEventListener("click", function (event) {
      if (event.target && event.target.tagName === "A") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Menu";
      }
    });
  }

  /* ---------------------------------------------------------------------
     Profile
     ------------------------------------------------------------------ */

  function renderProfile(profile) {
    if (!profile) return;

    setText("[data-profile-name]", profile.name);
    setText("[data-profile-headline]", profile.headline);
    setText("[data-profile-summary]", profile.summary);
    setText("[data-profile-location]", profile.location);

    // Email: link plus label, and hide when missing.
    var email = profile.email ? String(profile.email).trim() : "";
    all("[data-profile-email]").forEach(function (node) {
      if (!email) {
        node.hidden = true;
        return;
      }
      var isButton = node.classList.contains("btn");
      node.href = "mailto:" + encodeURIComponent(email);
      if (isButton) {
        node.textContent = "Email me";
      } else {
        node.textContent = email;
      }
    });

    // Social links: hide entirely when the value is empty.
    setLink("[data-profile-github]", profile.github, "GitHub");
    setLink("[data-profile-linkedin]", profile.linkedin, "LinkedIn");

    // Resume.
    var resumeNodes = all("[data-profile-resume]");
    var resumeUrl = safeUrl(profile.resumeUrl, "");
    resumeNodes.forEach(function (node) {
      if (!resumeUrl) {
        node.hidden = true;
        return;
      }
      node.href = resumeUrl;
    });

    if (profile.name) {
      document.title = profile.name + " — " + (profile.headline || "Portfolio");
    }
  }

  /** Point an anchor at a URL, or hide it when there is nothing to link to. */
  function setLink(selector, rawUrl, label) {
    all(selector).forEach(function (node) {
      if (!hasUrl(rawUrl)) {
        node.hidden = true;
        return;
      }
      node.hidden = false;
      node.href = safeUrl(rawUrl, "#");
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer");
      if (label && node.classList.contains("btn")) {
        node.textContent = label;
      }
    });
  }

  /* ---------------------------------------------------------------------
     Projects
     ------------------------------------------------------------------ */

  /** Markup for one project card used on the home page. */
  function projectCard(project) {
    var image = safeUrl(project.image, "");
    var media = image
      ? '<div class="card-media"><img src="' +
        escapeHtml(image) +
        '" alt="' +
        escapeHtml(project.title) +
        ' cover image" loading="lazy" decoding="async" /></div>'
      : "";

    return (
      '<article class="card">' +
      media +
      '<div class="card-body">' +
      '<h3 class="card-title">' +
      escapeHtml(project.title) +
      "</h3>" +
      '<p class="card-summary">' +
      escapeHtml(project.summary) +
      "</p>" +
      techTags(project.techStack) +
      '<div class="card-foot">' +
      projectLinks(project, true) +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  /** Links for a project: source / live (cards) or a "details" jump. */
  function projectLinks(project, compact) {
    var parts = [];

    if (hasUrl(project.github)) {
      parts.push(
        '<a href="' +
          escapeHtml(safeUrl(project.github, "#")) +
          '" target="_blank" rel="noopener noreferrer"' +
          (compact ? "" : ' class="btn btn-small btn-ghost"') +
          ">Code" +
          EXTERNAL_ICON +
          "</a>"
      );
    }

    if (hasUrl(project.live)) {
      parts.push(
        '<a href="' +
          escapeHtml(safeUrl(project.live, "#")) +
          '" target="_blank" rel="noopener noreferrer"' +
          (compact ? "" : ' class="btn btn-small btn-primary"') +
          ">Live demo" +
          EXTERNAL_ICON +
          "</a>"
      );
    }

    if (compact && parts.length === 0) {
      parts.push('<a href="projects.html">More details</a>');
    }

    return parts.join("");
  }

  /** Full entry used on projects.html. */
  function projectFull(project) {
    var image = safeUrl(project.image, "");
    var media = image
      ? '<div class="project-media"><img src="' +
        escapeHtml(image) +
        '" alt="' +
        escapeHtml(project.title) +
        ' cover image" loading="lazy" decoding="async" /></div>'
      : "";

    var highlights =
      Array.isArray(project.highlights) && project.highlights.length
        ? '<ul class="project-highlights">' +
          listItems(project.highlights) +
          "</ul>"
        : "";

    var links = projectLinks(project, false);

    return (
      '<article class="project" id="' +
      escapeHtml(project.slug || "") +
      '">' +
      media +
      '<div class="project-body">' +
      '<div class="project-top">' +
      '<h2 class="project-title">' +
      escapeHtml(project.title) +
      "</h2>" +
      (project.year
        ? '<span class="project-year">' + escapeHtml(project.year) + "</span>"
        : "") +
      "</div>" +
      "<p class=\"project-desc\">" +
      escapeHtml(project.description || project.summary) +
      "</p>" +
      techTags(project.techStack) +
      highlights +
      (links ? '<div class="project-links">' + links + "</div>" : "") +
      "</div>" +
      "</article>"
    );
  }

  /** Render featured projects on the home page. */
  function renderFeatured(projects) {
    var mount = document.querySelector("[data-featured-projects]");
    if (!mount) return;

    var list = (projects || []).filter(function (p) {
      return p && p.featured;
    });

    // Fall back to the newest projects if nothing is marked featured.
    if (list.length === 0) {
      list = (projects || []).slice(0, 3);
    }

    mount.innerHTML = list.length
      ? list.map(projectCard).join("")
      : '<p class="empty-state">No featured projects yet.</p>';
    mount.setAttribute("aria-busy", "false");
  }

  /* ---------------------------------------------------------------------
     Skills + experience
     ------------------------------------------------------------------ */

  function renderSkills(skills) {
    var mount = document.querySelector("[data-skills]");
    if (!mount || !skills) return;

    var html = Object.keys(skills)
      .map(function (group) {
        var items = skills[group];
        if (!Array.isArray(items) || items.length === 0) return "";
        return (
          '<div class="skill-group">' +
          "<h3>" +
          escapeHtml(group) +
          "</h3>" +
          "<ul>" +
          listItems(items, "tag") +
          "</ul>" +
          "</div>"
        );
      })
      .filter(Boolean)
      .join("");

    mount.innerHTML = html || '<p class="empty-state">No skills listed yet.</p>';
  }

  function renderExperience(experience) {
    var mount = document.querySelector("[data-experience]");
    if (!mount) return;

    var html = (experience || [])
      .map(function (job) {
        var meta = [job.company, job.location].filter(Boolean);
        return (
          '<li class="timeline-item">' +
          '<div class="timeline-head">' +
          '<h3 class="timeline-role">' +
          escapeHtml(job.role) +
          "</h3>" +
          (meta.length
            ? '<span class="timeline-meta">' +
              escapeHtml(meta.join(" · ")) +
              "</span>"
            : "") +
          (job.period
            ? '<span class="timeline-period">' +
              escapeHtml(job.period) +
              "</span>"
            : "") +
          "</div>" +
          (Array.isArray(job.highlights) && job.highlights.length
            ? "<ul>" + listItems(job.highlights) + "</ul>"
            : "") +
          "</li>"
        );
      })
      .join("");

    mount.innerHTML =
      html || '<li class="empty-state">No experience listed yet.</li>';
  }

  /* ---------------------------------------------------------------------
     Projects page: filters + list
     ------------------------------------------------------------------ */

  function initProjectsPage(projects) {
    var listMount = document.querySelector("[data-project-list]");
    var filterMount = document.querySelector("[data-filters]");
    var countNode = document.querySelector("[data-results-count]");
    var resetButton = document.querySelector("[data-reset-filter]");

    // This page is not present on index.html — nothing to do.
    if (!listMount) return;

    var items = Array.isArray(projects) ? projects.slice() : [];
    var activeFilter = "all";

    // Build the filter list from every unique tech in the data.
    var techs = [];
    items.forEach(function (project) {
      (project.techStack || []).forEach(function (tech) {
        if (techs.indexOf(tech) === -1) techs.push(tech);
      });
    });
    techs.sort(function (a, b) {
      return String(a).localeCompare(String(b));
    });

    if (filterMount) {
      filterMount.innerHTML = ["all"]
        .concat(techs)
        .map(function (tech) {
          var label = tech === "all" ? "All projects" : tech;
          var pressed = tech === activeFilter ? "true" : "false";
          return (
            '<button type="button" class="filter-chip" data-filter="' +
            escapeHtml(tech) +
            '" aria-pressed="' +
            pressed +
            '">' +
            escapeHtml(label) +
            "</button>"
          );
        })
        .join("");
    }

    function render() {
      var visible = items.filter(function (project) {
        if (activeFilter === "all") return true;
        return (project.techStack || []).indexOf(activeFilter) !== -1;
      });

      listMount.innerHTML = visible.length
        ? visible.map(projectFull).join("")
        : '<p class="empty-state">No projects match this filter yet. ' +
          '<button type="button" class="link-more" data-clear-inline>Clear filter</button></p>';

      listMount.setAttribute("aria-busy", "false");

      if (countNode) {
        var total = items.length;
        countNode.textContent =
          activeFilter === "all"
            ? "Showing all " + total + " projects"
            : "Showing " + visible.length + " of " + total + " projects using " +
              activeFilter;
      }

      if (resetButton) {
        resetButton.hidden = activeFilter === "all";
      }

      // Update chip states (covers both filter buttons and inline resets).
      all(".filter-chip").forEach(function (chip) {
        var isActive = chip.getAttribute("data-filter") === activeFilter;
        chip.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    }

    if (filterMount) {
      filterMount.addEventListener("click", function (event) {
        var button = event.target.closest("[data-filter]");
        if (!button) return;
        activeFilter = button.getAttribute("data-filter");
        render();
      });
    }

    if (resetButton) {
      resetButton.addEventListener("click", function () {
        activeFilter = "all";
        render();
      });
    }

    // Inline "clear filter" inside the empty state.
    listMount.addEventListener("click", function (event) {
      if (event.target.closest("[data-clear-inline]")) {
        activeFilter = "all";
        render();
      }
    });

    render();
  }

  /* ---------------------------------------------------------------------
     Data loading
     ------------------------------------------------------------------ */

  /** Fetch portfolio.json with a cache-busting query string. */
  function loadData() {
    var separator = DATA_URL.indexOf("?") === -1 ? "?" : "&";
    return fetch(DATA_URL + separator + "t=" + Date.now(), {
      cache: "no-store"
    }).then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load portfolio.json (HTTP " + response.status + ")");
      }
      return response.json();
    });
  }

  /** Show a plain, honest error in each mount point instead of a blank page. */
  function showError(error) {
    var message =
      "The portfolio content could not be loaded. " +
      "If you opened this file directly, run a local server instead " +
      "(python -m http.server 8000).";
    console.error("[portfolio]", error);

    all("[data-featured-projects], [data-project-list]").forEach(function (node) {
      node.innerHTML = '<p class="empty-state">' + escapeHtml(message) + "</p>";
      node.setAttribute("aria-busy", "false");
    });

    var countNode = document.querySelector("[data-results-count]");
    if (countNode) countNode.textContent = message;
  }

  /** Entry point. */
  function init() {
    initNav();

    var yearNode = document.querySelector("[data-current-year]");
    if (yearNode) yearNode.textContent = String(new Date().getFullYear());

    loadData()
      .then(function (data) {
        var profile = data.profile || {};
        renderProfile(profile);
        renderFeatured(data.projects);
        renderSkills(data.skills);
        renderExperience(data.experience);
        initProjectsPage(data.projects);

        if (data.meta && data.meta.updatedAt) {
          setText("[data-updated-at]", data.meta.updatedAt);
        }
      })
      .catch(showError);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
