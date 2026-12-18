document.addEventListener('DOMContentLoaded', () => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const translations = window.SI_TRANSLATIONS || {};
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* Storage may be unavailable in private or restricted browsing modes. */ } }
  };
  document.body.classList.add('js-enabled');
  const languageFromBrowser = () => {
    const browserLanguage = (navigator.language || 'fr').slice(0, 2).toLowerCase();
    return ['en', 'pt'].includes(browserLanguage) ? browserLanguage : 'fr';
  };
  const routeLanguage = window.location.pathname.match(/^\/(fr|en|pt)(?:\/|$)/)?.[1] || null;
  const savedLanguage = store.get('si-language');
  let currentLanguage = routeLanguage || (['fr', 'en', 'pt'].includes(savedLanguage) ? savedLanguage : languageFromBrowser());
  const localizedPath = (language) => {
    const path = window.location.pathname.replace(/^\/(?:fr|en|pt)(?=\/|$)/, '') || '/accueil.html';
    return '/' + language + (path.startsWith('/') ? path : '/' + path);
  };
  const isLegacyPublicUrl = /^\/(?:accueil|produits|incinerateur|entreprise|documentation|coordonnees|actualites|mentions-legales|confidentialite)\.html$/.test(window.location.pathname);
  if (!routeLanguage && isLegacyPublicUrl) {
    window.location.replace(localizedPath(currentLanguage) + window.location.search + window.location.hash);
  }
  const updateLocalizedSeo = (language) => {
    const canonicalUrl = window.location.origin + localizedPath(language);
    let canonical = $('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = canonicalUrl;
    ['fr','en','pt'].forEach((locale) => {
      let alternate = $('link[rel="alternate"][hreflang="' + locale + '"]');
      if (!alternate) { alternate = document.createElement('link'); alternate.rel = 'alternate'; alternate.hreflang = locale; document.head.append(alternate); }
      alternate.href = window.location.origin + localizedPath(locale);
    });
    let defaultAlternate = $('link[rel="alternate"][hreflang="x-default"]');
    if (!defaultAlternate) { defaultAlternate = document.createElement('link'); defaultAlternate.rel = 'alternate'; defaultAlternate.hreflang = 'x-default'; document.head.append(defaultAlternate); }
    defaultAlternate.href = window.location.origin + localizedPath('fr');
    const ogUrl = $('meta[property="og:url"]');
    if (ogUrl) ogUrl.content = canonicalUrl;
    let ogLocale = $('meta[property="og:locale"]');
    if (!ogLocale) { ogLocale = document.createElement('meta'); ogLocale.setAttribute('property','og:locale'); document.head.append(ogLocale); }
    ogLocale.content = ({fr:'fr_FR',en:'en_GB',pt:'pt_PT'})[language] || 'fr_FR';
  };
  const refreshIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  };
  const showToast = (message) => {
    const toast = $('#siteToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('visible'), 4200);
  };
  const updateThemeControl = (theme) => {
    const control = $('#themeToggle');
    if (!control) return;
    const dictionary = translations[currentLanguage] || translations.fr || {};
    const label = theme === 'dark' ? dictionary.themeLight : dictionary.themeDark;
    control.setAttribute('aria-label', label || 'Toggle theme');
    control.setAttribute('title', label || 'Toggle theme');
    control.innerHTML = '<i data-lucide="' + (theme === 'dark' ? 'sun' : 'moon') + '" aria-hidden="true"></i>';
    const themeMeta = $('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', theme === 'dark' ? '#080d16' : '#f4f7fb');
    refreshIcons();
  };
  const updateMenuControl = (open) => {
    const control = $('#menuToggle');
    if (!control) return;
    const dictionary = translations[currentLanguage] || translations.fr || {};
    control.setAttribute('aria-expanded', String(open));
    control.setAttribute('aria-label', open ? (dictionary.menuClose || 'Close menu') : (dictionary.menuOpen || 'Open menu'));
    control.innerHTML = '<i data-lucide="' + (open ? 'x' : 'menu') + '" aria-hidden="true"></i>';
    refreshIcons();
  };
  // Preserve styled child elements when a translated heading also contains a translated subtitle.
  const setLocalizedText = (element, value, dictionary) => {
    let localizedValue = String(value ?? '');
    const nestedValues = Array.from(element.querySelectorAll('[data-i18n]'))
      .map((nestedElement) => dictionary[nestedElement.dataset.i18n])
      .filter((nestedValue) => typeof nestedValue === 'string' && nestedValue.trim());
    nestedValues.forEach((nestedValue) => {
      const nestedText = nestedValue.trim();
      const nestedIndex = localizedValue.lastIndexOf(nestedText);
      if (nestedIndex >= 0) {
        localizedValue = (localizedValue.slice(0, nestedIndex) + ' ' + localizedValue.slice(nestedIndex + nestedText.length))
          .replace(/\s+/g, ' ')
          .trim();
      }
    });
    const directTextNodes = Array.from(element.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
    const targetTextNode = directTextNodes.find((node) => node.textContent.trim()) || directTextNodes[0] || null;
    if (targetTextNode) {
      targetTextNode.textContent = localizedValue;
      directTextNodes.forEach((node) => {
        if (node !== targetTextNode && node.textContent.trim()) node.textContent = '';
      });
    } else if (localizedValue) {
      element.insertBefore(document.createTextNode(localizedValue), element.firstChild);
    }
  };
  const applyLanguage = (language, persist = true) => {
    if (!translations[language]) language = 'fr';
    currentLanguage = language;
    const dictionary = translations[language];
    document.documentElement.lang = language;
    $$('[data-i18n]').forEach((element) => {
      const key = element.dataset.i18n;
      if (Object.prototype.hasOwnProperty.call(dictionary, key)) setLocalizedText(element, dictionary[key], dictionary);
    });
    $$('[data-i18n-alt]').forEach((element) => { const key = element.dataset.i18nAlt; if (Object.prototype.hasOwnProperty.call(dictionary, key)) element.setAttribute('alt', dictionary[key]); });
    $$('[data-i18n-placeholder]').forEach((element) => {
      const key = element.dataset.i18nPlaceholder;
      if (Object.prototype.hasOwnProperty.call(dictionary, key)) element.setAttribute('placeholder', dictionary[key]);
    });
    $$('[data-i18n-aria-label]').forEach((element) => { const key = element.dataset.i18nAriaLabel; if (Object.prototype.hasOwnProperty.call(dictionary, key)) element.setAttribute('aria-label', dictionary[key]); });
    $$('[data-i18n-title]').forEach((element) => { const key = element.dataset.i18nTitle; if (Object.prototype.hasOwnProperty.call(dictionary, key)) element.setAttribute('title', dictionary[key]); });
    $$('[data-lang]').forEach((button) => {
      const selected = button.dataset.lang === language;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const titleKey = document.body.dataset.titleKey;
    const descriptionKey = document.body.dataset.descriptionKey;
    if (titleKey && dictionary[titleKey]) document.title = dictionary[titleKey];
    const description = $('meta[name="description"]');
    if (descriptionKey && dictionary[descriptionKey] && description) description.setAttribute('content', dictionary[descriptionKey]);
    const ogTitle = $('meta[property="og:title"]');
    if (ogTitle && titleKey && dictionary[titleKey]) ogTitle.setAttribute('content', dictionary[titleKey]);
    const ogDescription = $('meta[property="og:description"]');
    if (ogDescription && descriptionKey && dictionary[descriptionKey]) ogDescription.setAttribute('content', dictionary[descriptionKey]);
    const navKeys = {home:'navHome',products:'navProducts',incinerator:'navIncinerator',enterprise:'navEnterprise',documentation:'navDocumentation',coordinates:'navCoordinates'};
    $$('[data-nav]').forEach((link) => {
      if (link.dataset.nav === document.body.dataset.page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      link.setAttribute('aria-label', dictionary[navKeys[link.dataset.nav]] || link.textContent.trim());
    });
    updateThemeControl(document.documentElement.dataset.theme || 'dark');
    updateMenuControl($('#menuToggle')?.getAttribute('aria-expanded') === 'true');
    if (persist) store.set('si-language', language);
    updateLocalizedSeo(language);
    refreshIcons();
    if (typeof window.SI_CMS_UPDATE_LANGUAGE === 'function') { try { window.SI_CMS_UPDATE_LANGUAGE(language); } catch (error) { console.warn('CMS language refresh failed:', error); } }
  };
  // Delegated capture handler: remains reliable even when CMS or UI layers are re-rendered.
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('.language-switcher [data-lang]') : null;
    if (!button || !translations[button.dataset.lang]) return;
    event.preventDefault();
    const target = localizedPath(button.dataset.lang) + window.location.search + window.location.hash;
    if (target !== window.location.pathname + window.location.search + window.location.hash) window.location.assign(target);
    else applyLanguage(button.dataset.lang);
  }, true);
  window.SI_SET_LANGUAGE = (language) => applyLanguage(language);
  window.addEventListener('storage', (event) => {
    if (event.key === 'si-language' && translations[event.newValue]) applyLanguage(event.newValue, false);
  });
  const savedTheme = store.get('si-theme');
  const theme = ['light','dark'].includes(savedTheme) ? savedTheme : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.documentElement.dataset.theme = theme;
  updateThemeControl(theme);
  $('#themeToggle')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    store.set('si-theme', next);
    updateThemeControl(next);
  });
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  const installNavDropdown = (navKey, submenuId, toggleLabelKey, submenuLabelKey, entries, dropdownClass) => {
    const parentLink = mainNav?.querySelector('[data-nav="' + navKey + '"]');
    if (!parentLink || parentLink.closest('.nav-dropdown')) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'nav-dropdown ' + dropdownClass;
    const head = document.createElement('div');
    head.className = 'nav-dropdown-head';
    parentLink.parentNode.insertBefore(wrapper, parentLink);
    head.append(parentLink);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-dropdown-toggle';
    toggle.setAttribute('aria-controls', submenuId);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.dataset.i18nAriaLabel = toggleLabelKey;
    toggle.innerHTML = '<i data-lucide="chevron-down" aria-hidden="true"></i>';
    head.append(toggle);
    const submenu = document.createElement('div');
    submenu.className = 'nav-submenu';
    submenu.id = submenuId;
    submenu.setAttribute('role', 'group');
    submenu.dataset.i18nAriaLabel = submenuLabelKey;
    entries.forEach((entry) => {
      const link = document.createElement('a');
      link.href = entry.href;
      link.dataset.i18n = entry.key;
      link.textContent = translations[currentLanguage]?.[entry.key] || entry.key;
      submenu.append(link);
    });
    wrapper.append(head, submenu);
    toggle.addEventListener('click', () => {
      const open = wrapper.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  };
  if (mainNav) {
    installNavDropdown('products', 'productsSubmenu', 'menuProductsToggleLabel', 'menuProductsAriaLabel', [
      {href:'produits.html#gold',key:'navGoldRecovery'},
      {href:'produits.html#gold-recovery-videos',key:'navCipVideo'},
      {href:'produits.html#water',key:'navWaterEnvironment'},
      {href:'produits.html#air-gaz',key:'navAirGas'},
      {href:'produits.html#food-chemistry',key:'navFoodChemPharma'}
    ], 'nav-products-dropdown');
    installNavDropdown('documentation', 'documentationSubmenu', 'menuDocumentationToggleLabel', 'menuDocumentationAriaLabel', [
      {href:'documentation.html#carbon',key:'docMenuAlcarbon'},
      {href:'documentation.html#water',key:'docMenuHydraffin'},
      {href:'documentation.html#food-chemistry',key:'docMenuFood'},
      {href:'documentation.html#air-gaz',key:'docMenuAir'}
    ], 'nav-documentation-dropdown');
  }
  const closeMenu = () => {
    if (!menuToggle || !mainNav) return;
    mainNav.classList.remove('open');
    document.body.classList.remove('menu-open');
    $$('.nav-dropdown', mainNav).forEach((dropdown) => {
      dropdown.classList.remove('is-open');
      $('.nav-dropdown-toggle', dropdown)?.setAttribute('aria-expanded', 'false');
    });
    updateMenuControl(false);
  };
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') === 'true';
      if (open) closeMenu();
      else {
        mainNav.classList.add('open');
        document.body.classList.add('menu-open');
        updateMenuControl(true);
      }
    });
    $$('a', mainNav).forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('pointerdown', (event) => {
      if (mainNav.contains(event.target) || menuToggle.contains(event.target)) return;
      if (mainNav.classList.contains('open')) {
        closeMenu();
        return;
      }
      $$('.nav-dropdown.is-open', mainNav).forEach((dropdown) => {
        dropdown.classList.remove('is-open');
        $('.nav-dropdown-toggle', dropdown)?.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mainNav.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', () => { if (window.innerWidth > 1280) closeMenu(); }, {passive:true});
  }
  const documentationTrack = $('#documentationTrack');
  if (documentationTrack) {
    const previousButton = $('#documentationPrev');
    const nextButton = $('#documentationNext');
    const updateDocumentationControls = () => {
      const maxScroll = Math.max(0, documentationTrack.scrollWidth - documentationTrack.clientWidth);
      if (previousButton) previousButton.disabled = documentationTrack.scrollLeft <= 3;
      if (nextButton) nextButton.disabled = documentationTrack.scrollLeft >= maxScroll - 3;
    };
    const scrollDocumentation = (direction) => {
      const distance = Math.max(240, documentationTrack.clientWidth - 18);
      documentationTrack.scrollBy({left: direction * distance, behavior: prefersReducedMotion ? 'auto' : 'smooth'});
    };
    previousButton?.addEventListener('click', () => scrollDocumentation(-1));
    nextButton?.addEventListener('click', () => scrollDocumentation(1));
    documentationTrack.addEventListener('scroll', updateDocumentationControls, {passive:true});
    documentationTrack.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollDocumentation(event.key === 'ArrowRight' ? 1 : -1);
      }
    });
    window.addEventListener('resize', updateDocumentationControls, {passive:true});
    updateDocumentationControls();
  }
  const wowSelector = [
    '.hero-copy', '.hero-art', '.trust-inner > *',
    'main .section-heading', 'main .solution-card', 'main .detail-panel',
    'main .global-panel', 'main .event-teaser', 'main .tech-card',
    'main .method-card', 'main .tech-family-card', 'main .disclaimer-panel',
    'main .supply-info-panel', 'main .region-panel', 'main .industrial-feature',
    'main .partner-logo-stage', 'main .news-hero', 'main .news-feature',
    'main .news-photo', 'main .legal-card', 'main .contact-layout > *',
    'main .contact-method', 'main .contact-form-panel', 'main .slim-cta-panel',
    'main .cms-news-card'
  ].join(',');
  const revealObserver = ('IntersectionObserver' in window && !prefersReducedMotion)
    ? new IntersectionObserver((entries, io) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            io.unobserve(entry.target);
          }
        });
      }, {threshold:.08, rootMargin:'0px 0px -35px 0px'})
    : null;
  const watchRevealItems = (items) => {
    items.forEach((element, index) => {
      element.classList.add('reveal', 'wow-reveal');
      if (element.dataset.wowObserved === 'true') return;
      element.dataset.wowObserved = 'true';
      element.style.setProperty('--reveal-delay', (index % 6) * 60 + 'ms');
      if (revealObserver) revealObserver.observe(element);
      else element.classList.add('revealed');
    });
  };
  const scanWowRoot = (root = document) => {
    const items = [];
    if (root.nodeType === 1 && (root.matches('.reveal,' + wowSelector))) items.push(root);
    if (root.querySelectorAll) items.push(...root.querySelectorAll('.reveal,' + wowSelector));
    watchRevealItems(items);
  };
  scanWowRoot();
  document.body.classList.add('reveal-ready');
  if ('MutationObserver' in window && revealObserver) {
    const wowMutationObserver = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType === 1) scanWowRoot(node);
      }));
    });
    wowMutationObserver.observe($('#main-content') || document.body, {childList:true, subtree:true});
  }
  // Seamless, accessible card rails with infinite looping and manual two-way navigation.
  const initInfiniteCarousel = (selector, cardSelector, speed = 42) => {
    const labels = translations[currentLanguage] || translations.fr || {};
    $$(selector).forEach((container) => {
      if (container.dataset.infiniteCarousel === 'ready') return;
      const originals = Array.from(container.children).filter((item) => item.matches(cardSelector));
      if (originals.length < 2) return;
      container.dataset.infiniteCarousel = 'ready';
      container.classList.add('infinite-carousel');
      const track = document.createElement('div');
      track.className = 'infinite-carousel-track';
      let loopWidth = 0;
      let itemStep = 0;
      let manualOffset = null;
      originals.forEach((item) => track.appendChild(item));
      originals.forEach((item) => {
        const clone = item.cloneNode(true);
        clone.classList.add('carousel-clone');
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelectorAll('a,button,input,select,textarea,[tabindex]').forEach((control) => control.setAttribute('tabindex', '-1'));
        track.appendChild(clone);
      });
      const normalizeOffset = (offset) => {
        if (!loopWidth) return 0;
        while (offset <= -loopWidth) offset += loopWidth;
        while (offset > 0) offset -= loopWidth;
        return offset;
      };
      const activateManualNavigation = () => {
        if (manualOffset !== null) return;
        const trackRect = track.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        manualOffset = normalizeOffset(trackRect.left - containerRect.left - track.offsetLeft);
        container.classList.add('carousel-manual');
        track.style.setProperty('--carousel-manual-offset', manualOffset + 'px');
      };
      const createArrowButton = (direction, iconName, label) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'carousel-arrow carousel-arrow-' + direction;
        button.setAttribute('aria-label', label);
        button.setAttribute('title', label);
        button.innerHTML = '<i data-lucide="' + iconName + '" aria-hidden="true"></i>' ;
        button.addEventListener('click', () => {
          if (!itemStep) measure();
          activateManualNavigation();
          manualOffset = normalizeOffset(manualOffset + (direction === 'next' ? -itemStep : itemStep));
          track.style.setProperty('--carousel-manual-offset', manualOffset + 'px');
        });
        return button;
      };
      const controls = document.createElement('div');
      controls.className = 'carousel-controls';
      controls.setAttribute('role', 'group');
      controls.setAttribute('aria-label', labels.carouselNavigation || 'Carousel navigation');
      controls.append(
        createArrowButton('previous', 'chevron-left', labels.carouselPrevious || 'Scroll left'),
        createArrowButton('next', 'chevron-right', labels.carouselNext || 'Scroll right')
      );
      container.append(track, controls);
      const measure = () => {
        const styles = getComputedStyle(track);
        const gap = parseFloat(styles.columnGap || styles.gap) || 18;
        loopWidth = originals.reduce((sum, item) => sum + item.getBoundingClientRect().width, 0) + gap * originals.length;
        itemStep = originals[0].getBoundingClientRect().width + gap;
        track.style.setProperty('--carousel-distance', loopWidth + 'px');
        track.style.setProperty('--carousel-offset', (-loopWidth) + 'px');
        track.style.setProperty('--carousel-duration', Math.max(18, loopWidth / speed) + 's');
        if (manualOffset !== null) {
          manualOffset = normalizeOffset(manualOffset);
          track.style.setProperty('--carousel-manual-offset', manualOffset + 'px');
        }
      };
      measure();
      window.requestAnimationFrame(measure);
      if ('ResizeObserver' in window) {
        const resizeObserver = new ResizeObserver(measure);
        originals.forEach((item) => resizeObserver.observe(item));
      } else window.addEventListener('resize', measure, {passive:true});
      if (prefersReducedMotion) container.classList.add('motion-reduced');
      refreshIcons();
    });
  };
  initInfiniteCarousel('.solution-grid', '.solution-card', 34);
  initInfiniteCarousel('.news-gallery-featured', '.news-photo', 24);
  initInfiniteCarousel('.tech-family-cards', '.tech-family-card', 30);
  initInfiniteCarousel('.method-grid', '.method-card', 30);
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion) {
    $$('.solution-card, .tech-card, .method-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty('--tilt-x', (-y * 2.8).toFixed(2) + 'deg');
        card.style.setProperty('--tilt-y', (x * 2.8).toFixed(2) + 'deg');
        card.style.setProperty('--pointer-x', (event.clientX - rect.left) + 'px');
        card.style.setProperty('--pointer-y', (event.clientY - rect.top) + 'px');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--tilt-x','0deg');
        card.style.setProperty('--tilt-y','0deg');
      });
    });
  }
  const header = $('#siteHeader');
  const backToTop = $('#backToTop');
  const readingProgressFill = $('#readingProgressFill');
  let scrollBusy = false;
  const handleScroll = () => {
    if (scrollBusy) return;
    scrollBusy = true;
    requestAnimationFrame(() => {
      const scrollableHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const scrollTop = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
      const progress = scrollableHeight > 0 ? Math.min(1, scrollTop / scrollableHeight) : 0;
      header?.classList.toggle('is-scrolled', scrollTop > 16);
      backToTop?.classList.toggle('visible', scrollTop > 520);
      readingProgressFill?.style.setProperty('transform', 'scaleX(' + progress + ')');
      scrollBusy = false;
    });
  };
  window.addEventListener('scroll', handleScroll, {passive:true});
  handleScroll();
  backToTop?.addEventListener('click', () => window.scrollTo({top:0,behavior:prefersReducedMotion?'auto':'smooth'}));
  const form = $('#quoteForm');
  const status = $('#formStatus');
  const requestType = $('#requestType');
  const productSelect = $('#productSelect');
  const commercialFields = $('#commercialFields');
  const incineratorFields = $('#incineratorFields');
  const submitButton = $('#submitLead');
  const attachmentInput = $('#attachment');
  const whatsappAfterSubmit = $('#whatsappAfterSubmit');
  const requiredCommercial = ['quantity','unit','packaging','destination'];
  const updateRequestType = () => {
    if (!requestType) return;
    const isIncinerator = String(productSelect?.value || '').startsWith('Incinérateur pour charbon actif usagé');
    const showCommercial = ['quote','order'].includes(requestType.value) && !isIncinerator;
    if (commercialFields) commercialFields.hidden = !showCommercial;
    if (incineratorFields) incineratorFields.hidden = !isIncinerator;
    requiredCommercial.forEach(id => { const field = $('#'+id); if (field) field.required = showCommercial; });
    const referenceField = $('#reference');
    if (referenceField) referenceField.required = requestType.value === 'datasheet';
    const message = $('#message');
    if (message && requestType.value === 'datasheet') message.placeholder = (translations[currentLanguage] || translations.fr).placeholderDatasheetMessage || (translations[currentLanguage] || translations.fr).placeholderMessage || '';
  };
  if (requestType) {
    const query = new URLSearchParams(window.location.search);
    if (['contact','quote','order','datasheet'].includes(query.get('type'))) requestType.value = query.get('type');
    updateRequestType();
    requestType.addEventListener('change',updateRequestType);
  }
  const readForm = () => ({
    requestType:requestType?.value || 'contact',
    subject:$('#subject')?.value.trim() || '',
    name:$('#name')?.value.trim() || '',
    company:$('#company')?.value.trim() || '',
    position:$('#position')?.value.trim() || '',
    email:$('#email')?.value.trim() || '',
    phone:$('#phone')?.value.trim() || '',
    country:$('#country')?.value.trim() || '',
    product:$('#productSelect')?.value || '',
    reference:$('#reference')?.value.trim() || '',
    incineratorSector:$('#incineratorSector')?.value.trim() || '',
    incineratorProcess:$('#incineratorProcess')?.value.trim() || '',
    incineratorVolume:$('#incineratorVolume')?.value.trim() || '',
    incineratorSite:$('#incineratorSite')?.value.trim() || '',
    incineratorCapacity:$('#incineratorCapacity')?.value.trim() || '',
    incineratorSupport:$('#incineratorSupport')?.value || '',
    quantity:$('#quantity')?.value.trim() || '',
    unit:$('#unit')?.value || '',
    packaging:$('#packaging')?.value || '',
    destination:$('#destination')?.value.trim() || '',
    desiredDate:$('#desiredDate')?.value.trim() || $('#incineratorDesiredDate')?.value.trim() || '',
    application:$('#application')?.value.trim() || '',
    message:$('#message')?.value.trim() || '',
    privacyConsent:$('#privacyConsent')?.checked === true,
    website:$('#website')?.value || ''
  });
  const uploadAttachment = async (file) => {
    if (!file) return '';
    if (file.size > 3 * 1024 * 1024) throw new Error((translations[currentLanguage] || translations.fr).uploadTooLarge || 'La pièce jointe dépasse 3 Mo.');
    const response = await fetch('/api/lead-attachment', {
      method:'POST',
      headers:{'Content-Type':'application/octet-stream','X-File-Name':encodeURIComponent(file.name),'X-File-Type':file.type},
      body:file
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || (translations[currentLanguage] || translations.fr).uploadFailed || 'Le téléversement du document a échoué.');
    return result.pathname;
  };
  if (form) {
    const params = new URLSearchParams(window.location.search);
    const productMap = {
      carbon:'ALCARBON® IC55-AFG',
      water:'HYDRAFFIN®',
      air:'SUPERSORBON® / OXORBON® / DESOREX®',
      food:'CARBOPAL® / EPIBON®',
      incinerator:'Incinérateur pour charbon actif usagé (sur demande)'
    };
    const requestedProduct = params.get('product');
    if (productSelect && productMap[requestedProduct]) productSelect.value = productMap[requestedProduct];
    updateRequestType();
    productSelect?.addEventListener('change',updateRequestType);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) {
        const dictionary = translations[currentLanguage] || translations.fr;
        if (status) status.textContent = dictionary.formError || 'Veuillez vérifier les champs obligatoires.';
        return;
      }
      submitButton.disabled = true;
      if (status) status.textContent = (translations[currentLanguage] || translations.fr).formSubmitting || 'Enregistrement sécurisé de votre demande…';
      if (whatsappAfterSubmit) whatsappAfterSubmit.hidden = true;
      try {
        const data = readForm();
        const file = attachmentInput?.files?.[0];
        if (file) data.attachmentPathname = await uploadAttachment(file);
        const response = await fetch('/api/leads', {
          method:'POST',
          headers:{'Content-Type':'application/json','Accept':'application/json'},
          body:JSON.stringify(data)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || (translations[currentLanguage] || translations.fr).requestFailed || 'La demande n’a pas pu être enregistrée.');
        const dictionary = translations[currentLanguage] || translations.fr;
        if (status) status.textContent = dictionary.formSubmitted || ('Votre demande a été enregistrée. Référence : ' + result.id);
        if (whatsappAfterSubmit) {
          whatsappAfterSubmit.href = 'https://wa.me/' + (result.whatsapp || '4917662176721') + '?text=' + encodeURIComponent('Bonjour SI Consulting, je viens de soumettre une demande (' + result.id + ').');
          whatsappAfterSubmit.hidden = false;
        }
        form.reset();
        updateRequestType();
      } catch (error) {
        if (status) status.textContent = error.message || (translations[currentLanguage] || translations.fr).formUnexpectedError || 'Une erreur est survenue.';
      } finally {
        submitButton.disabled = false;
      }
    });
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js', {scope:'./'}).catch((error) => console.warn('Service worker registration failed:', error));
    });
  }
  let deferredInstallPrompt = null;
  const installCard = $('#installCard');
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (installCard && store.get('si-install-dismissed') !== 'yes') installCard.hidden = false;
    refreshIcons();
  });
  $('#installButton')?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) {
      showToast((translations[currentLanguage] || translations.fr).installFail || 'Install unavailable.');
      return;
    }
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (installCard) installCard.hidden = true;
  });
  $('#dismissInstall')?.addEventListener('click', () => {
    if (installCard) installCard.hidden = true;
    store.set('si-install-dismissed','yes');
  });
  window.addEventListener('appinstalled', () => {
    if (installCard) installCard.hidden = true;
    showToast((translations[currentLanguage] || translations.fr).installReady || 'App installed.');
  });
  window.addEventListener('offline', () => showToast((translations[currentLanguage] || translations.fr).offline || 'You are offline.'));
  // Accessible full-size viewer for the provided SIREXE and Gold Recovery images.
  const lightbox = document.createElement('div');
  lightbox.className = 'media-lightbox';
  lightbox.hidden = true;
  lightbox.tabIndex = -1;
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  const lightboxClose = document.createElement('button');
  lightboxClose.className = 'media-lightbox-close';
  lightboxClose.type = 'button';
  lightboxClose.textContent = '×';
  lightboxClose.setAttribute('data-lightbox-close', '');
  const lightboxFigure = document.createElement('figure');
  const lightboxImage = document.createElement('img');
  const lightboxCaption = document.createElement('figcaption');
  lightboxCaption.id = 'mediaLightboxCaption';
  lightbox.setAttribute('aria-labelledby', lightboxCaption.id);
  lightboxFigure.append(lightboxImage, lightboxCaption);
  lightbox.append(lightboxClose, lightboxFigure);
  document.body.appendChild(lightbox);
  let lightboxReturnFocus = null;
  const closeMediaLightbox = () => {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove('media-lightbox-open');
    lightboxImage.removeAttribute('src');
    lightboxReturnFocus?.focus();
  };
  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element ? event.target.closest('[data-lightbox]') : null;
    if (trigger) {
      const preview = trigger.querySelector('img') || trigger;
      const source = trigger.getAttribute('href') || preview.currentSrc || preview.src;
      if (!source) return;
      event.preventDefault();
      lightboxReturnFocus = trigger;
      lightboxImage.src = source;
      lightboxImage.alt = preview.alt || '';
      const activeLanguage = document.documentElement.lang;
      const localizedCaption = trigger.closest('figure')?.querySelector('[data-locale="' + activeLanguage + '"]')?.textContent?.trim();
      lightboxCaption.textContent = localizedCaption || preview.alt || '';
      const labels = { fr: 'Fermer', en: 'Close', pt: 'Fechar' };
      lightboxClose.setAttribute('aria-label', labels[activeLanguage] || 'Close');
      lightbox.setAttribute('aria-label', lightboxCaption.textContent || 'Image preview');
      lightbox.hidden = false;
      document.body.classList.add('media-lightbox-open');
      lightboxClose.focus();
      return;
    }
    if (event.target === lightbox || (event.target instanceof Element && event.target.closest('[data-lightbox-close]'))) closeMediaLightbox();
  });
  document.addEventListener('keydown', (event) => {
    if (lightbox.hidden) return;
    if (event.key === 'Escape') {
      closeMediaLightbox();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(lightbox.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
    if (!focusable.length) {
      event.preventDefault();
      lightbox.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === lightbox)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === lightbox)) {
      event.preventDefault();
      first.focus();
    }
  });
  document.addEventListener('focusin', (event) => {
    if (!lightbox.hidden && !lightbox.contains(event.target)) lightboxClose.focus();
  });
  lightboxClose.addEventListener('click', closeMediaLightbox);
  applyLanguage(currentLanguage, false);
});
