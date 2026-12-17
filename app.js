(() => {
  'use strict';

  const CONFIG = window.PRODUCT_CONFIG;
  if (!CONFIG) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // DOM References
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderFill = document.getElementById('preloader-fill');
  const preloaderPercent = document.getElementById('preloader-percent');
  const scrollProgressEl = document.getElementById('scroll-progress');
  const showcaseEl = document.getElementById('showcase');
  const canvasWrapEl = document.querySelector('.canvas-wrap');
  const canvas = document.getElementById('product-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const storyLayersEl = document.getElementById('story-layers');
  const chapterDotsEl = document.getElementById('chapter-dots');
  const bentoGridEl = document.getElementById('bento-grid');
  const dialog = document.getElementById('preorder-dialog');

  // Runtime State
  const totalFrames = CONFIG.frames.count;
  const frames = new Array(totalFrames);
  let bgHex = CONFIG.theme.fallbackBg || '#070B0E';
  let bgRgb = hexToRgb(bgHex);

  let viewportW = window.innerWidth;
  let viewportH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let drawRect = { x: 0, y: 0, w: 0, h: 0 };
  let edgeGradients = null;

  let targetFrame = 0;
  let currentFrame = 0;
  let lastDrawnFrame = -1;
  let forceRedraw = true;
  let rafId = null;

  let storyElements = [];
  let dotButtons = [];
  let navProgressLinks = [];
  let scrollCueEl = null;

  // Minimalist Thin-Stroke Monochrome SVG Icons (stroke-width="1.5", fill="none")
  const ICONS = {
    driver:
      '<svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>',
    anc:
      '<svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v4"/><path d="M9 21h6"/><path d="M3 5l3 3M21 5l-3 3"/></svg>',
    shield:
      '<svg class="bar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.8-3 8.6-7 10-4-1.4-7-5.2-7-10V6l7-3z"/></svg>',
    battery:
      '<svg class="bar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="7" width="16.5" height="10" rx="2"/><path d="M21.5 10.5v3"/><path d="M6.5 10v4M10 10v4M13.5 10v4"/></svg>',
    feather:
      '<svg class="bar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 4.2a5.5 5.5 0 0 0-7.8 0L5 11.6V19h7.4l7.8-7.4a5.5 5.5 0 0 0 0-7.4z"/><path d="M16 8L3 21"/><path d="M17.5 14H10"/></svg>',
    usbc:
      '<svg class="bar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h3l2-5 3 10 3-8 2 5 2-2h5"/></svg>',
  };

  // --------------------------------------------------------------------------
  // Utilities
  // --------------------------------------------------------------------------
  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function rgbToHex(r, g, b) {
    return (
      '#' +
      [r, g, b]
        .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }

  function applyBackgroundTheme(hex, rgb) {
    bgHex = hex;
    bgRgb = rgb;
    document.documentElement.style.setProperty('--bg', bgHex);
    document.body.style.backgroundColor = bgHex;
    edgeGradients = null;
    forceRedraw = true;
  }

  function buildFrameUrl(index) {
    const { dir, prefix, extension, padLength, startIndex } = CONFIG.frames;
    const num = String(index + startIndex).padStart(padLength, '0');
    return `${dir}/${prefix}${num}${extension}`;
  }

  // --------------------------------------------------------------------------
  // 1. Hydrate DOM from config.js
  // --------------------------------------------------------------------------
  function hydrateFromConfig() {
    document.title = `${CONFIG.productName} — ${CONFIG.tagline}`;
    document.documentElement.style.setProperty('--accent', CONFIG.theme.accent);
    document.documentElement.style.setProperty('--showcase-height', `${CONFIG.scroll.containerHeightVh}vh`);
    applyBackgroundTheme(bgHex, bgRgb);

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el && text !== undefined) el.textContent = text;
    };

    setText('preloader-brand-name', CONFIG.nav.logo);
    setText('nav-logo-text', CONFIG.nav.logo);
    setText('nav-cta-btn', CONFIG.nav.ctaLabel);

    // Primary Nav Links
    const navList = document.getElementById('primary-nav-list');
    if (navList) {
      navList.innerHTML = '';
      CONFIG.nav.links.forEach((link) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.textContent = link.label;
        if (link.type === 'progress') {
          a.href = '#showcase';
          a.dataset.navProgress = String(link.target);
        } else {
          a.href = link.target;
        }
        li.appendChild(a);
        navList.appendChild(li);
      });
    }

    // Chapter Dots (01 · 02 · 03 · 04)
    chapterDotsEl.innerHTML = '';
    dotButtons = CONFIG.chapters.map((chapter) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-dot-btn';
      btn.setAttribute('aria-label', `Jump to ${chapter.dotLabel} ${chapter.dotTitle}`);
      btn.dataset.focusProgress = String(chapter.focusProgress);
      btn.innerHTML = `
        <span class="chapter-dot-num" aria-hidden="true">${chapter.dotLabel}</span>
        <span class="chapter-dot-pip" aria-hidden="true"></span>
      `;
      btn.addEventListener('click', () => scrollToShowcaseProgress(chapter.focusProgress));
      chapterDotsEl.appendChild(btn);
      return btn;
    });

    // 4 Scroll-Synchronized Story Overlays
    storyLayersEl.innerHTML = '';
    storyElements = CONFIG.chapters.map((chapter) => {
      const wrapper = document.createElement('div');
      wrapper.id = `chapter-${chapter.id}`;
      wrapper.className = `story-card story-${chapter.layout}`;

      const inner = document.createElement('div');
      inner.className = 'story-inner';

      if (chapter.layout === 'hero') {
        inner.innerHTML = `
          <span class="hero-badge">${chapter.badge}</span>
          <h1 class="hero-title">${chapter.title}</h1>
          <p class="hero-subtitle">${chapter.subtitle}</p>
          <div class="scroll-cue" id="scroll-cue" aria-hidden="true">
            <span>${chapter.scrollCue}</span>
            <span class="scroll-cue-arrow">↓</span>
          </div>
        `;
      } else if (chapter.layout === 'bottom-bar') {
        const itemsHtml = (chapter.items || [])
          .map(
            (item) => `
              <div class="bar-item">
                ${ICONS[item.icon] || ''}
                <span class="bar-label">${item.label}</span>
              </div>
            `
          )
          .join('');
        inner.innerHTML = `
          <div class="glass-panel">
            <h2 class="visually-hidden">${chapter.ariaTitle || chapter.dotTitle}</h2>
            <div class="bar-items">${itemsHtml}</div>
          </div>
        `;
      } else {
        const metricsHtml = (chapter.metrics || [])
          .map(
            (m) => `
              <div class="metric-item">
                <span class="metric-value">${m.value}</span>
                <span class="metric-label">${m.label}</span>
              </div>
            `
          )
          .join('');
        inner.innerHTML = `
          <div class="glass-panel">
            <div class="card-head">
              ${ICONS[chapter.icon] || ''}
              <h2 class="card-title">${chapter.title}</h2>
            </div>
            <div class="metrics-row">${metricsHtml}</div>
          </div>
        `;
      }

      wrapper.appendChild(inner);
      storyLayersEl.appendChild(wrapper);
      return { chapter, wrapper, inner };
    });

    scrollCueEl = document.getElementById('scroll-cue');

    // Technical Specifications Bento Grid
    setText('specs-eyebrow', CONFIG.specsSection.eyebrow);
    setText('specs-heading', CONFIG.specsSection.title);
    setText('specs-subtitle', CONFIG.specsSection.subtitle);

    bentoGridEl.innerHTML = '';
    CONFIG.specsSection.cards.forEach((card) => {
      const article = document.createElement('article');
      article.className = 'bento-card';
      article.dataset.span = card.span || 'half';
      const itemsHtml = card.items
        .map(
          (item) => `
            <li>
              <span class="bento-spec-key">${item.key}</span>
              <span class="bento-spec-val">${item.val}</span>
            </li>
          `
        )
        .join('');
      article.innerHTML = `
        <div>
          <p class="bento-category">${card.category}</p>
          <p class="bento-highlight">${card.highlight}</p>
        </div>
        <ul class="bento-list">${itemsHtml}</ul>
      `;
      bentoGridEl.appendChild(article);
    });

    // CTA & Footer
    setText('cta-eyebrow', CONFIG.ctaSection.eyebrow);
    setText('cta-heading', CONFIG.ctaSection.title);
    setText('cta-subtitle', CONFIG.ctaSection.subtitle);
    setText('cta-preorder-btn', CONFIG.ctaSection.buttonText);
    setText('cta-note', CONFIG.ctaSection.note);
    setText('footer-brand-name', CONFIG.footer.brand);
    setText('footer-copyright', CONFIG.footer.copyright);

    // Pre-Order Modal Content
    setText('modal-eyebrow', CONFIG.preorderModal.eyebrow);
    setText('preorder-dialog-title', CONFIG.preorderModal.title);
    setText('modal-subtitle', CONFIG.preorderModal.subtitle);
    setText('modal-price', CONFIG.preorderModal.price);
    setText('modal-submit-btn', CONFIG.preorderModal.submitLabel);

    const finishOptionsEl = document.getElementById('finish-options');
    const summaryProductEl = document.getElementById('modal-product-summary');
    if (finishOptionsEl) {
      finishOptionsEl.innerHTML = '';
      CONFIG.preorderModal.finishes.forEach((finish, idx) => {
        const label = document.createElement('label');
        label.className = 'finish-option';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'finish';
        input.value = finish;
        if (idx === 0) input.checked = true;
        input.addEventListener('change', () => {
          if (summaryProductEl) {
            summaryProductEl.textContent = `${CONFIG.productName} · ${finish}`;
          }
        });
        const span = document.createElement('span');
        span.textContent = finish;
        label.appendChild(input);
        label.appendChild(span);
        finishOptionsEl.appendChild(label);
      });
      if (summaryProductEl && CONFIG.preorderModal.finishes[0]) {
        summaryProductEl.textContent = `${CONFIG.productName} · ${CONFIG.preorderModal.finishes[0]}`;
      }
    }

    // Bind smooth scroll on all [data-nav-progress] links
    navProgressLinks = Array.from(document.querySelectorAll('[data-nav-progress]'));
    navProgressLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const progress = parseFloat(link.dataset.navProgress || '0');
        scrollToShowcaseProgress(progress);
      });
    });

    const brandLink = document.getElementById('nav-brand-link');
    if (brandLink) {
      brandLink.addEventListener('click', (event) => {
        event.preventDefault();
        scrollToShowcaseProgress(0);
      });
    }
  }

  // --------------------------------------------------------------------------
  // 2. Corner Pixel Background Auto-Sampler
  // --------------------------------------------------------------------------
  function sampleFrameCornerColor(img) {
    if (!CONFIG.theme.autoSampleBg || !img || !img.naturalWidth) return;
    try {
      const probe = document.createElement('canvas');
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      probe.width = w;
      probe.height = h;
      const pctx = probe.getContext('2d', { willReadFrequently: true });
      pctx.drawImage(img, 0, 0);

      // Sample strictly the 4 outer corners (avoids headband at top-center & earcup at bottom-center)
      const coords = [
        [8, 8],
        [w - 9, 8],
        [8, h - 9],
        [w - 9, h - 9],
      ];
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      coords.forEach(([x, y]) => {
        const data = pctx.getImageData(x, y, 1, 1).data;
        sumR += data[0];
        sumG += data[1];
        sumB += data[2];
      });

      const r = Math.round(sumR / coords.length);
      const g = Math.round(sumG / coords.length);
      const b = Math.round(sumB / coords.length);
      applyBackgroundTheme(rgbToHex(r, g, b), { r, g, b });
    } catch {
      // Cross-origin or local file:// SecurityError — keep calibrated fallbackBg
    }
  }

  // --------------------------------------------------------------------------
  // 3. Parallel Frame Preloader with GPU Decode Warmup
  // --------------------------------------------------------------------------
  function updatePreloaderUI(completed) {
    const pct = Math.min(100, Math.round((completed / totalFrames) * 100));
    preloaderFill.style.transform = `scaleX(${pct / 100})`;
    preloaderPercent.textContent = `${pct}%`;
    preloaderBar.setAttribute('aria-valuenow', String(pct));
  }

  function preloadFrames() {
    return new Promise((resolve) => {
      let nextIndex = 0;
      let completed = 0;
      const concurrency = 10;

      function onFrameSettled() {
        completed += 1;
        updatePreloaderUI(completed);
        if (completed >= totalFrames) {
          resolve();
        } else {
          launchNext();
        }
      }

      function launchNext() {
        if (nextIndex >= totalFrames) return;
        const idx = nextIndex++;
        const img = new Image();
        img.decoding = 'async';
        img.src = buildFrameUrl(idx);

        img.onload = () => {
          frames[idx] = img;
          if (idx === 0) {
            sampleFrameCornerColor(img);
            computeCanvasLayout();
            drawFrame(0);
          }
          if (typeof img.decode === 'function') {
            img.decode().catch(() => {}).finally(onFrameSettled);
          } else {
            onFrameSettled();
          }
        };

        img.onerror = () => {
          frames[idx] = null;
          onFrameSettled();
        };
      }

      const initialBatch = Math.min(concurrency, totalFrames);
      for (let i = 0; i < initialBatch; i += 1) {
        launchNext();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 4. Canvas Layout & Zero-Seam Inner-Edge Feathering
  // --------------------------------------------------------------------------
  function buildEdgeGradients() {
    const { x, y, w, h } = drawRect;
    const { r, g, b } = bgRgb;
    const solid = `rgba(${r}, ${g}, ${b}, 1)`;
    const clear = `rgba(${r}, ${g}, ${b}, 0)`;

    const topSize = Math.max(12, h * 0.09);
    const bottomSize = Math.max(14, h * 0.10);
    const sideSize = Math.max(8, w * 0.035);

    const topGrad = ctx.createLinearGradient(0, y, 0, y + topSize);
    topGrad.addColorStop(0, solid);
    topGrad.addColorStop(1, clear);

    const bottomGrad = ctx.createLinearGradient(0, y + h, 0, y + h - bottomSize);
    bottomGrad.addColorStop(0, solid);
    bottomGrad.addColorStop(1, clear);

    const leftGrad = ctx.createLinearGradient(x, 0, x + sideSize, 0);
    leftGrad.addColorStop(0, solid);
    leftGrad.addColorStop(1, clear);

    const rightGrad = ctx.createLinearGradient(x + w, 0, x + w - sideSize, 0);
    rightGrad.addColorStop(0, solid);
    rightGrad.addColorStop(1, clear);

    edgeGradients = {
      topGrad,
      bottomGrad,
      leftGrad,
      rightGrad,
      topSize,
      bottomSize,
      sideSize,
    };
  }

  function computeCanvasLayout() {
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(viewportW * dpr);
    canvas.height = Math.round(viewportH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const refFrame = frames[0];
    const imgW = refFrame ? refFrame.naturalWidth : 1440;
    const imgH = refFrame ? refFrame.naturalHeight : 810;

    if (viewportW < 768) {
      // Mobile: keep headphones cleanly in upper half above docked bottom cards
      const topPad = 64;
      const availW = viewportW * 0.98;
      const availH = viewportH * 0.48;
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      drawRect = {
        x: (viewportW - drawW) / 2,
        y: topPad + (availH - drawH) * 0.42,
        w: drawW,
        h: drawH,
      };
    } else {
      // Desktop: full exploded width preserved + lifted slightly above center for free bottom band
      const topPad = 62;
      const bottomSafe = viewportH * 0.23;
      const availW = Math.min(viewportW * 0.96, 1560);
      const availH = Math.max(viewportH - topPad - bottomSafe, viewportH * 0.56);
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      drawRect = {
        x: (viewportW - drawW) / 2,
        y: topPad + (availH - drawH) * 0.25,
        w: drawW,
        h: drawH,
      };
    }

    buildEdgeGradients();
    forceRedraw = true;
  }

  function drawFrame(index) {
    const safeIdx = clamp(index, 0, totalFrames - 1);
    const img = frames[safeIdx] || frames[0];
    if (!img) return;

    if (!edgeGradients) buildEdgeGradients();

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, viewportW, viewportH);

    const { x, y, w, h } = drawRect;
    ctx.drawImage(img, x, y, w, h);

    // Paint subtle 4-edge inner feather gradients matching exact corner bgHex
    const { topGrad, bottomGrad, leftGrad, rightGrad, topSize, bottomSize, sideSize } = edgeGradients;

    ctx.fillStyle = topGrad;
    ctx.fillRect(x - 1, y - 1, w + 2, topSize + 2);

    ctx.fillStyle = bottomGrad;
    ctx.fillRect(x - 1, y + h - bottomSize - 1, w + 2, bottomSize + 2);

    ctx.fillStyle = leftGrad;
    ctx.fillRect(x - 1, y - 1, sideSize + 2, h + 2);

    ctx.fillStyle = rightGrad;
    ctx.fillRect(x + w - sideSize - 1, y - 1, sideSize + 2, h + 2);

    lastDrawnFrame = safeIdx;
    forceRedraw = false;
  }

  // --------------------------------------------------------------------------
  // 5. Scroll Choreography & 60 FPS Lerp Loop
  // --------------------------------------------------------------------------
  function getShowcaseProgress() {
    const rect = showcaseEl.getBoundingClientRect();
    const scrollable = showcaseEl.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return clamp(-rect.top / scrollable, 0, 1);
  }

  function scrollToShowcaseProgress(progress) {
    const scrollable = showcaseEl.offsetHeight - window.innerHeight;
    const targetY = showcaseEl.offsetTop + clamp(progress, 0, 1) * Math.max(scrollable, 0);
    window.scrollTo({
      top: targetY,
      behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
    });
  }

  function updateStoryOverlays(progress) {
    const reduced = prefersReducedMotion.matches;
    let activeChapterIndex = 0;
    let bestScore = -1;

    storyElements.forEach(({ chapter, wrapper, inner }, index) => {
      const [start, end] = chapter.range;
      let opacity = 0;
      let translateY = 0;

      if (start === 0) {
        // Hero holds full opacity until fadeOutStart (16%), then smoothly crossfades out by 22%
        const fadeOutStart = chapter.fadeOutStart !== undefined ? chapter.fadeOutStart : Math.max(0.06, end - 0.06);
        if (progress <= fadeOutStart) {
          opacity = 1;
          translateY = 0;
        } else if (progress < end) {
          const t = smoothstep(fadeOutStart, end, progress);
          opacity = 1 - t;
          translateY = reduced ? 0 : -18 * t;
        } else {
          opacity = 0;
          translateY = reduced ? 0 : -18;
        }
      } else {
        const fadeSpan = Math.min(0.05, (end - start) * 0.3);
        const inEnd = start + fadeSpan;
        const outStart = end - fadeSpan;

        if (progress <= start || progress >= end) {
          opacity = 0;
          translateY = reduced ? 0 : progress <= start ? 18 : -12;
        } else if (progress < inEnd) {
          const t = smoothstep(start, inEnd, progress);
          opacity = t;
          translateY = reduced ? 0 : 18 * (1 - t);
        } else if (progress <= outStart) {
          opacity = 1;
          translateY = 0;
        } else {
          const t = smoothstep(outStart, end, progress);
          opacity = 1 - t;
          translateY = reduced ? 0 : -12 * t;
        }
      }

      wrapper.style.opacity = opacity.toFixed(4);
      inner.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
      wrapper.classList.toggle('is-interactive', opacity > 0.35);

      if (opacity > bestScore) {
        bestScore = opacity;
        activeChapterIndex = index;
      }
    });

    // Fade out scroll cue as soon as user starts scrolling
    if (scrollCueEl) {
      const cueOpacity = 1 - smoothstep(0.0, 0.045, progress);
      scrollCueEl.style.opacity = cueOpacity.toFixed(3);
    }

    // Update right-side chapter dots
    dotButtons.forEach((btn, idx) => {
      const isActive = idx === activeChapterIndex && bestScore > 0.05;
      btn.classList.toggle('is-active', isActive);
      if (isActive) {
        btn.setAttribute('aria-current', 'step');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    // Dim chapter dots smoothly once user scrolls past showcase into Specs
    const rect = showcaseEl.getBoundingClientRect();
    const pastShowcase = rect.bottom < window.innerHeight * 0.65;
    chapterDotsEl.classList.toggle('is-dimmed', pastShowcase);

    // Highlight active primary nav link
    const navLinks = document.querySelectorAll('#primary-nav-list a');
    navLinks.forEach((a) => {
      const href = a.getAttribute('href');
      if (href === '#specs') {
        a.classList.toggle('is-active', pastShowcase);
      } else {
        const target = parseFloat(a.dataset.navProgress || '0');
        const isCurrent =
          !pastShowcase &&
          ((target === 0 && progress < 0.205) ||
            (target > 0.2 && target < 0.5 && progress >= 0.205 && progress < 0.455) ||
            (target >= 0.5 && progress >= 0.455));
        a.classList.toggle('is-active', isCurrent);
      }
    });
  }

  // Cinematic dissolve of <canvas> across the final 86% -> 100% of showcase scroll
  function updateCanvasExit(progress) {
    if (!canvasWrapEl) return;
    const exitT = smoothstep(0.86, 1.0, progress);
    const opacity = 1 - exitT;
    const scale = prefersReducedMotion.matches ? 1 : 1 - 0.05 * exitT;
    canvasWrapEl.style.opacity = opacity.toFixed(4);
    canvasWrapEl.style.transform = `scale(${scale.toFixed(4)})`;
  }

  function tick() {
    rafId = null;

    if (prefersReducedMotion.matches) {
      currentFrame = targetFrame;
    } else {
      currentFrame += (targetFrame - currentFrame) * CONFIG.scroll.lerp;
      if (Math.abs(targetFrame - currentFrame) < 0.002) {
        currentFrame = targetFrame;
      }
    }

    const frameIndex = Math.round(currentFrame);
    if (frameIndex !== lastDrawnFrame || forceRedraw) {
      drawFrame(frameIndex);
    }

    const smoothProgress = currentFrame / Math.max(totalFrames - 1, 1);
    updateStoryOverlays(smoothProgress);
    updateCanvasExit(smoothProgress);

    if (currentFrame !== targetFrame || forceRedraw) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function scheduleTick() {
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function onScroll() {
    const progress = getShowcaseProgress();
    targetFrame = progress * (totalFrames - 1);
    scheduleTick();
  }

  // Fallback for browsers without CSS scroll-driven animations on the 2px progress bar
  function initScrollProgressFallback() {
    if (!scrollProgressEl) return;
    if (window.CSS?.supports?.('animation-timeline', 'scroll()')) return;

    const updateBar = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? clamp(window.scrollY / scrollable, 0, 1) : 0;
      scrollProgressEl.style.transform = `scaleX(${pct})`;
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    window.addEventListener('resize', updateBar, { passive: true });
    updateBar();
  }

  // --------------------------------------------------------------------------
  // 6. Accessible Native <dialog> Controller (Modern Web Guidance Compliant)
  // --------------------------------------------------------------------------
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
  }

  async function closeTopLayer(el) {
    if (!el.open) return;
    if (!supportsTopLayerExit()) {
      el.setAttribute('data-closing', '');
      const animations = el.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 600)),
        ]);
      }
      if (!el.hasAttribute('data-closing')) return;
      el.removeAttribute('data-closing');
    }
    el.close();
  }

  function initPreorderDialog() {
    if (!dialog) return;

    const form = document.getElementById('preorder-form');
    const successEl = document.getElementById('preorder-success');
    const errorEl = document.getElementById('preorder-error');
    const closeBtn = document.getElementById('dialog-close-btn');
    const doneBtn = document.getElementById('dialog-done-btn');
    const nameInput = document.getElementById('preorder-name');
    const emailInput = document.getElementById('preorder-email');
    const successDetails = document.getElementById('success-details');
    const reservationCode = document.getElementById('reservation-code');

    function resetDialogState() {
      form.hidden = false;
      successEl.hidden = true;
      errorEl.hidden = true;
      errorEl.textContent = '';
    }

    function openDialog() {
      resetDialogState();
      dialog.removeAttribute('data-closing');
      dialog.showModal();
    }

    document.querySelectorAll('[data-open-preorder]').forEach((trigger) => {
      trigger.addEventListener('click', openDialog);
    });

    closeBtn.addEventListener('click', () => closeTopLayer(dialog));
    doneBtn.addEventListener('click', () => closeTopLayer(dialog));

    // Route Esc / cancel through animated exit helper
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeTopLayer(dialog);
    });

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
      dialog.removeAttribute('data-closing');
    });

    // Light-dismiss fallback for browsers without native closedby="any" (e.g. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (event) => {
        const r = dialog.getBoundingClientRect();
        return (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          closeTopLayer(dialog);
        }
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = nameInput.value.trim();
      const email = emailInput.value.trim();

      if (!name || !email || !emailInput.checkValidity()) {
        errorEl.textContent = 'Please enter your full name and a valid email address.';
        errorEl.hidden = false;
        if (!name) nameInput.focus();
        else emailInput.focus();
        return;
      }

      const selectedFinish =
        form.querySelector('input[name="finish"]:checked')?.value ||
        CONFIG.preorderModal.finishes[0];
      const randomNum = String(Math.floor(1000 + Math.random() * 8999));

      errorEl.hidden = true;
      reservationCode.textContent = `#AX1-${randomNum}`;
      successDetails.textContent = `Thank you, ${name}. Your ${CONFIG.productName} (${selectedFinish}) demo reservation is logged for ${email}. No card was charged.`;
      form.hidden = true;
      successEl.hidden = false;
      doneBtn.focus();
    });
  }

  // Fallback reveal on scroll for Specs header in browsers without native CSS view-timeline
  function initSpecsRevealFallback() {
    const specsHeader = document.querySelector('.specs-section .section-header');
    if (!specsHeader) return;
    if (
      window.CSS?.supports?.('(animation-timeline: view()) and (animation-range: entry)') ||
      prefersReducedMotion.matches
    ) {
      return;
    }

    specsHeader.classList.add('reveal-fallback');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            specsHeader.classList.add('is-revealed');
            observer.unobserve(specsHeader);
          }
        });
      },
      { threshold: 0.2 }
    );
    observer.observe(specsHeader);
  }

  // --------------------------------------------------------------------------
  // 7. Boot
  // --------------------------------------------------------------------------
  function init() {
    hydrateFromConfig();
    computeCanvasLayout();
    initScrollProgressFallback();
    initSpecsRevealFallback();
    initPreorderDialog();

    let resizeRaf = null;
    window.addEventListener(
      'resize',
      () => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          computeCanvasLayout();
          onScroll();
        });
      },
      { passive: true }
    );

    window.addEventListener('scroll', onScroll, { passive: true });

    preloadFrames().then(() => {
      computeCanvasLayout();
      const initialProgress = getShowcaseProgress();
      currentFrame = initialProgress * (totalFrames - 1);
      targetFrame = currentFrame;
      drawFrame(Math.round(currentFrame));
      updateStoryOverlays(initialProgress);
      updateCanvasExit(initialProgress);
      preloader.classList.add('is-done');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
