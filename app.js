/* ==========================================================================
   INTERACTIVE CANVAS FRAME ENGINE & PORTFOLIO LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initFrameSequenceCanvas();
  initScrollAnimations();
  initProjectModals();
  initContactActions();
});

/* --------------------------------------------------------------------------
   NAVBAR & SCROLL BEHAVIOR
   -------------------------------------------------------------------------- */
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  // Mobile menu toggle
  const menuToggle = document.querySelector('.mobile-menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      if (navLinks.style.display === 'flex') {
        navLinks.style.display = 'none';
      } else {
        navLinks.style.display = 'flex';
        navLinks.style.flexDirection = 'column';
        navLinks.style.position = 'absolute';
        navLinks.style.top = '100%';
        navLinks.style.left = '0';
        navLinks.style.width = '100%';
        navLinks.style.background = '#12141d';
        navLinks.style.padding = '20px';
        navLinks.style.borderBottom = '1px solid rgba(255,255,255,0.1)';
      }
    });
  }
}

/* --------------------------------------------------------------------------
   240-FRAME CANVAS ANIMATION ENGINE
   -------------------------------------------------------------------------- */
function initFrameSequenceCanvas() {
  const heroCanvas = document.getElementById('hero-canvas');
  const bgCanvas = document.getElementById('bg-canvas');
  
  const heroCtx = heroCanvas ? heroCanvas.getContext('2d') : null;
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  
  const TOTAL_FRAMES = 240;
  const frames = [];
  let loadedCount = 0;
  let currentFrameIndex = 1;
  let isPlaying = false;
  let animFrameReq = null;

  const scrubSlider = document.getElementById('scrub-slider');
  const frameIndicator = document.getElementById('frame-indicator');
  const playPauseBtn = document.getElementById('play-pause-btn');

  // Handle canvas scaling & sizing for both hero and background canvases
  function resizeCanvases() {
    if (bgCanvas) {
      bgCanvas.width = window.innerWidth * window.devicePixelRatio;
      bgCanvas.height = window.innerHeight * window.devicePixelRatio;
    }
    if (heroCanvas) {
      const rect = heroCanvas.getBoundingClientRect();
      heroCanvas.width = rect.width * window.devicePixelRatio;
      heroCanvas.height = rect.height * window.devicePixelRatio;
    }
    renderFrame(currentFrameIndex);
  }
  
  window.addEventListener('resize', resizeCanvases);
  
  // Format frame filename
  function getFramePath(index) {
    const padded = String(index).padStart(4, '0');
    return `frames/frame_${padded}.jpg`;
  }

  // Draw image on canvas with object-fit cover fitting
  function drawCoverImage(ctx, canvas, img, alignRatioX = 0.85) {
    if (!ctx || !canvas || !img || !img.complete) return;
    
    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    if (!imgW || !imgH || !canvas.width || !canvas.height) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const hRatio = canvas.width / imgW;
    const vRatio = canvas.height / imgH;
    const ratio = Math.max(hRatio, vRatio);

    const renderW = imgW * ratio;
    const renderH = imgH * ratio;

    const centerShift_x = (canvas.width - renderW) * alignRatioX;
    const centerShift_y = (canvas.height - renderH) / 2;

    ctx.drawImage(
      img,
      0, 0, imgW, imgH,
      centerShift_x, centerShift_y, renderW, renderH
    );
  }

  // Draw specific frame onto both background and hero canvases
  function renderFrame(index) {
    const clampedIndex = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(index)));
    const img = frames[clampedIndex - 1];
    
    if (!img || !img.complete) return;

    if (bgCtx && bgCanvas) {
      const isMobile = window.innerWidth <= 768;
      const alignX = isMobile ? 0.5 : 0.85; // Align man cleanly on right side
      drawCoverImage(bgCtx, bgCanvas, img, alignX);
    }
    if (heroCtx && heroCanvas) {
      drawCoverImage(heroCtx, heroCanvas, img, 0.5);
    }

    // Update controls UI
    if (scrubSlider && scrubSlider !== document.activeElement) {
      scrubSlider.value = clampedIndex;
    }
    if (frameIndicator) {
      frameIndicator.textContent = `${clampedIndex} / ${TOTAL_FRAMES}`;
    }
  }

  // Initial canvas sizing
  resizeCanvases();

  // Preload all 240 frame images
  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    const img = new Image();
    img.src = getFramePath(i);
    img.onload = () => {
      loadedCount++;
      if (i === 1 || currentFrameIndex === i) {
        renderFrame(currentFrameIndex);
      }
    };
    img.onerror = () => {
      console.warn(`Failed to load frame: ${getFramePath(i)}`);
    };
    frames.push(img);
  }

  // Page-Wide Scroll Sync Scrubbing (animates background & hero frames as user scrolls page)
  window.addEventListener('scroll', () => {
    if (isPlaying) return; // Don't override manual auto-playback
    
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) return;
    
    const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    const targetFrame = Math.floor(progress * (TOTAL_FRAMES - 1)) + 1;
    
    if (targetFrame !== currentFrameIndex) {
      currentFrameIndex = targetFrame;
      renderFrame(currentFrameIndex);
    }
  });

  // Slider Control
  if (scrubSlider) {
    scrubSlider.addEventListener('input', (e) => {
      pausePlayback();
      currentFrameIndex = parseInt(e.target.value, 10);
      renderFrame(currentFrameIndex);
    });
  }

  // Auto Playback Control
  function startPlayback() {
    isPlaying = true;
    if (playPauseBtn) playPauseBtn.innerHTML = '❚❚';
    
    let lastTime = performance.now();
    const fpsInterval = 1000 / 24; // 24 FPS target

    function loop(now) {
      if (!isPlaying) return;
      
      const elapsed = now - lastTime;
      if (elapsed > fpsInterval) {
        lastTime = now - (elapsed % fpsInterval);
        currentFrameIndex = (currentFrameIndex % TOTAL_FRAMES) + 1;
        renderFrame(currentFrameIndex);
      }
      animFrameReq = requestAnimationFrame(loop);
    }
    
    animFrameReq = requestAnimationFrame(loop);
  }

  function pausePlayback() {
    isPlaying = false;
    if (playPauseBtn) playPauseBtn.innerHTML = '▶';
    if (animFrameReq) cancelAnimationFrame(animFrameReq);
  }

  if (playPauseBtn) {
    playPauseBtn.addEventListener('click', () => {
      if (isPlaying) {
        pausePlayback();
      } else {
        startPlayback();
      }
    });
  }

  // Initial setup render
  setTimeout(resizeCanvases, 100);
}

/* --------------------------------------------------------------------------
   INTERACTIVE METRICS & SCROLL REVEALS
   -------------------------------------------------------------------------- */
function initScrollAnimations() {
  // Metric counter animation
  const metricNumbers = document.querySelectorAll('.metric-number');
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const target = entry.target;
        const finalValue = parseInt(target.getAttribute('data-target'), 10);
        if (!finalValue) return;

        let startValue = 0;
        const duration = 1500; // ms
        const startTime = performance.now();

        function updateCounter(currentTime) {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          // Ease out expo formula
          const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
          const currentCount = Math.floor(easeProgress * finalValue);

          target.textContent = currentCount + '+';

          if (progress < 1) {
            requestAnimationFrame(updateCounter);
          } else {
            target.textContent = finalValue + '+';
          }
        }

        requestAnimationFrame(updateCounter);
        observer.unobserve(target);
      }
    });
  }, { threshold: 0.5 });

  metricNumbers.forEach(el => observer.observe(el));
}

/* --------------------------------------------------------------------------
   PROJECT MODALS
   -------------------------------------------------------------------------- */
function initProjectModals() {
  const modal = document.getElementById('project-modal');
  const closeBtn = document.querySelector('.modal-close-btn');
  const workCards = document.querySelectorAll('.work-card');

  const modalTitle = document.getElementById('modal-title');
  const modalCategory = document.getElementById('modal-category');
  const modalDesc = document.getElementById('modal-desc');

  const projectDetails = {
    '1': {
      title: 'Finance Dashboard',
      category: 'UI/UX Design • Web Application',
      desc: 'An enterprise-grade financial analytics platform featuring real-time telemetry, portfolio breakdown charts, and seamless wire transactions. Designed with a dark high-density data UI system.'
    },
    '2': {
      title: 'Elevate Your Brand',
      category: 'Website Design • Branding',
      desc: 'Comprehensive visual identity and dynamic WebGL product showcase for a high-end digital agency. Features 3D dynamic mesh interactions and micro-animations.'
    },
    '3': {
      title: 'Wellness Companion',
      category: 'Mobile App Design • Health & Lifestyle',
      desc: 'A futuristic wellness tracker mobile application built around habit psychology, sleep cycles, and daily AI-driven mindfulness insights.'
    }
  };

  workCards.forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-project');
      const data = projectDetails[id];
      if (data && modal) {
        modalTitle.textContent = data.title;
        modalCategory.textContent = data.category;
        modalDesc.textContent = data.desc;
        modal.classList.add('active');
      }
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      modal.classList.remove('active');
    });
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('active');
    });
  }
}

/* --------------------------------------------------------------------------
   CONTACT ACTIONS & TOAST MESSAGES
   -------------------------------------------------------------------------- */
function initContactActions() {
  const copyBtn = document.getElementById('copy-email-btn');
  const toast = document.getElementById('toast-msg');

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const email = 'mehedi612111@gmail.com';
      navigator.clipboard.writeText(email).then(() => {
        showToast('Email copied to clipboard!');
      }).catch(() => {
        showToast('Contact email: mehedi612111@gmail.com');
      });
    });
  }
  
  // Expose toast helper globally
  window.showToast = showToast;
}

/* --------------------------------------------------------------------------
   DYNAMIC ADD & REMOVE CONTROLLER
   -------------------------------------------------------------------------- */
function initDynamicAddRemove() {
  const workGrid = document.querySelector('.work-grid');
  const toolsGrid = document.querySelector('.tools-grid');

  const openAddProjBtn = document.getElementById('open-add-project-btn');
  const openAddToolBtn = document.getElementById('open-add-tool-btn');

  const addProjModal = document.getElementById('add-project-modal');
  const addToolModal = document.getElementById('add-tool-modal');

  const addProjForm = document.getElementById('add-project-form');
  const addToolForm = document.getElementById('add-tool-form');

  // Attach delete buttons to existing work cards
  function attachWorkCardDelete(card) {
    if (card.querySelector('.card-delete-btn')) return;
    
    const delBtn = document.createElement('button');
    delBtn.className = 'card-delete-btn';
    delBtn.title = 'Remove Project';
    delBtn.innerHTML = '✕';
    
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // prevent opening details modal
      card.style.transition = 'all 0.3s ease';
      card.style.opacity = '0';
      card.style.transform = 'scale(0.8)';
      setTimeout(() => {
        card.remove();
        if (window.showToast) window.showToast('Project removed!');
      }, 300);
    });
    
    card.appendChild(delBtn);
  }

  // Attach delete buttons to existing tool cards
  function attachToolCardDelete(toolCard) {
    if (toolCard.querySelector('.tool-delete-btn')) return;

    const delBtn = document.createElement('button');
    delBtn.className = 'tool-delete-btn';
    delBtn.title = 'Remove Tool';
    delBtn.innerHTML = '✕';

    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toolCard.style.transition = 'all 0.3s ease';
      toolCard.style.opacity = '0';
      toolCard.style.transform = 'scale(0.8)';
      setTimeout(() => {
        toolCard.remove();
        if (window.showToast) window.showToast('Tool removed!');
      }, 300);
    });

    toolCard.appendChild(delBtn);
  }

  // Initialize existing cards
  document.querySelectorAll('.work-card').forEach(attachWorkCardDelete);
  document.querySelectorAll('.tool-card').forEach(attachToolCardDelete);

  // Modal Triggers
  if (openAddProjBtn && addProjModal) {
    openAddProjBtn.addEventListener('click', () => {
      addProjModal.classList.add('active');
    });
  }

  if (openAddToolBtn && addToolModal) {
    openAddToolBtn.addEventListener('click', () => {
      addToolModal.classList.add('active');
    });
  }

  // Add Project Form Submit
  if (addProjForm) {
    addProjForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('new-proj-title').value.trim();
      const tags = document.getElementById('new-proj-tags').value.trim();
      const desc = document.getElementById('new-proj-desc').value.trim();

      if (!title || !tags || !desc) return;

      const newCard = document.createElement('div');
      newCard.className = 'work-card';
      newCard.setAttribute('data-project', 'custom-' + Date.now());

      newCard.innerHTML = `
        <div class="work-card-thumb">
          <svg viewBox="0 0 400 250" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="400" height="250" fill="#0f1118"/>
            <rect x="20" y="20" width="360" height="210" rx="8" fill="#181b28" stroke="rgba(255,255,255,0.08)"/>
            <text x="200" y="130" fill="#ffffff" font-size="18" font-weight="700" text-anchor="middle">${title}</text>
          </svg>
        </div>
        <div class="work-card-body">
          <div class="work-card-info">
            <h3 class="work-card-title">${title}</h3>
            <div class="work-card-tags">
              <span class="tag-pill">${tags}</span>
            </div>
          </div>
          <div class="work-card-footer">
            <span class="tag-pill">View Case Study</span>
            <div class="work-card-arrow">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>
            </div>
          </div>
        </div>
      `;

      attachWorkCardDelete(newCard);
      workGrid.appendChild(newCard);

      // Close Modal and Reset Form
      addProjModal.classList.remove('active');
      addProjForm.reset();

      if (window.showToast) window.showToast('New project added!');
    });
  }

  // Add Tool Form Submit
  if (addToolForm) {
    addToolForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('new-tool-name').value.trim();
      const icon = document.getElementById('new-tool-icon').value.trim();

      if (!name || !icon) return;

      const newTool = document.createElement('div');
      newTool.className = 'tool-card';
      newTool.innerHTML = `
        <div class="tool-icon">${icon}</div>
        <span class="tool-name">${name}</span>
      `;

      attachToolCardDelete(newTool);
      toolsGrid.appendChild(newTool);

      // Close Modal and Reset Form
      addToolModal.classList.remove('active');
      addToolForm.reset();

      if (window.showToast) window.showToast('New tool added!');
    });
  }
}

// Call initDynamicAddRemove on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  initDynamicAddRemove();
});

/* --------------------------------------------------------------------------
   SUB-TABS TOGGLE CONTROLLER (WISHLIST, WATCHED, READING)
   -------------------------------------------------------------------------- */
function switchSubTab(btn, targetId) {
  const card = btn.closest('.my-only-card');
  if (!card) return;

  card.querySelectorAll('.sub-tab-btn').forEach(b => b.classList.remove('active'));
  card.querySelectorAll('.sub-tab-content').forEach(c => c.classList.remove('active'));

  btn.classList.add('active');
  const target = card.querySelector('#' + targetId);
  if (target) target.classList.add('active');
}

window.switchSubTab = switchSubTab;

/* --------------------------------------------------------------------------
   ULTRA-FAST & SLEEK SCROLL FOCUS ANIMATION
   -------------------------------------------------------------------------- */
function initScrollDispersal() {
  let isScrollingTimer = null;
  let ticking = false;

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        document.body.classList.add('is-scrolling');
        ticking = false;
      });
      ticking = true;
    }

    clearTimeout(isScrollingTimer);

    isScrollingTimer = setTimeout(() => {
      document.body.classList.remove('is-scrolling');
    }, 140);
  }, { passive: true });
}

/* --------------------------------------------------------------------------
   DYNAMIC BACKGROUND SCROLL BLUR CONTROLLER
   Gradually blurs the background hoodie canvas as user scrolls down the page.
   -------------------------------------------------------------------------- */
function initBackgroundScrollBlur() {
  const bgWrapper = document.querySelector('.bg-canvas-wrapper');
  if (!bgWrapper) return;

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const progress = Math.min(1, Math.max(0, scrollY / 500));
    const blurPx = (progress * 10).toFixed(1);

    bgWrapper.style.filter = `blur(${blurPx}px)`;
  }, { passive: true });
}

document.addEventListener('DOMContentLoaded', () => {
  initBackgroundScrollBlur();
});

document.addEventListener('DOMContentLoaded', () => {
  initScrollDispersal();
});
