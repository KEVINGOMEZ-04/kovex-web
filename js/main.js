/* ==========================================================================
   Kovex Studio — Motor Interactivo (100 % Vanilla JS, sin dependencias)
   Tema claro/oscuro · Scroll Reveal · Tilt 3D · Spotlight · Demos de Ruma
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canHoverFine = () =>
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     Catálogo central de las 9 pantallas reales de Ruma (v1.3.3)
     ------------------------------------------------------------------------ */
  const RUMA_SCREENS = [
    {
      id: 'home',
      kicker: '01 · El Refugio',
      title: 'Inicio del espacio y perfiles reales',
      desc: 'Portada personalizada con código privado de 6 caracteres, alerta viva de salidas próximas, fechas especiales, miembros clicables con perfil estilo vitrina y acceso a los 6 módulos.',
      src: 'assets/ruma/screens/screen-home.webp',
      alt: 'Pantalla principal de un grupo en Ruma'
    },
    {
      id: 'activities',
      kicker: '02 · Planes y Metas',
      title: 'Salidas próximas con recordatorios anti-spam',
      desc: 'Tres pestañas ordenadas (Metas, Actividades/Salidas y Notas compartidas), cuenta regresiva local y aviso push al grupo protegido con máximo 3 recordatorios y 30 min de enfriamiento.',
      src: 'assets/ruma/screens/screen-activities.webp',
      alt: 'Pantalla de Planes y Metas en Ruma'
    },
    {
      id: 'activity-detail',
      kicker: '02 · Responsabilidades',
      title: 'Qué hace cada persona en el plan',
      desc: 'Asigna tareas reales (boletas, transporte, hora de encuentro) con responsable, fecha límite y barra de progreso automática, además de citación directa al chat.',
      src: 'assets/ruma/screens/screen-activity-detail.webp',
      alt: 'Vista de detalle y responsabilidades de una actividad en Ruma'
    },
    {
      id: 'memories',
      kicker: '03 · Recuerdos Drive',
      title: 'Álbumes HD en subcarpetas de Google Drive',
      desc: 'Calendario mensual unificado con fotos, salidas, metas y cumpleaños. Cada espacio crea su subcarpeta independiente bajo Ruma 🌷 usando el scope mínimo drive.file.',
      src: 'assets/ruma/screens/screen-memories.webp',
      alt: 'Pantalla de Recuerdos y Calendario en Ruma'
    },
    {
      id: 'movies',
      kicker: '04 · Club Cultural',
      title: 'Películas y Cartelera de Cine Colombia',
      desc: 'Búsqueda vía TMDb con estado por integrante, promedio grupal, compatibilidad de gustos y Cartelera de Cine en Colombia (ruma Extra).',
      src: 'assets/ruma/screens/screen-movies.webp',
      alt: 'Pantalla de Películas en Ruma'
    },
    {
      id: 'series',
      kicker: '04 · Club Cultural',
      title: 'Series episodio por episodio',
      desc: 'Seguimiento granular por temporada y episodio, reseñas sin spoilers y sincronización opcional de tu progreso entre varios grupos.',
      src: 'assets/ruma/screens/screen-series.webp',
      alt: 'Pantalla de Series en Ruma'
    },
    {
      id: 'books',
      kicker: '04 · Club Cultural',
      title: 'Biblioteca colaborativa de libros',
      desc: 'Registro de lecturas en grupo con barra de páginas leídas, reseñas por integrante y títulos destacados en tu perfil.',
      src: 'assets/ruma/screens/screen-books.webp',
      alt: 'Pantalla de Libros en Ruma'
    },
    {
      id: 'music',
      kicker: '04 · Club Cultural',
      title: 'Playlist compartida y dedicatorias',
      desc: 'Comparte canciones con avances de 30s, letras y accesos directos a Spotify, YouTube y Apple Music.',
      src: 'assets/ruma/screens/screen-music.webp',
      alt: 'Pantalla de Música en Ruma'
    },
    {
      id: 'chat',
      kicker: '05 · Chat 2.0',
      title: 'Chat local-first con citas y juegos en vivo',
      desc: 'Motor local-first con Cloudflare R2 Media Relay, citas de recuerdos y 4 dinámicas: ¿Qué vemos hoy? con Match secreto, Encuestas, ¿Quién es más probable? y Pregunta con Velo.',
      src: 'assets/ruma/screens/screen-chat.webp',
      alt: 'Pantalla de Chat 2.0 en Ruma'
    }
  ];

  const getScreen = (id) => RUMA_SCREENS.find((s) => s.id === id) || RUMA_SCREENS[0];

  /* ------------------------------------------------------------------------
     Toast accesible
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  const showToast = (msg) => {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  /* ------------------------------------------------------------------------
     1. Control de Tema Claro / Oscuro (2 estados inteligentes)
     ------------------------------------------------------------------------ */
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  const themeBtn = document.getElementById('theme-toggle');
  const systemDarkMQ = window.matchMedia('(prefers-color-scheme: dark)');

  const getStoredScheme = () => {
    try {
      const val = localStorage.getItem('color-scheme');
      return val === 'light' || val === 'dark' ? val : null;
    } catch {
      return null;
    }
  };

  const getRenderedScheme = () => {
    const stored = getStoredScheme();
    if (stored) return stored;
    return systemDarkMQ.matches ? 'dark' : 'light';
  };

  const syncThemeUI = () => {
    const rendered = getRenderedScheme();
    if (themeBtn) {
      const nextLabel = rendered === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
      themeBtn.setAttribute('aria-label', nextLabel);
      themeBtn.setAttribute('title', nextLabel);
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', rendered === 'dark' ? '#0D0B14' : '#F9F7F2');
    }
  };

  const applyStoredScheme = () => {
    const stored = getStoredScheme();
    if (metaScheme) {
      metaScheme.setAttribute('content', stored || 'light dark');
    }
    syncThemeUI();
  };

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = getRenderedScheme();
      const target = current === 'dark' ? 'light' : 'dark';
      const systemCurrent = systemDarkMQ.matches ? 'dark' : 'light';
      try {
        if (target === systemCurrent) {
          localStorage.removeItem('color-scheme');
        } else {
          localStorage.setItem('color-scheme', target);
        }
      } catch {
        // Ignore storage errors and still update meta for this view
      }
      if (metaScheme) {
        metaScheme.setAttribute('content', target === systemCurrent ? 'light dark' : target);
      }
      syncThemeUI();
    });
  }

  systemDarkMQ.addEventListener('change', syncThemeUI);
  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') applyStoredScheme();
  });
  syncThemeUI();

  /* ------------------------------------------------------------------------
     2. Año dinámico, Header reactivo, Scroll progress fallback y Menú móvil
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.scroll-progress');
  const needsScrollFallback =
    progressBar && !(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));

  let scrollTicking = false;
  const onScrollUpdate = () => {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 16);
    if (needsScrollFallback && !prefersReducedMotion()) {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      progressBar.style.setProperty('--scroll-ratio', (y / max).toFixed(4));
    }
    scrollTicking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(onScrollUpdate);
      }
    },
    { passive: true }
  );
  onScrollUpdate();

  // Menú móvil accesible
  const menuBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  const setDrawerOpen = (open) => {
    if (!menuBtn || !drawer) return;
    drawer.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };

  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      setDrawerOpen(!drawer.classList.contains('open'));
    });
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => setDrawerOpen(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        setDrawerOpen(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (
        drawer.classList.contains('open') &&
        !drawer.contains(e.target) &&
        !menuBtn.contains(e.target)
      ) {
        setDrawerOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Scroll Reveal con IntersectionObserver
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll('[data-reveal], .reveal');
  if (revealEls.length) {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('in'));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('in');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );
      revealEls.forEach((el) => io.observe(el));
    }
  }

  /* ------------------------------------------------------------------------
     4. Spotlight cursor tracking & 3D Tilt Stage
     ------------------------------------------------------------------------ */
  if (canHoverFine() && !prefersReducedMotion()) {
    document.querySelectorAll('.spotlight').forEach((card) => {
      let raf = 0;
      card.addEventListener('pointermove', (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
          card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
          raf = 0;
        });
      });
    });

    document.querySelectorAll('[data-tilt-stage]').forEach((stage) => {
      const target = stage.querySelector('.stage-tilt') || stage;
      let raf = 0;
      stage.addEventListener('pointermove', (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const rect = stage.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          target.style.setProperty('--ry', `${(px * 12).toFixed(2)}deg`);
          target.style.setProperty('--rx', `${(-py * 10).toFixed(2)}deg`);
          raf = 0;
        });
      });
      stage.addEventListener('pointerleave', () => {
        target.style.setProperty('--rx', '0deg');
        target.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Helper para cambiar pantalla de un teléfono con transición suave
     ------------------------------------------------------------------------ */
  const swapPhoneImage = async (imgEl, zoomBtn, screenId) => {
    if (!imgEl) return;
    const screen = getScreen(screenId);
    if (zoomBtn) zoomBtn.dataset.openLightbox = screen.id;
    imgEl.dataset.want = screen.id;
    const box = imgEl.parentElement;
    const commit = () => {
      imgEl.src = screen.src;
      imgEl.alt = screen.alt;
    };
    const layer = new Image();
    layer.src = screen.src;
    layer.alt = '';
    layer.className = 'phone-layer';
    try {
      await layer.decode();
    } catch {
      // Si no decodifica, el cambio directo sigue funcionando
    }
    if (imgEl.dataset.want !== screen.id) return;
    box.querySelectorAll('.phone-layer').forEach((n) => n.remove());
    if (prefersReducedMotion()) {
      commit();
      return;
    }
    box.appendChild(layer);
    layer.addEventListener('animationend', () => {
      if (imgEl.dataset.want === screen.id) commit();
      requestAnimationFrame(() => layer.remove());
    });
  };

  /* ------------------------------------------------------------------------
     6. Hero Showcase Tabs (index.html)
     ------------------------------------------------------------------------ */
  const heroImg = document.getElementById('hero-phone-img');
  const heroZoom = document.getElementById('hero-zoom-btn');
  const heroTabs = document.querySelectorAll('[data-hero-screen]');

  const tabsBox = document.querySelector('.stage-tabs');
  const ink = tabsBox ? document.createElement('span') : null;
  const moveInk = () => {
    const tab = tabsBox?.querySelector('.stage-tab.active');
    if (!ink) return;
    ink.hidden = !tab;
    if (!tab) return;
    ink.style.setProperty('--tx', `${tab.offsetLeft}px`);
    ink.style.setProperty('--ty', `${tab.offsetTop}px`);
    ink.style.setProperty('--tw', `${tab.offsetWidth}px`);
    ink.style.setProperty('--th', `${tab.offsetHeight}px`);
  };
  if (ink) {
    ink.className = 'stage-ink';
    ink.setAttribute('aria-hidden', 'true');
    tabsBox.prepend(ink);
    tabsBox.classList.add('has-ink');
    new ResizeObserver(moveInk).observe(tabsBox);
    document.fonts?.ready.then(moveInk);
  }

  const setHeroScreen = (id) => {
    swapPhoneImage(heroImg, heroZoom, id);
    heroTabs.forEach((tab) => {
      const active = tab.dataset.heroScreen === id;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    moveInk();
  };

  heroTabs.forEach((tab) => {
    tab.addEventListener('click', () => setHeroScreen(tab.dataset.heroScreen));
  });

  document.querySelectorAll('[data-peek-screen]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.peekScreen;
      setHeroScreen(id);
    });
  });

  /* ------------------------------------------------------------------------
     6b. Recorrido fijo de Ruma y miniaturas vivas (index.html)
     ------------------------------------------------------------------------ */
  const story = document.querySelector('.story');
  if (story) {
    const steps = Array.from(story.querySelectorAll('.story-step'));
    const box = story.querySelector('.story-screens');
    const shots = Array.from(box.querySelectorAll('img'));
    const stepsEl = story.querySelector('.story-steps');
    let current = 0;
    let ticking = false;

    // Las capturas recortadas no disparan la carga diferida: se piden al acercarse
    const loadShots = () => shots.forEach((img) => { img.loading = 'eager'; img.decode?.().catch(() => {}); });
    if ('IntersectionObserver' in window) {
      const near = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        loadShots();
        near.disconnect();
      }, { rootMargin: '900px 0px' });
      near.observe(box);
    } else {
      loadShots();
    }

    const updateStory = () => {
      ticking = false;
      const mid = window.innerHeight / 2;
      const r = stepsEl.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (mid - r.top) / r.height));
      story.style.setProperty('--story', ratio.toFixed(4));
      const next = Math.min(steps.length - 1, Math.floor(ratio * steps.length));
      if (next === current) return;
      box.classList.toggle('is-back', next < current);
      steps.forEach((s, n) => s.classList.toggle('is-active', n === next));
      shots.forEach((img, n) => {
        img.classList.toggle('is-under', n === current);
        img.classList.toggle('is-on', n === next);
        img.classList.toggle('is-moving', n === next);
      });
      current = next;
    };
    const queueStory = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(updateStory);
    };
    window.addEventListener('scroll', queueStory, { passive: true });
    window.addEventListener('resize', queueStory);
    updateStory();
  }

  const playCards = document.querySelectorAll('[data-play]');
  if (playCards.length && !prefersReducedMotion() && 'IntersectionObserver' in window) {
    const replay = (card) => {
      card.classList.remove('is-playing');
      void card.offsetWidth;
      card.classList.add('is-playing');
    };
    const playIO = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        replay(e.target);
        playIO.unobserve(e.target);
      }),
      { threshold: 0.5 }
    );
    playCards.forEach((card) => {
      playIO.observe(card);
      card.addEventListener('mouseenter', () => replay(card));
    });
  }

  /* ------------------------------------------------------------------------
     7. Recorrido Visual de 6 Pasos (apps.html)
     ------------------------------------------------------------------------ */
  const tourSteps = Array.from(document.querySelectorAll('[data-tour-step]'));
  const tourImg = document.getElementById('tour-phone-img');
  const tourZoom = document.getElementById('tour-zoom-btn');
  const tourCapTitle = document.getElementById('tour-cap-title');
  const tourCapText = document.getElementById('tour-cap-text');
  const tourPrev = document.getElementById('tour-prev-btn');
  const tourNext = document.getElementById('tour-next-btn');
  const tourSubpills = document.querySelectorAll('[data-sub-screen]');
  let activeTourIdx = 0;

  const setTourStep = (idx, overrideScreenId) => {
    if (!tourSteps.length) return;
    activeTourIdx = (idx + tourSteps.length) % tourSteps.length;
    tourSteps.forEach((step, i) => {
      const isCurrent = i === activeTourIdx;
      step.classList.toggle('active', isCurrent);
      step.setAttribute('aria-expanded', String(isCurrent));
    });
    const screenId = overrideScreenId || tourSteps[activeTourIdx].dataset.tourScreen;
    const screen = getScreen(screenId);
    swapPhoneImage(tourImg, tourZoom, screen.id);
    if (tourCapTitle) tourCapTitle.textContent = screen.title;
    if (tourCapText) tourCapText.textContent = screen.desc;
  };

  tourSteps.forEach((step, i) => {
    step.addEventListener('click', (e) => {
      if (e.target.closest('[data-sub-screen]')) return;
      setTourStep(i);
    });
    step.addEventListener('keydown', (e) => {
      if (e.target.closest('[data-sub-screen]')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setTourStep(i);
      }
    });
  });

  tourSubpills.forEach((pill) => {
    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = pill.dataset.subScreen;
      tourSubpills.forEach((p) => p.classList.toggle('active', p === pill));
      const parentStep = pill.closest('[data-tour-step]');
      const parentIdx = tourSteps.indexOf(parentStep);
      setTourStep(parentIdx >= 0 ? parentIdx : 3, id);
    });
  });

  if (tourPrev) tourPrev.addEventListener('click', () => setTourStep(activeTourIdx - 1));
  if (tourNext) tourNext.addEventListener('click', () => setTourStep(activeTourIdx + 1));

  /* ------------------------------------------------------------------------
     8. Filtro de Galería de 9 Capturas (apps.html)
     ------------------------------------------------------------------------ */
  const filterPills = document.querySelectorAll('[data-gallery-filter]');
  const screenCards = document.querySelectorAll('[data-screen-cat]');

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const cat = pill.dataset.galleryFilter;
      filterPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('active', active);
        p.setAttribute('aria-pressed', String(active));
      });
      screenCards.forEach((card) => {
        card.hidden = cat !== 'all' && card.dataset.screenCat !== cat;
      });
    });
  });

  /* ------------------------------------------------------------------------
     9. Mini-Mesa Modo Fiesta Multi-Teléfono (apps.html)
     ------------------------------------------------------------------------ */
  const partyTable = document.getElementById('party-table');
  if (partyTable) {
    const countBtns = document.querySelectorAll('[data-party-count]');
    const waveBtn = document.getElementById('party-wave-btn');
    const spinBtn = document.getElementById('party-spin-btn');
    const stopBtn = document.getElementById('party-stop-btn');
    const statusEl = document.getElementById('party-status');
    const hubBig = document.getElementById('party-hub-big');
    const hubSub = document.getElementById('party-hub-sub');
    const card3d = document.getElementById('party-card-3d');
    const cardType = document.getElementById('party-card-type');
    const cardPrompt = document.getElementById('party-card-prompt');
    const cardWinner = document.getElementById('party-card-winner');

    const names = ['Ana', 'Kevin', 'Sofi', 'Mateo', 'Valen', 'Lucas'];
    const rainbow = ['#38BDF8', '#A78BFA', '#F472B6', '#FB7185', '#FBBF24', '#2DD4BF'];
    const prompts = [
      { type: 'Verdad', text: '¿Cuál ha sido el plan improvisado del grupo que terminó siendo inolvidable?' },
      { type: 'Reto', text: 'Recomienda en 15 segundos una película o canción que todos deban agregar a Ruma hoy.' },
      { type: 'Castigo ligero', text: 'Elige la próxima salida en Planes y Metas y sé quien lance el primer recordatorio.' },
      { type: 'Verdad', text: '¿Qué foto o recuerdo guardado en Drive volverías a vivir este fin de semana?' }
    ];

    let count = 4;
    let activeTimer = null;
    let isRunning = false;

    const getNodes = () => Array.from(partyTable.querySelectorAll('.party-phone-node'));

    const clearLights = () => {
      getNodes().forEach((n) => n.classList.remove('is-lit', 'is-winner'));
    };

    const setBusy = (busy) => {
      isRunning = busy;
      if (waveBtn) waveBtn.disabled = busy;
      if (spinBtn) spinBtn.disabled = busy;
      if (stopBtn) stopBtn.disabled = !busy;
    };

    const stopDemo = (msg) => {
      clearTimeout(activeTimer);
      activeTimer = null;
      setBusy(false);
      if (msg && statusEl) statusEl.textContent = msg;
    };

    const renderPhones = () => {
      stopDemo();
      partyTable.querySelectorAll('.party-phone-node').forEach((n) => n.remove());
      const rect = partyTable.getBoundingClientRect();
      const radiusX = count === 2 ? 105 : Math.min(126, (rect.width || 380) * 0.34);
      const radiusY = count === 2 ? 0 : 94;

      for (let i = 0; i < count; i += 1) {
        const angle = count === 2 ? (i === 0 ? Math.PI : 0) : (i / count) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + (Math.cos(angle) * radiusX * 100) / (rect.width || 420);
        const y = 50 + (Math.sin(angle) * radiusY * 100) / (rect.height || 290);
        const deg = count === 2 ? (i === 0 ? 90 : -90) : (angle * 180) / Math.PI + 90;

        const node = document.createElement('div');
        node.className = 'party-phone-node';
        node.style.left = `${x.toFixed(1)}%`;
        node.style.top = `${y.toFixed(1)}%`;
        node.style.setProperty('--ang', `${deg.toFixed(1)}deg`);
        node.style.setProperty('--node-color', rainbow[i % rainbow.length]);
        node.innerHTML = `<strong>#${i + 1}</strong><span class="node-label">${names[i]}</span>`;
        partyTable.appendChild(node);
      }

      if (hubBig) hubBig.textContent = `${count} tel.`;
      if (hubSub) hubSub.textContent = count === 2 ? 'Frente a frente' : 'En círculo';
      if (statusEl) statusEl.textContent = `${count} teléfonos calibrados sobre la mesa.`;
      if (card3d) card3d.classList.remove('is-flipped');
    };

    countBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        count = Number(btn.dataset.partyCount) || 4;
        countBtns.forEach((b) => b.classList.toggle('active', b === btn));
        renderPhones();
      });
    });

    if (stopBtn) {
      stopBtn.addEventListener('click', () => {
        clearLights();
        stopDemo('Animación detenida.');
      });
    }

    if (waveBtn) {
      waveBtn.addEventListener('click', () => {
        const nodes = getNodes();
        if (!nodes.length) return;
        clearLights();
        if (card3d) card3d.classList.remove('is-flipped');

        if (prefersReducedMotion()) {
          nodes.forEach((n) => n.classList.add('is-lit'));
          if (statusEl) statusEl.textContent = `Ola arcoíris lista (#1 → #${count}).`;
          return;
        }

        setBusy(true);
        let step = 0;
        const maxSteps = count * 2;
        const tick = () => {
          if (!isRunning) return;
          if (step >= maxSteps) {
            clearLights();
            stopDemo(`Calibración completada: #1 → #${count}.`);
            return;
          }
          const idx = step % count;
          clearLights();
          nodes[idx].classList.add('is-lit');
          if (statusEl) statusEl.textContent = `Ola arcoíris en #${idx + 1} (${names[idx]})`;
          step += 1;
          activeTimer = setTimeout(tick, 175);
        };
        tick();
      });
    }

    if (spinBtn) {
      spinBtn.addEventListener('click', () => {
        const nodes = getNodes();
        if (!nodes.length) return;
        clearLights();
        if (card3d) card3d.classList.remove('is-flipped');

        const winnerIdx = Math.floor(Math.random() * count);
        const prompt = prompts[Math.floor(Math.random() * prompts.length)];

        const finishSpin = () => {
          clearLights();
          nodes[winnerIdx].classList.add('is-winner');
          if (cardType) cardType.textContent = prompt.type;
          if (cardPrompt) cardPrompt.textContent = prompt.text;
          if (cardWinner) cardWinner.textContent = `Le toca a #${winnerIdx + 1} · ${names[winnerIdx]}`;
          if (card3d) card3d.classList.add('is-flipped');
          stopDemo(`¡Supernova en #${winnerIdx + 1} (${names[winnerIdx]})!`);
        };

        if (prefersReducedMotion()) {
          finishSpin();
          return;
        }

        setBusy(true);
        const totalHops = count * 3 + winnerIdx;
        let hop = 0;
        const runHop = () => {
          if (!isRunning) return;
          const idx = hop % count;
          clearLights();
          nodes[idx].classList.add('is-lit');
          if (statusEl) statusEl.textContent = `Cometa en #${idx + 1} · ${names[idx]}`;
          if (hop === totalHops) {
            finishSpin();
            return;
          }
          hop += 1;
          const progress = hop / totalHops;
          const delay = Math.round(75 + progress * progress * 240);
          activeTimer = setTimeout(runHop, delay);
        };
        runHop();
      });
    }

    window.addEventListener('resize', () => {
      if (!isRunning) renderPhones();
    });
    renderPhones();
  }

  /* ------------------------------------------------------------------------
     10. Mini-Demo Espacio de Pareja (apps.html)
     ------------------------------------------------------------------------ */
  const heartBtn = document.getElementById('demo-heart-btn');
  const heartOrb = document.getElementById('demo-heart-orb');
  const heartStatus = document.getElementById('demo-heart-status');
  const moods = [
    'Latido enviado ahora mismo · «Pensando en ti»',
    'Enamorado/a · «¿Vemos peli hoy en casa?»',
    'Agradecido/a · «Gracias por la salida de ayer»'
  ];
  let moodIdx = 0;

  if (heartBtn && heartOrb) {
    heartBtn.addEventListener('click', () => {
      moodIdx = (moodIdx + 1) % moods.length;
      if (heartStatus) heartStatus.textContent = moods[moodIdx];
      heartOrb.classList.remove('is-beating');
      void heartOrb.offsetWidth;
      heartOrb.classList.add('is-beating');
      showToast('Latido enviado en el espacio de pareja');
    });
  }

  const veilBtn = document.getElementById('demo-veil-btn');
  const veilGrid = document.getElementById('demo-veil-grid');
  const streakBadge = document.getElementById('demo-streak-badge');
  let veilRevealed = false;
  let streak = 14;

  if (veilBtn && veilGrid) {
    veilBtn.addEventListener('click', () => {
      veilRevealed = !veilRevealed;
      veilGrid.classList.toggle('is-revealed', veilRevealed);
      if (veilRevealed) {
        streak += 1;
        if (streakBadge) streakBadge.textContent = `Racha ${streak} días`;
        veilBtn.textContent = 'Volver a velar respuestas';
      } else {
        veilBtn.textContent = 'Desvelar respuestas (+1 racha)';
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. Lightbox Nativo <dialog>
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById('screen-lightbox');
  if (lightbox && typeof lightbox.showModal === 'function') {
    const lbImg = document.getElementById('lb-img');
    const lbKicker = document.getElementById('lb-kicker');
    const lbTitle = document.getElementById('lb-title');
    const lbDesc = document.getElementById('lb-desc');
    const lbCounter = document.getElementById('lb-counter');
    const lbClose = document.getElementById('lb-close');
    const lbPrev = document.getElementById('lb-prev');
    const lbNext = document.getElementById('lb-next');
    let lbIndex = 0;

    const renderLightbox = (idx) => {
      lbIndex = (idx + RUMA_SCREENS.length) % RUMA_SCREENS.length;
      const item = RUMA_SCREENS[lbIndex];
      if (lbImg) {
        lbImg.src = item.src;
        lbImg.alt = item.alt;
      }
      if (lbKicker) lbKicker.textContent = item.kicker;
      if (lbTitle) lbTitle.textContent = item.title;
      if (lbDesc) lbDesc.textContent = item.desc;
      if (lbCounter) lbCounter.textContent = `${lbIndex + 1} / ${RUMA_SCREENS.length}`;
    };

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-lightbox]');
      if (!trigger) return;
      const id = trigger.dataset.openLightbox;
      const found = RUMA_SCREENS.findIndex((s) => s.id === id);
      renderLightbox(found >= 0 ? found : 0);
      lightbox.showModal();
    });

    if (lbClose) lbClose.addEventListener('click', () => lightbox.close());
    if (lbPrev) lbPrev.addEventListener('click', () => renderLightbox(lbIndex - 1));
    if (lbNext) lbNext.addEventListener('click', () => renderLightbox(lbIndex + 1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') renderLightbox(lbIndex - 1);
      if (e.key === 'ArrowRight') renderLightbox(lbIndex + 1);
    });
  }

  /* ------------------------------------------------------------------------
     12. Contacto: Copiar correo & Compositor rápido mailto:
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.dataset.copyEmail;
      try {
        await navigator.clipboard.writeText(email);
        showToast(`Correo copiado: ${email}`);
      } catch {
        showToast(`Escribe a: ${email}`);
      }
    });
  });

  const composerForm = document.getElementById('contact-composer');
  if (composerForm) {
    const topicSelect = document.getElementById('cc-topic');
    const nameInput = document.getElementById('cc-name');
    const msgInput = document.getElementById('cc-message');
    const previewLink = document.getElementById('cc-preview-email');

    const topicMap = {
      ruma: { email: 'ruma@kovex.studio', subject: 'Consulta sobre Ruma' },
      soporte: { email: 'soporte@kovex.studio', subject: 'Soporte técnico · Kovex Studio' },
      colaboracion: { email: 'hola@kovex.studio', subject: 'Colaboración / Prensa · Kovex Studio' },
      privacidad: { email: 'hola@kovex.studio', subject: 'Solicitud de privacidad o datos' }
    };

    const updateComposer = () => {
      const info = topicMap[topicSelect?.value] || topicMap.ruma;
      if (previewLink) previewLink.textContent = info.email;
    };

    if (topicSelect) topicSelect.addEventListener('change', updateComposer);
    updateComposer();

    composerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const info = topicMap[topicSelect?.value] || topicMap.ruma;
      const name = (nameInput?.value || '').trim();
      const msg = (msgInput?.value || '').trim();
      const bodyLines = [
        name ? `Hola Kovex Studio, soy ${name}.` : 'Hola Kovex Studio,',
        '',
        msg || '(Escribe aquí tu consulta)'
      ];
      const mailto = `mailto:${info.email}?subject=${encodeURIComponent(info.subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
      showToast(`Abriendo correo hacia ${info.email}`);
      window.location.href = mailto;
    });
  }
})();
