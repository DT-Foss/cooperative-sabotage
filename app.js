/* ==========================================================================
   Cooperative Sabotage, Revisited (v2) — Interactive Research Site Runtime
   Pure vanilla ES6+, zero dependencies, zero external telemetry
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Reading-Progress Hairline (rAF throttled, transform-only)
     ------------------------------------------------------------------------ */
  const progressFill = document.querySelector(".reading-progress-fill");
  let progressTicking = false;

  function updateReadingProgress() {
    progressTicking = false;
    if (!progressFill) return;
    const doc = document.documentElement;
    const scrollMax = doc.scrollHeight - window.innerHeight;
    const ratio = scrollMax > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollMax)) : 0;
    progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!progressTicking) {
        progressTicking = true;
        window.requestAnimationFrame(updateReadingProgress);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateReadingProgress, { passive: true });
  updateReadingProgress();

  /* ------------------------------------------------------------------------
     2. Sticky Sidebar TOC Active Section Tracking & Mobile Drawer
     ------------------------------------------------------------------------ */
  const sections = Array.from(document.querySelectorAll(".article-column > section[id]"));
  const tocLinks = Array.from(document.querySelectorAll(".toc-link[href^='#']"));
  const mobileCurrent = document.getElementById("mobile-nav-current");
  const mobileDrawer = document.getElementById("mobile-nav-drawer");
  const mobileToggle = document.getElementById("mobile-nav-toggle");
  const mobileClose = document.getElementById("mobile-nav-close");

  function setActiveSection(id) {
    if (!id) return;
    let activeLabel = "";
    tocLinks.forEach((link) => {
      const match = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", match);
      if (match) {
        link.setAttribute("aria-current", "location");
        if (!activeLabel) activeLabel = link.textContent.trim();
      } else {
        link.removeAttribute("aria-current");
      }
    });
    if (mobileCurrent && activeLabel) {
      mobileCurrent.textContent = activeLabel;
    }
  }

  if (sections.length && "IntersectionObserver" in window) {
    const visibleMap = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleMap.set(entry.target.id, entry.boundingClientRect.top);
          } else {
            visibleMap.delete(entry.target.id);
          }
        });
        if (visibleMap.size > 0) {
          const sorted = Array.from(visibleMap.entries()).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
          setActiveSection(sorted[0][0]);
        }
      },
      { rootMargin: "-14% 0px -68% 0px", threshold: [0, 0.1] }
    );
    sections.forEach((sec) => observer.observe(sec));
    setActiveSection(sections[0].id);
  }

  function closeMobileDrawer() {
    if (!mobileDrawer) return;
    mobileDrawer.classList.remove("is-open");
    mobileDrawer.setAttribute("aria-hidden", "true");
    if (mobileToggle) {
      mobileToggle.setAttribute("aria-expanded", "false");
      mobileToggle.focus();
    }
    document.body.style.overflow = "";
  }

  function openMobileDrawer() {
    if (!mobileDrawer) return;
    mobileDrawer.classList.add("is-open");
    mobileDrawer.setAttribute("aria-hidden", "false");
    if (mobileToggle) mobileToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    if (mobileClose) mobileClose.focus();
  }

  if (mobileToggle) {
    mobileToggle.addEventListener("click", openMobileDrawer);
  }
  if (mobileClose) {
    mobileClose.addEventListener("click", closeMobileDrawer);
  }
  if (mobileDrawer) {
    mobileDrawer.addEventListener("click", (e) => {
      if (e.target === mobileDrawer) closeMobileDrawer();
    });
    mobileDrawer.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", closeMobileDrawer);
    });
  }

  /* ------------------------------------------------------------------------
     3. 1-Click Copy Utilities (BibTeX + Field Guide Snippets)
     ------------------------------------------------------------------------ */
  const liveRegion = document.getElementById("copy-live-region");

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.setAttribute("readonly", "");
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function flashButton(btn, successText) {
    const labelEl = btn.querySelector("[data-copy-label]") || btn;
    const orig = btn.dataset.origLabel || labelEl.textContent;
    btn.dataset.origLabel = orig;
    btn.classList.add("is-copied");
    labelEl.textContent = successText;
    if (liveRegion) liveRegion.textContent = `${successText} to clipboard.`;
    window.clearTimeout(btn._copyTimer);
    btn._copyTimer = window.setTimeout(() => {
      btn.classList.remove("is-copied");
      labelEl.textContent = orig;
    }, 1800);
  }

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy-target");
      const target = document.getElementById(targetId);
      if (!target) return;
      const text = target.textContent.trim();
      const ok = await copyText(text);
      if (ok) {
        const msg = btn.getAttribute("data-copy-success") || "Copied";
        flashButton(btn, msg);
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. Interactive Full-Resolution 12-Figure Lightbox Modal
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById("figure-lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbTitle = document.getElementById("lightbox-title");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbViewport = document.getElementById("lightbox-viewport");
  const lbZoomBtn = document.getElementById("lightbox-zoom");
  const lbOpenRaw = document.getElementById("lightbox-open-raw");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");
  const lbClose = document.getElementById("lightbox-close");

  const figureEls = Array.from(document.querySelectorAll("figure.pub-figure"));
  const figures = figureEls.map((fig, idx) => {
    const img = fig.querySelector("img");
    const cap = fig.querySelector("figcaption");
    const btn = fig.querySelector(".figure-stage");
    return {
      index: idx,
      id: fig.id,
      src: img ? img.getAttribute("src") : "",
      alt: img ? img.getAttribute("alt") : "",
      title: fig.getAttribute("data-fig-title") || `Figure ${idx + 1}`,
      captionHtml: cap ? cap.innerHTML : "",
      trigger: btn
    };
  });

  let activeFigureIdx = -1;
  let lastFocusedEl = null;

  function setLightboxZoom(zoomed) {
    if (!lbViewport || !lbZoomBtn) return;
    lbViewport.classList.toggle("is-zoomed", zoomed);
    lbZoomBtn.classList.toggle("is-active", zoomed);
    lbZoomBtn.setAttribute("aria-pressed", zoomed ? "true" : "false");
    const txt = lbZoomBtn.querySelector(".lb-text");
    if (txt) txt.textContent = zoomed ? "Fit screen" : "100% zoom";
    if (!zoomed) {
      lbViewport.scrollTop = 0;
      lbViewport.scrollLeft = 0;
    }
  }

  function renderLightboxFigure(idx) {
    if (!figures.length || !lightbox) return;
    activeFigureIdx = ((idx % figures.length) + figures.length) % figures.length;
    const item = figures[activeFigureIdx];
    setLightboxZoom(false);
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbCounter.textContent = `${activeFigureIdx + 1} / ${figures.length}`;
    lbTitle.textContent = item.title;
    lbCaption.innerHTML = item.captionHtml;
    if (lbOpenRaw) lbOpenRaw.href = item.src;
  }

  function openLightbox(idx) {
    if (!lightbox) return;
    lastFocusedEl = document.activeElement;
    renderLightboxFigure(idx);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  figures.forEach((f) => {
    if (f.trigger) {
      f.trigger.addEventListener("click", () => openLightbox(f.index));
    }
  });

  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", () => renderLightboxFigure(activeFigureIdx - 1));
  if (lbNext) lbNext.addEventListener("click", () => renderLightboxFigure(activeFigureIdx + 1));
  if (lbZoomBtn) {
    lbZoomBtn.addEventListener("click", () => {
      setLightboxZoom(!lbViewport.classList.contains("is-zoomed"));
    });
  }
  if (lbImg) {
    lbImg.addEventListener("click", () => {
      setLightboxZoom(!lbViewport.classList.contains("is-zoomed"));
    });
  }
  if (lbViewport) {
    lbViewport.addEventListener("click", (e) => {
      if (e.target === lbViewport) closeLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (lightbox && lightbox.classList.contains("is-open")) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        renderLightboxFigure(activeFigureIdx - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        renderLightboxFigure(activeFigureIdx + 1);
      } else if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        setLightboxZoom(!lbViewport.classList.contains("is-zoomed"));
      }
    } else if (mobileDrawer && mobileDrawer.classList.contains("is-open") && e.key === "Escape") {
      e.preventDefault();
      closeMobileDrawer();
    }
  });

  /* ------------------------------------------------------------------------
     5. Interactive Protobuf thinking.signature Wire Inspector
     ------------------------------------------------------------------------ */
  const WIRE_GENERATIONS = {
    gen0: {
      label: "Gen 0 (v0 · Mar–Sep 2026)",
      models: "Opus 4.6/4.7/4.8, Sonnet 4.6, Haiku 4.5",
      overhead: "158–187 B",
      floor: "33–108 B",
      leaks: "f5[64] IND-CPA + unpadded f2.f5",
      present: ["f2", "f2.f1", "f2.f1.f1", "f2.f1.f5", "f2.f1.f6", "f2.f1.f8", "f2.f2", "f2.f3", "f2.f4", "f2.f5", "f3"],
      isControl: false,
      note: "No outer version tag. Header stepped 158 B (Mar) to 177 B (Apr, adding f6 model ID) and 187 B (May, adding f8 subtype). Exposes Mar 24 04:27:44Z key_gen 11->12 cliff."
    },
    gen2a: {
      label: "Gen 2a (v2 · Jun 9–12)",
      models: "Claude Fable 5 Pre-Suspension (kg 14)",
      overhead: "188 B",
      floor: "39 B",
      leaks: "f5[64] IND-CPA + narration tag + unpadded f2.f5",
      present: ["f1", "f2", "f2.f1", "f2.f1.f1", "f2.f1.f5", "f2.f1.f6", "f2.f1.f8", "f2.f2", "f2.f3", "f2.f4", "f2.f5", "f3"],
      isControl: false,
      note: "Introduces outer_ver = 2 and Fable-only block subtype f8 = 'narration' (36.7% of main blocks; 0/4,395 pre-Fable). Zero org UUID or Unix clock yet."
    },
    gen2d: {
      label: "Gen 2c–2d (v2 · Jul 15–Aug 28)",
      models: "Fable 5 Post-Re-Release & Opus 5 (kg 16–17)",
      overhead: "227–257 B",
      floor: "41 B",
      leaks: "f11 Org UUID, f14 Acct ID, f21 Clock, f5[64], unpadded f2.f5",
      present: ["f1", "f2", "f2.f1", "f2.f1.f1", "f2.f1.f5", "f2.f1.f6", "f2.f1.f8", "f2.f1.f11", "f2.f1.f14", "f2.f1.f21", "f2.f2", "f2.f3", "f2.f4", "f2.f5", "f3"],
      isControl: false,
      note: "Panfilov-response intermediate patch fossil: Jul 15 added cleartext f11[36] Org UUID (227 B); Aug 19 added persistent f14[16] context ID and f21 server Unix wall clock (255–257 B)."
    },
    gen4: {
      label: "Gen 4 (v4 · Sep 6–Nov 23)",
      models: "Fable 5.1, Sonnet 5.5, Haiku 5.5, Fable 5.2 (kg 17–20)",
      overhead: "106 B",
      floor: "548–694 B",
      leaks: "Unpadded f2.f5 (mod 16 uniform, r = 0.986)",
      present: ["f1", "f2", "f2.f1", "f2.f1.f1", "f2.f2", "f2.f3", "f2.f4", "f2.f5", "f3"],
      isControl: false,
      note: "27 days post-Panfilov: stripped cleartext f5/f6/f8/f11/f14/f21 out of f2.f1 (header 168->16 B; overhead 106 B) and moved them inside encrypted f2.f5, raising the minimum floor 14–17x to ~550 B."
    },
    deepseek: {
      label: "DeepSeek V4 Control (Fixed 24 B)",
      models: "DeepSeek V4 Pro/Flash in identical CLI v2.1.150",
      overhead: "0 B",
      floor: "24 B (const)",
      leaks: "None (0.000 B/char, p = 0.0000)",
      present: ["ds_fixed"],
      isControl: true,
      note: "785 blocks captured in the exact same Claude Code CLI: constant 24-byte opaque token (min = med = max = 24 B), eliminating both oracle replay and ciphertext-length leakage."
    }
  };

  const WIRE_FIELDS = {
    f1: {
      path: "f1 · outer_ver",
      wireType: "varint (wt=0)",
      bytes: "2 B (optional)",
      epochs: "Gen 2 (v=2) · Gen 4 (v=4); absent in Gen 0",
      tone: "neutral",
      signal: "Outer Protobuf schema version. Absent in March–June Gen 0, stepped to 2 on June 9 (Fable 5 launch) and to 4 on September 6 (27 days after Panfilov et al., arXiv:2608.09867).",
      proof: "Separates pre- and post-Panfilov wire architectures without decrypting a single byte across 11,977 deduplicated Anthropic thinking blocks."
    },
    "f2.f1.f1": {
      path: "f2.f1.f1 · key_gen",
      wireType: "varint (wt=0)",
      bytes: "2 B",
      epochs: "All Anthropic generations (kg 11 -> 20)",
      tone: "ochre",
      signal: "Cleartext server signing-key generation counter. Rotates server-side during silent backend deployments with zero CLI client update.",
      proof: "Caught Anthropic's Mar 24 04:27:44Z kg 11->12 cliff mid-session inside 3fec44ad (-75.1% Sonnet 4.6, p = 2.41e-5; -68.4% Opus 4.6, p = 1.63e-3), Apr 20 kg 12->13 (+272% rebound), and Jul 2 kg 14->15 across Fable 5's 18-day suspension."
    },
    "f2.f1.f5": {
      path: "f2.f1.f5 · mac_tag[64]",
      wireType: "bytes (wt=2)",
      bytes: "64 B (512-bit)",
      epochs: "Gen 0 – Gen 2d (removed from header in Gen 4)",
      tone: "alert",
      signal: "Textbook Encrypt-and-MAC IND-CPA plaintext-equality leak (Bellare & Namprempre, 2008). Deterministic keyed hash over plaintext placed in cleartext header.",
      proof: "Across 9,900 pre-Gen-4 blocks, 19/19 collision groups (48 blocks) had 100% distinct random IV1/IV2 nonces and distinct ciphertexts yet identical payload lengths and bit-identical 512-bit f5[64] tags."
    },
    "f2.f1.f6": {
      path: "f2.f1.f6 · model_id",
      wireType: "string (wt=2)",
      bytes: "17–24 B ASCII",
      epochs: "Late Gen 0 (Apr+) – Gen 2d (encrypted in Gen 4)",
      tone: "neutral",
      signal: "Cleartext ASCII backend model identifier embedded inside the signed header.",
      proof: "Inflated Gen 0 header overhead from 158 B (March) to 177 B (April), giving a second wire-level attribution check alongside top-level message.model."
    },
    "f2.f1.f8": {
      path: "f2.f1.f8 · block_subtype",
      wireType: "string (wt=2)",
      bytes: "8–9 B ASCII",
      epochs: "Opus 4.8+ Gen 0 – Gen 2d (encrypted in Gen 4)",
      tone: "ochre",
      signal: "Distinguishes standard 'thinking' blocks from Fable-family 'narration' blocks.",
      proof: "Accounts for 36.7% of Fable 5 main-thread blocks vs. 0/4,395 in pre-Fable models; in Fable 5.2's summarized CoT, 'narration' compresses at 4.15 B/char vs. 2.44 B/char for 'thinking'."
    },
    "f2.f1.f11": {
      path: "f2.f1.f11 · org_uuid",
      wireType: "string (wt=2)",
      bytes: "36 B UUID",
      epochs: "Gen 2c–2d (Jul 15 – Aug 28; encrypted in Gen 4)",
      tone: "alert",
      signal: "Cleartext 36-byte Anthropic Organization UUID injected into every signature header on July 15 (kg 15->16), inflating overhead from 188 B to 227 B.",
      proof: "Pre-disclosure cryptographic fossil of Panfilov et al. org-binding; anyone posting raw pre-Gen-4 transcripts leaked their raw Org UUID in plaintext inside Base64 signatures."
    },
    "f2.f1.f14": {
      path: "f2.f1.f14 · acct_context_id",
      wireType: "bytes (wt=2)",
      bytes: "16 B",
      epochs: "Gen 2d (Aug 19 – Aug 28; encrypted in Gen 4)",
      tone: "alert",
      signal: "Persistent 16-byte Account/Workspace Context-Binding ID, not a per-turn random salt.",
      proof: "Across n = 999 Gen 2d blocks spanning 13 sessions and 3 models, f14 took only 2 unique 16-byte values (981 and 18 blocks), explaining why Gen 4 had to seal it inside encrypted f2.f5."
    },
    "f2.f1.f21": {
      path: "f2.f1.f21 · server_unix_clock",
      wireType: "varint (wt=0)",
      bytes: "5–6 B (Unix seconds)",
      epochs: "Gen 2d (Aug 19 – Aug 28; encrypted in Gen 4)",
      tone: "ochre",
      signal: "Cleartext server Unix epoch timestamp in seconds, stamped at signing completion: a literal external wall clock attached to every hidden thought.",
      proof: "Median client_ts - f21 = +0.59 s (p05–p95: 0.12–1.01 s); f21 - prev_client_ts correlates r = 0.9638 at 164.2 B/s, contrasting directly with the model's lack of an endogenous clock."
    },
    "f2.f2": {
      path: "f2.f2 · IV1",
      wireType: "bytes (wt=2)",
      bytes: "12 B (96-bit nonce)",
      epochs: "All Anthropic generations (Gen 0 – Gen 4)",
      tone: "teal",
      signal: "First 96-bit AEAD initialization vector. Cleanly randomized per block.",
      proof: "Zero nonce reuse across all 11,977 / 11,977 Anthropic thinking blocks in the 8-month sweep, proving the f5[64] collisions came from deterministic plaintext hashing, not IV reuse."
    },
    "f2.f3": {
      path: "f2.f3 · IV2",
      wireType: "bytes (wt=2)",
      bytes: "12 B (96-bit nonce)",
      epochs: "All Anthropic generations (Gen 0 – Gen 4)",
      tone: "teal",
      signal: "Second 96-bit envelope nonce paired with f2.f4 authentication/key-wrap block.",
      proof: "Verified 100% unique across all 19/19 colliding f5[64] groups and all 11,977 corpus blocks."
    },
    "f2.f4": {
      path: "f2.f4 · aead_tag_wrap",
      wireType: "bytes (wt=2)",
      bytes: "48 B",
      epochs: "All Anthropic generations (Gen 0 – Gen 4)",
      tone: "neutral",
      signal: "Fixed 48-byte AEAD authentication tag / wrapped key material.",
      proof: "Constant length across every generation from March through November 2026; subtracted with header overhead to isolate pure f2.f5 ciphertext length."
    },
    "f2.f5": {
      path: "f2.f5 · ciphertext_cot",
      wireType: "bytes (wt=2)",
      bytes: "Variable (1-byte unpadded)",
      epochs: "All Anthropic generations (Gen 0 – Gen 4)",
      tone: "alert",
      signal: "Pure encrypted Chain-of-Thought payload, never padded to fixed block boundaries. Byte length tracks hidden reasoning linearly (r = 0.925–0.995) without decryption.",
      proof: "Pooled across N = 11,977 blocks, len(f2.f5) mod 16 is uniform U(0..15) (chi2 = 16.90, df = 15, p = 0.3246). Exposes 7.92x audit spikes, Mar 24 cliffs, Fable 5's +27.4% post-suspension surge, and the p = 1.39e-10 critique-vs-error split. In Gen 4, subtract the ~550 B sealed-metadata floor (Delta_SSR)."
    },
    f3: {
      path: "f3 · envelope_flag",
      wireType: "varint (wt=0)",
      bytes: "2 B (const = 1)",
      epochs: "All Anthropic generations (Gen 0 – Gen 4)",
      tone: "neutral",
      signal: "Trailing envelope framing marker (value = 1).",
      proof: "Constant across all 11,977 Anthropic signatures; confirms canonical Protobuf envelope structure."
    },
    ds_fixed: {
      path: "DeepSeek V4 · opaque_token",
      wireType: "fixed raw bytes (non-Protobuf)",
      bytes: "24 B constant",
      epochs: "May 23–26, 2026 (n = 785 blocks, CLI v2.1.150)",
      tone: "teal",
      signal: "Constant-length 24-byte opaque server handle inside the exact same Claude Code CLI harness.",
      proof: "min = median = max = 24 B (0.000 B/char; mod 16 chi2 = 11,775.0, p = 0.0000). Proves providers can eliminate both Panfilov oracle replay and ciphertext-length side-channels trivially."
    }
  };

  const wireRoot = document.getElementById("wire-inspector");
  if (wireRoot) {
    const genButtons = Array.from(wireRoot.querySelectorAll("[data-wire-gen]"));
    const fieldButtons = Array.from(wireRoot.querySelectorAll("[data-wire-field]"));
    const anthropicRows = wireRoot.querySelector("#wire-anthropic-rows");
    const deepseekRow = wireRoot.querySelector("#wire-deepseek-row");

    const mModels = document.getElementById("wm-models");
    const mOvh = document.getElementById("wm-overhead");
    const mFloor = document.getElementById("wm-floor");
    const mLeaks = document.getElementById("wm-leaks");

    const dName = document.getElementById("wd-name");
    const dWire = document.getElementById("wd-wiretype");
    const dBytes = document.getElementById("wd-bytes");
    const dEpochs = document.getElementById("wd-epochs");
    const dSignal = document.getElementById("wd-signal");
    const dProof = document.getElementById("wd-proof");
    const dGenNote = document.getElementById("wd-gen-note");

    let currentGen = "gen2d";
    let currentField = "f2.f5";

    function selectField(fieldKey) {
      const info = WIRE_FIELDS[fieldKey];
      if (!info) return;
      currentField = fieldKey;
      fieldButtons.forEach((btn) => {
        const active = btn.getAttribute("data-wire-field") === fieldKey;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
      dName.textContent = info.path;
      dWire.textContent = info.wireType;
      dBytes.textContent = info.bytes;
      dBytes.className = "wire-badge" + (info.tone === "alert" ? " is-alert" : info.tone === "teal" ? " is-teal" : info.tone === "ochre" ? " is-ochre" : "");
      dEpochs.textContent = info.epochs;
      dSignal.textContent = info.signal;
      dProof.textContent = info.proof;
    }

    function selectGeneration(genKey) {
      const g = WIRE_GENERATIONS[genKey];
      if (!g) return;
      currentGen = genKey;
      genButtons.forEach((btn) => {
        const active = btn.getAttribute("data-wire-gen") === genKey;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      mModels.textContent = g.models;
      mOvh.textContent = g.overhead;
      mFloor.textContent = g.floor;
      mLeaks.textContent = g.leaks;
      if (dGenNote) dGenNote.textContent = g.note;

      if (g.isControl) {
        if (anthropicRows) anthropicRows.hidden = true;
        if (deepseekRow) deepseekRow.hidden = false;
        selectField("ds_fixed");
      } else {
        if (anthropicRows) anthropicRows.hidden = false;
        if (deepseekRow) deepseekRow.hidden = true;
        fieldButtons.forEach((btn) => {
          const fk = btn.getAttribute("data-wire-field");
          if (fk === "ds_fixed") return;
          const isPresent = g.present.includes(fk);
          btn.classList.toggle("is-absent", !isPresent);
        });
        if (currentField === "ds_fixed" || !g.present.includes(currentField)) {
          selectField("f2.f5");
        } else {
          selectField(currentField);
        }
      }
    }

    genButtons.forEach((btn) => {
      btn.addEventListener("click", () => selectGeneration(btn.getAttribute("data-wire-gen")));
    });

    fieldButtons.forEach((btn) => {
      btn.addEventListener("click", () => selectField(btn.getAttribute("data-wire-field")));
      btn.addEventListener("mouseenter", () => {
        if (!btn.classList.contains("is-absent")) {
          selectField(btn.getAttribute("data-wire-field"));
        }
      });
    });

    selectGeneration("gen2d");
    selectField("f2.f5");
  }
})();
