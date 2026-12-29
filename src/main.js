import './styles/main.css';
import { portfolioData } from './data/portfolio.js';
import { PortfolioScene } from './scene/PortfolioScene.js';

const els = {
  workRoot: document.getElementById('work-root'),
  canvas: document.getElementById('scene-canvas'),
  halftoneWipe: document.getElementById('halftone-wipe'),
  cursorGhost: document.getElementById('cursor-ghost'),

  brandHomeBtn: document.getElementById('brand-home-btn'),
  topNavLinks: document.getElementById('top-nav-links'),
  mobileCvBtn: document.getElementById('mobile-cv-btn'),
  mobileMenuBtn: document.getElementById('mobile-menu-btn'),
  mobileNavMenu: document.getElementById('mobile-nav-menu'),
  mobileNavBackdrop: document.getElementById('mobile-nav-backdrop'),
  metaThemeColor: document.getElementById('meta-theme-color'),

  panelLeft: document.getElementById('panel-left'),
  panelRight: document.getElementById('panel-right'),
  slidePanel: document.getElementById('slide-panel'),
  introPhotoTool: document.getElementById('intro-photo-tool'),
  resetLettersBtn: document.getElementById('reset-letters-btn'),

  nextCue: document.getElementById('next-cue'),
  nextCueBtn: document.getElementById('next-cue-btn'),
  scrollCue: document.getElementById('scroll-cue'),

  timelineTrack: document.getElementById('timeline-track'),
  timelineStops: document.getElementById('timeline-stops'),
  mobilePrevBtn: document.getElementById('mobile-prev-btn'),
  mobileNextBtn: document.getElementById('mobile-next-btn'),
  mobileRailStatus: document.getElementById('mobile-rail-status'),

  cvModal: document.getElementById('cv-modal'),
  cvBackdrop: document.getElementById('cv-backdrop'),
  cvScroll: document.getElementById('cv-scroll'),
  cvPrintBtn: document.getElementById('cv-print-btn'),
  cvCloseBtn: document.getElementById('cv-close-btn'),
};

const state = {
  activeIndex: 0,
  wheelLockedUntil: 0,
  isDraggingRail: false,
};

const scene = new PortfolioScene(els.canvas, {
  portraitUrl: portfolioData.profile.portraitUrl,
  animationsEnabled: true,
  preset: 'pulse',
  onDotBlast: () => scheduleBlastSfx(0),
  onBlastStop: () => stopBlastSfx(),
  onLettersChanged: (count) => {
    if (els.resetLettersBtn) {
      els.resetLettersBtn.hidden = count === 0;
    }
    if (els.introPhotoTool) {
      els.introPhotoTool.hidden = count === 0;
    }
  },
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCharSpans(text, cls, baseDelay = 0.14, step = 0.028) {
  return Array.from(text)
    .map((ch, i) => {
      const safe = ch === ' ' ? '&nbsp;' : escapeHtml(ch);
      return `<span class="${cls}" style="animation-delay:${(baseDelay + i * step).toFixed(3)}s">${safe}</span>`;
    })
    .join('');
}

function setMobileMenuOpen(open) {
  if (!els.mobileNavMenu || !els.mobileMenuBtn || !els.mobileNavBackdrop) return;
  const isOpen = Boolean(open);
  els.mobileNavMenu.hidden = !isOpen;
  els.mobileNavBackdrop.hidden = !isOpen;
  els.mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
  els.mobileMenuBtn.textContent = isOpen ? 'Close' : 'Menu';
}

function renderNavbar() {
  els.brandHomeBtn.innerHTML = Array.from(portfolioData.profile.brandName)
    .map((ch, idx) => {
      const safe = ch === ' ' ? '&nbsp;' : escapeHtml(ch);
      return `<span class="home-char" style="--i:${idx}">${safe}</span>`;
    })
    .join('');
  els.brandHomeBtn.setAttribute('aria-label', portfolioData.profile.brandName);
  els.topNavLinks.innerHTML = '';
  if (els.mobileNavMenu) els.mobileNavMenu.innerHTML = '';

  const createNavItemEl = (item, isMobile = false) => {
    if (item.action === 'open-cv') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        if (isMobile) setMobileMenuOpen(false);
        openCvModal();
      });
      return btn;
    }
    if (item.stopId) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        if (isMobile) setMobileMenuOpen(false);
        const idx = portfolioData.stops.findIndex((s) => s.id === item.stopId);
        if (idx >= 0) goToStop(idx);
      });
      return btn;
    }
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = isMobile ? `${item.label} ↗` : item.label;
    if (!item.href.startsWith('mailto:')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    if (isMobile) {
      a.addEventListener('click', () => setMobileMenuOpen(false));
    }
    return a;
  };

  portfolioData.navigation.forEach((item) => {
    els.topNavLinks.appendChild(createNavItemEl(item, false));
    if (els.mobileNavMenu) {
      els.mobileNavMenu.appendChild(createNavItemEl(item, true));
    }
  });
}

function getShortStopIdx(stop, idx, total) {
  if (idx === 0) return 'Hi';
  if (idx === total - 1) return 'Now';
  if (idx === total - 2) return 'Sk';
  return String(idx).padStart(2, '0');
}

function buildTimelineStops() {
  els.timelineStops.innerHTML = '';
  const total = portfolioData.stops.length;
  portfolioData.stops.forEach((stop, idx) => {
    const li = document.createElement('li');
    li.className = 'stop';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stopButton';
    btn.dataset.index = String(idx);
    btn.setAttribute('aria-label', `${stop.period} — ${stop.shortLabel}`);
    btn.innerHTML = `
      <span class="stopYear">${escapeHtml(stop.period)}</span>
      <span class="stopShortIdx">${escapeHtml(getShortStopIdx(stop, idx, total))}</span>
      <span class="stopName">${escapeHtml(stop.shortLabel)}</span>
    `;
    btn.addEventListener('click', () => goToStop(idx));
    li.appendChild(btn);
    els.timelineStops.appendChild(li);
  });
}

function updateRailKnob(index) {
  const buttons = els.timelineStops.querySelectorAll('.stopButton');
  const activeBtn = buttons[index];
  if (!activeBtn) return;

  const trackRect = els.timelineTrack.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const centerX = Math.max(
    6,
    Math.min(trackRect.width - 6, btnRect.left - trackRect.left + btnRect.width / 2)
  );
  els.timelineTrack.style.setProperty('--x', `${centerX.toFixed(2)}px`);

  buttons.forEach((btn, idx) => {
    btn.dataset.on = String(idx === index);
  });
  els.timelineTrack.setAttribute('aria-valuenow', String(index));
}

function bindRailScrubber() {
  const getIndexFromClientX = (clientX) => {
    const rect = els.timelineTrack.getBoundingClientRect();
    const rel = Math.max(0, Math.min(rect.width, clientX - rect.left));
    els.timelineTrack.style.setProperty('--x', `${rel.toFixed(2)}px`);
    const maxIdx = portfolioData.stops.length - 1;
    return Math.round((rel / Math.max(1, rect.width)) * maxIdx);
  };

  els.timelineTrack.addEventListener('pointerdown', (e) => {
    state.isDraggingRail = true;
    els.timelineTrack.dataset.drag = 'true';
    els.timelineTrack.setPointerCapture(e.pointerId);
    const idx = getIndexFromClientX(e.clientX);
    if (idx !== state.activeIndex) goToStop(idx, false);
  });

  els.timelineTrack.addEventListener('pointermove', (e) => {
    if (!state.isDraggingRail) return;
    const idx = getIndexFromClientX(e.clientX);
    if (idx !== state.activeIndex) goToStop(idx, false);
  });

  const endDrag = () => {
    if (!state.isDraggingRail) return;
    state.isDraggingRail = false;
    delete els.timelineTrack.dataset.drag;
    updateRailKnob(state.activeIndex);
  };

  els.timelineTrack.addEventListener('pointerup', endDrag);
  els.timelineTrack.addEventListener('pointercancel', endDrag);

  els.timelineTrack.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      goToStop(state.activeIndex + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      goToStop(state.activeIndex - 1);
    }
  });
}

/* ==================== HALFTONE DOT WIPE & CIPHER TEXT DECODE ==================== */
let wipeRaf = null;

function playHalftoneWipe(direction = 'forward', targetTheme = 'dark') {
  const canvas = els.halftoneWipe;
  if (!canvas) return;
  if (wipeRaf) cancelAnimationFrame(wipeRaf);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const dotColor = targetTheme === 'light' ? '#0c0c0d' : '#f3f3f0';
  const cell = w < 600 ? 22 : 30;
  const maxR = cell * 0.72;
  const cols = Math.ceil(w / cell) + 1;
  const rows = Math.ceil(h / cell) + 1;
  const duration = 380;
  const start = performance.now();
  const isFwd = direction === 'forward';

  const frame = (now) => {
    const p = Math.min(1, (now - start) / duration);
    ctx.clearRect(0, 0, w, h);

    // Sweeping front from -0.35 to 1.35 across normalized X
    const waveCenter = isFwd ? -0.3 + p * 1.6 : 1.3 - p * 1.6;
    ctx.fillStyle = dotColor;

    for (let r = 0; r < rows; r++) {
      const cy = r * cell + cell * 0.5;
      for (let c = 0; c < cols; c++) {
        const cx = c * cell + cell * 0.5;
        const nx = cx / Math.max(1, w);
        const dist = Math.abs(nx - waveCenter);
        // Bell-curve dot size peaking at the sweeping wave front
        const strength = Math.max(0, 1 - dist / 0.34);
        if (strength <= 0.02) continue;
        const rad = Math.pow(strength, 1.15) * maxR;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (p < 1) {
      wipeRaf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, w, h);
      wipeRaf = null;
    }
  };

  wipeRaf = requestAnimationFrame(frame);
}

const CIPHER_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+-/<>*';

function scrambleDecode(el, finalText, duration = 280, delay = 40) {
  if (!el) return;
  const chars = Array.from(finalText);
  const start = performance.now() + delay;

  const tick = (now) => {
    if (now < start) {
      el.textContent = chars
        .map((c) => (c === ' ' ? ' ' : CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)]))
        .join('');
      requestAnimationFrame(tick);
      return;
    }
    const progress = Math.min(1, (now - start) / duration);
    const lockedCount = Math.floor(progress * chars.length);
    el.textContent = chars
      .map((c, idx) => {
        if (c === ' ') return ' ';
        if (idx < lockedCount) return c;
        return CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)];
      })
      .join('');

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = finalText;
    }
  };

  requestAnimationFrame(tick);
}

function updateMobileRailBar(index, stop) {
  const total = portfolioData.stops.length;
  if (els.mobileRailStatus) {
    const num = String(index + 1).padStart(2, '0');
    const tot = String(total).padStart(2, '0');
    els.mobileRailStatus.textContent = `${num}/${tot} · ${stop.shortLabel}`;
  }
  if (els.mobilePrevBtn) {
    els.mobilePrevBtn.disabled = index <= 0;
  }
  if (els.mobileNextBtn) {
    els.mobileNextBtn.textContent = index >= total - 1 ? 'Start ↺' : 'Next ›';
  }
}

function goToStop(index, snapKnob = true) {
  const maxIdx = portfolioData.stops.length - 1;
  const nextIndex = Math.max(0, Math.min(maxIdx, index));
  const prevIndex = state.activeIndex;
  const dir = nextIndex >= prevIndex ? 'forward' : 'backward';
  state.activeIndex = nextIndex;
  const stop = portfolioData.stops[nextIndex];
  const theme = stop.theme || 'dark';

  els.workRoot.dataset.theme = theme;
  if (els.metaThemeColor) {
    els.metaThemeColor.setAttribute('content', theme === 'light' ? '#f0f0ec' : '#0c0c0d');
  }
  setMobileMenuOpen(false);

  // Play halftone dot wipe + transition sound when moving between slides
  if (nextIndex !== prevIndex) {
    playHalftoneWipe(dir, theme);
    playTransitionSfx();
  }

  // Trigger directional rotating entrance on slide panels & words
  els.slidePanel.dataset.dir = '';
  void els.slidePanel.offsetWidth;
  els.slidePanel.dataset.dir = dir;
  els.slidePanel.scrollTop = 0;

  scene.setStop(stop, nextIndex);
  renderStopPanel(stop);
  updateMobileRailBar(nextIndex, stop);

  els.scrollCue.hidden = nextIndex !== 0;
  els.introPhotoTool.hidden = true;
  if (els.resetLettersBtn) els.resetLettersBtn.hidden = true;

  if (stop.nextText) {
    els.nextCue.hidden = false;
    els.nextCueBtn.textContent = stop.nextText;
  } else {
    els.nextCue.hidden = true;
  }

  if (snapKnob) {
    updateRailKnob(nextIndex);
  } else {
    const buttons = els.timelineStops.querySelectorAll('.stopButton');
    buttons.forEach((b, idx) => {
      b.dataset.on = String(idx === nextIndex);
    });
  }
}

function renderStopPanel(stop) {
  els.panelLeft.innerHTML = '';
  els.panelRight.innerHTML = '';

  if (stop.type === 'intro') {
    const { profile } = portfolioData;
    const parts = profile.headline.split('\n');
    const line1 = parts[0] || profile.headline;
    const line2 = parts[1] || '';

    els.panelLeft.innerHTML = `
      <h1 class="lead">
        ${escapeHtml(line1)}${line2 ? `<br><span class="keep">${escapeHtml(line2)}</span>` : ''}
      </h1>
      <p class="note">${escapeHtml(profile.bio)}</p>
      <div class="begin">
        <button class="start" id="hero-start-btn" type="button">
          <span>${escapeHtml(profile.ctaLabel)}</span>
          <span class="nudge" aria-hidden="true">↓</span>
        </button>
        <button class="cv-inline-btn" id="hero-cv-btn" type="button">View CV</button>
        <span class="begin-hint">or scroll down</span>
      </div>
    `;

    document.getElementById('hero-start-btn')?.addEventListener('click', () => goToStop(1));
    document.getElementById('hero-cv-btn')?.addEventListener('click', openCvModal);
    return;
  }

  if (stop.type === 'skills') {
    const leftGroups = portfolioData.skillsGroups.slice(0, 2);
    const rightGroups = portfolioData.skillsGroups.slice(2);

    els.panelLeft.innerHTML = `
      <h2 class="years">${buildCharSpans('Skills', 'years-char', 0.1, 0.035)}</h2>
      <p class="role rise" style="animation-delay:0.2s">Technologies across my GitHub projects</p>
      <div class="rise" style="animation-delay:0.28s;margin-top:18px;">
        ${leftGroups
          .map(
            (g) => `
          <div class="skillGroup">
            <h3 class="skillTitle">${escapeHtml(g.category)}</h3>
            <div class="stackChips">
              ${g.items.map((item) => `<span class="stackChip">${escapeHtml(item)}</span>`).join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    els.panelRight.innerHTML = `
      <div class="rise" style="animation-delay:0.28s;">
        ${rightGroups
          .map(
            (g) => `
          <div class="skillGroup">
            <h3 class="skillTitle">${escapeHtml(g.category)}</h3>
            <div class="stackChips">
              ${g.items.map((item) => `<span class="stackChip">${escapeHtml(item)}</span>`).join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    scrambleDecode(els.panelLeft.querySelector('.role'), 'Technologies across my GitHub projects', 280, 40);
    els.panelLeft.querySelectorAll('.skillTitle').forEach((t, i) => scrambleDecode(t, t.textContent, 240, 40 + i * 35));
    els.panelRight.querySelectorAll('.skillTitle').forEach((t, i) => scrambleDecode(t, t.textContent, 240, 40 + i * 35));
    return;
  }

  if (stop.type === 'contact') {
    const { profile } = portfolioData;
    els.panelLeft.innerHTML = `
      <h2 class="years">${buildCharSpans('Contact', 'years-char', 0.1, 0.035)}</h2>
      <p class="role rise" style="animation-delay:0.2s">AIML Engineer · ${escapeHtml(profile.college)}</p>
      <p class="about rise" style="animation-delay:0.28s">Connect via GitHub, LinkedIn, or Email.</p>
      <div class="contactActions rise" style="animation-delay:0.36s">
        <a
          class="repoAction"
          href="${escapeHtml(profile.githubUrl)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>GitHub</span>
          <span aria-hidden="true">↗</span>
        </a>
        <a
          class="repoAction"
          href="${escapeHtml(profile.linkedinUrl)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>LinkedIn</span>
          <span aria-hidden="true">↗</span>
        </a>
        <a
          class="repoAction"
          href="mailto:${escapeHtml(profile.email)}"
        >
          <span>${escapeHtml(profile.email)}</span>
          <span aria-hidden="true">↗</span>
        </a>
        <button class="repoAction" id="contact-cv-btn" type="button">
          <span>View CV</span>
        </button>
      </div>
    `;
    document.getElementById('contact-cv-btn')?.addEventListener('click', openCvModal);
    scrambleDecode(els.panelLeft.querySelector('.role'), `AIML Engineer · ${profile.college}`, 280, 40);
    return;
  }

  // Project Stop (1..7)
  els.panelLeft.innerHTML = `
    <h2 class="years">${buildCharSpans(stop.shortLabel, 'years-char', 0.04, 0.015)}</h2>
    <p class="role rise" style="animation-delay:0.08s">${escapeHtml(stop.role)}</p>
    <p class="about rise" style="animation-delay:0.12s">${escapeHtml(stop.about)}</p>
    <p class="work rise" style="animation-delay:0.16s">${escapeHtml(stop.brief)}</p>
    <a
      class="repoAction rise"
      style="animation-delay:0.20s"
      href="${escapeHtml(stop.repoUrl)}"
      target="_blank"
      rel="noopener noreferrer"
    >
      <span>GitHub · ${escapeHtml(stop.repoName)}</span>
      <span aria-hidden="true">↗</span>
    </a>
  `;

  els.panelRight.innerHTML = `
    <h3 class="label rise" style="animation-delay:0.08s">What it does</h3>
    <ul class="did rise" style="animation-delay:0.12s">
      ${stop.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
    </ul>
    <h3 class="label rise" style="animation-delay:0.16s">Tech stack</h3>
    <div class="stackChips rise" style="animation-delay:0.20s">
      ${stop.stackList.map((tech) => `<span class="stackChip">${escapeHtml(tech)}</span>`).join('')}
    </div>
  `;

  scrambleDecode(els.panelLeft.querySelector('.role'), stop.role, 280, 40);
  els.panelRight.querySelectorAll('.label').forEach((lbl, i) => {
    scrambleDecode(lbl, lbl.textContent, 240, 50 + i * 45);
  });
}

function openCvModal() {
  const { cv } = portfolioData;
  els.cvScroll.innerHTML = `
    <header class="cv-header">
      <h1 class="cv-name" id="cv-name">${escapeHtml(cv.name)}</h1>
      <p class="cv-contact-line">
        ${escapeHtml(cv.location)} ·
        <a href="mailto:${escapeHtml(cv.email)}">${escapeHtml(cv.email)}</a> ·
        ${escapeHtml(cv.phone)}<br />
        <a href="${escapeHtml(cv.linkedinUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cv.linkedinLabel)}</a> ·
        <a href="${escapeHtml(cv.githubUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cv.githubLabel)}</a>
      </p>
    </header>

    <section class="cv-section">
      <h2 class="cv-section-title">Professional Summary</h2>
      <p class="cv-summary">${escapeHtml(cv.summary)}</p>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Technical Skills</h2>
      <ul class="cv-skills-list">
        ${cv.technicalSkills
          .map(([k, v]) => `<li><strong>${escapeHtml(k)}:</strong> <span>${escapeHtml(v)}</span></li>`)
          .join('')}
      </ul>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Projects</h2>
      ${cv.projects
        .map(
          (p) => `
        <div class="cv-entry">
          <div class="cv-entry-head">
            <h3 class="cv-entry-title">${escapeHtml(p.title)}</h3>
          </div>
          <a class="cv-entry-link" href="${escapeHtml(p.linkUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.linkLabel)} ↗</a>
          <ul class="cv-bullets">
            ${p.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
          </ul>
        </div>
      `
        )
        .join('')}
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Experience</h2>
      ${cv.experience
        .map(
          (e) => `
        <div class="cv-entry">
          <h3 class="cv-entry-title">${escapeHtml(e.title)}</h3>
          <ul class="cv-bullets"><li>${escapeHtml(e.bullet)}</li></ul>
        </div>
      `
        )
        .join('')}
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Education</h2>
      ${cv.education
        .map(
          (ed) => `
        <div class="cv-entry">
          <div class="cv-entry-head">
            <h3 class="cv-entry-title">${escapeHtml(ed.school)}</h3>
            <span class="cv-entry-meta">${escapeHtml(ed.dates)}</span>
          </div>
          <p class="cv-summary" style="margin-top:3px;">${escapeHtml(ed.detail)}</p>
        </div>
      `
        )
        .join('')}
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Certifications</h2>
      <ul class="cv-bullets">
        ${cv.certifications.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
      </ul>
    </section>
  `;

  els.cvScroll.scrollTop = 0;
  els.cvModal.hidden = false;
  els.cvModal.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => {
    els.cvModal.dataset.open = 'true';
  });
}

function closeCvModal() {
  if (els.cvModal.hidden) return;
  delete els.cvModal.dataset.open;
  els.cvModal.setAttribute('aria-hidden', 'true');
  setTimeout(() => {
    if (!els.cvModal.dataset.open) {
      els.cvModal.hidden = true;
    }
  }, 260);
}

function bindEvents() {
  els.brandHomeBtn.addEventListener('click', () => goToStop(0));
  els.brandHomeBtn.addEventListener('mouseenter', () => scene.setNameHovered(true));
  els.brandHomeBtn.addEventListener('mouseleave', () => scene.setNameHovered(false));
  els.brandHomeBtn.addEventListener('focus', () => scene.setNameHovered(true));
  els.brandHomeBtn.addEventListener('blur', () => scene.setNameHovered(false));
  els.cvBackdrop.addEventListener('click', closeCvModal);
  els.cvCloseBtn.addEventListener('click', closeCvModal);
  els.cvPrintBtn.addEventListener('click', () => window.print());

  els.nextCueBtn.addEventListener('click', () => {
    if (state.activeIndex >= portfolioData.stops.length - 1) {
      goToStop(0);
    } else {
      goToStop(state.activeIndex + 1);
    }
  });

  els.resetLettersBtn?.addEventListener('click', () => {
    scene.resetDroppedLetters();
  });

  els.mobileCvBtn?.addEventListener('click', () => {
    setMobileMenuOpen(false);
    openCvModal();
  });

  els.mobileMenuBtn?.addEventListener('click', () => {
    const isOpen = els.mobileMenuBtn.getAttribute('aria-expanded') === 'true';
    setMobileMenuOpen(!isOpen);
  });

  els.mobileNavBackdrop?.addEventListener('click', () => {
    setMobileMenuOpen(false);
  });

  els.mobilePrevBtn?.addEventListener('click', () => {
    goToStop(state.activeIndex - 1);
  });

  els.mobileNextBtn?.addEventListener('click', () => {
    if (state.activeIndex >= portfolioData.stops.length - 1) {
      goToStop(0);
    } else {
      goToStop(state.activeIndex + 1);
    }
  });

  // Touch swipe navigation on the info panel (horizontal swipe always works; vertical swipe when panel isn't scrollable)
  let touchStartX = 0;
  let touchStartY = 0;
  let touchTracking = false;

  els.slidePanel.addEventListener(
    'touchstart',
    (e) => {
      if (!els.cvModal.hidden || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchTracking = true;
    },
    { passive: true }
  );

  els.slidePanel.addEventListener(
    'touchend',
    (e) => {
      if (!touchTracking || e.changedTouches.length === 0) return;
      touchTracking = false;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absX > 52 && absX > absY * 1.35) {
        goToStop(dx < 0 ? state.activeIndex + 1 : state.activeIndex - 1);
        return;
      }

      const panelScrollable = els.slidePanel.scrollHeight > els.slidePanel.clientHeight + 4;
      if (!panelScrollable && absY > 56 && absY > absX * 1.35) {
        goToStop(dy < 0 ? state.activeIndex + 1 : state.activeIndex - 1);
      }
    },
    { passive: true }
  );

  els.canvas.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') {
      els.cursorGhost.classList.add('is-visible');
    }
  });
  els.canvas.addEventListener('pointerleave', () => {
    els.cursorGhost.classList.remove('is-visible');
  });
  els.canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    els.cursorGhost.style.left = `${e.clientX}px`;
    els.cursorGhost.style.top = `${e.clientY}px`;
  });
  els.canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') {
      els.cursorGhost.classList.add('is-down');
    }
  });
  window.addEventListener('pointerup', () => els.cursorGhost.classList.remove('is-down'));
  window.addEventListener('pointercancel', () => els.cursorGhost.classList.remove('is-down'));

  window.addEventListener(
    'wheel',
    (e) => {
      if (!els.cvModal.hidden) return;
      const now = performance.now();
      if (now < state.wheelLockedUntil || Math.abs(e.deltaY) < 10) return;
      state.wheelLockedUntil = now + 220;
      goToStop(e.deltaY > 0 ? state.activeIndex + 1 : state.activeIndex - 1);
    },
    { passive: true }
  );

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.mobileNavMenu && !els.mobileNavMenu.hidden) {
      setMobileMenuOpen(false);
      return;
    }
    if (!els.cvModal.hidden) {
      if (e.key === 'Escape') closeCvModal();
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      goToStop(state.activeIndex + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      goToStop(state.activeIndex - 1);
    } else if (e.key === 'Home') {
      goToStop(0);
    } else if (e.key === 'End') {
      goToStop(portfolioData.stops.length - 1);
    }
  });

  window.addEventListener('resize', () => {
    updateRailKnob(state.activeIndex);
  });
}

let playTransitionSfx = () => {};
let scheduleBlastSfx = () => {};
let stopBlastSfx = () => {};

function initTransitionSfx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = AudioCtx ? new AudioCtx() : null;
  let transitionBuffer = null;
  let blastBuffer = null;
  let activeBlastSrc = null;
  let pendingBlast = false;
  let pendingBlastTimer = null;

  const fallbackAudio = new Audio('/transition-sfx.mp3');
  fallbackAudio.preload = 'auto';
  fallbackAudio.volume = 0.55;

  const fallbackBlastAudio = new Audio('/blast-sfx.mp3');
  fallbackBlastAudio.preload = 'auto';
  fallbackBlastAudio.volume = 0.62;

  const fetchBuffer = (url, assign) => {
    if (!ctx) return;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab && ctx ? ctx.decodeAudioData(ab) : null))
      .then((decoded) => {
        assign(decoded);
      })
      .catch(() => {});
  };

  fetchBuffer('/transition-sfx.mp3', (b) => {
    transitionBuffer = b;
    if (pendingBlast && b && blastBuffer) {
      pendingBlast = false;
      scheduleBlastSfx(scene.blastElapsed);
    }
  });
  fetchBuffer('/blast-sfx.mp3', (b) => {
    blastBuffer = b;
    if (pendingBlast && b && scene.blastActive && state.activeIndex === 0) {
      pendingBlast = false;
      scheduleBlastSfx(scene.blastElapsed);
    }
  });

  stopBlastSfx = () => {
    pendingBlast = false;
    if (pendingBlastTimer) {
      clearTimeout(pendingBlastTimer);
      pendingBlastTimer = null;
    }
    if (activeBlastSrc) {
      try {
        activeBlastSrc.stop();
      } catch {
        // Ignore already stopped source
      }
      activeBlastSrc = null;
    }
    fallbackBlastAudio.pause();
    fallbackBlastAudio.currentTime = 0;
  };

  scheduleBlastSfx = (elapsedSec = 0) => {
    stopBlastSfx();
    if (!scene.blastActive || state.activeIndex !== 0) return;
    if (elapsedSec >= 2.8) return;

    const BLAST_START = 0.95;
    if (ctx && blastBuffer && ctx.state === 'running') {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0.62;
      src.buffer = blastBuffer;
      src.connect(gain);
      gain.connect(ctx.destination);

      if (elapsedSec < BLAST_START) {
        src.start(ctx.currentTime + (BLAST_START - elapsedSec), 0);
      } else {
        src.start(0, elapsedSec - BLAST_START);
      }
      activeBlastSrc = src;
      src.onended = () => {
        if (activeBlastSrc === src) activeBlastSrc = null;
      };
      return;
    }

    if (ctx && ctx.state === 'running' && !blastBuffer) {
      pendingBlast = true;
      return;
    }

    const delayMs = Math.max(0, (BLAST_START - elapsedSec) * 1000);
    const playFallback = () => {
      if (!scene.blastActive || state.activeIndex !== 0) return;
      try {
        fallbackBlastAudio.currentTime = Math.max(0, scene.blastElapsed - BLAST_START);
      } catch {
        // Ignore seek error before load
      }
      const p = fallbackBlastAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };

    if (delayMs > 0) {
      pendingBlastTimer = setTimeout(playFallback, delayMs);
    } else {
      playFallback();
    }
  };

  const unlockCtx = () => {
    if (ctx && ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (scene.blastActive && state.activeIndex === 0 && !activeBlastSrc) {
            scheduleBlastSfx(scene.blastElapsed);
          }
        })
        .catch(() => {});
    } else if (scene.blastActive && state.activeIndex === 0 && !activeBlastSrc) {
      scheduleBlastSfx(scene.blastElapsed);
    }
  };

  ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'].forEach((evt) =>
    window.addEventListener(evt, unlockCtx, { passive: true, capture: true })
  );

  playTransitionSfx = () => {
    if (ctx && transitionBuffer && ctx.state === 'running') {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0.55;
      src.buffer = transitionBuffer;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return;
    }

    unlockCtx();
    const sfx = fallbackAudio.cloneNode();
    sfx.volume = 0.55;
    const p = sfx.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  };
}

function initBackgroundAudio() {
  const audio = new Audio('/ambient-bg.mp3');
  audio.loop = true;
  audio.volume = 0.55;
  audio.preload = 'auto';

  const unlockEvents = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'];

  const cleanup = () => {
    unlockEvents.forEach((evt) => window.removeEventListener(evt, tryPlay, true));
  };

  const tryPlay = () => {
    if (audio.currentTime > 0 && !audio.paused) return;
    if (audio.currentTime < 1.35) {
      try {
        audio.currentTime = 1.4;
      } catch {
        // Ignore seek before metadata loads
      }
    }
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        cleanup();
      }).catch(() => {});
    }
  };

  tryPlay();
  unlockEvents.forEach((evt) =>
    window.addEventListener(evt, tryPlay, { passive: true, capture: true })
  );
}

renderNavbar();
buildTimelineStops();
bindRailScrubber();
bindEvents();
initTransitionSfx();
initBackgroundAudio();
goToStop(0);
