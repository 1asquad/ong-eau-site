/* ============================================================
   ONG ALAFIA 2050 - Navigation JavaScript
   Hover dropdowns · Search overlay · Mobile panel
   ============================================================ */

(function() {
  'use strict';

  // Render ampersands with the body font so decorative heading fonts do not distort them.
  function normalizeAmpersands(root) {
    if (!root) return;
    var excluded = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|SELECT)$/;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function(node) {
        if (!node.nodeValue || node.nodeValue.indexOf('&') === -1) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent || excluded.test(parent.tagName) || parent.closest('.ampersand')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function(textNode) {
      var fragment = document.createDocumentFragment();
      textNode.nodeValue.split('&').forEach(function(part, index) {
        if (index > 0) {
          var amp = document.createElement('span');
          amp.className = 'ampersand';
          amp.textContent = '&';
          fragment.appendChild(amp);
        }
        if (part) fragment.appendChild(document.createTextNode(part));
      });
      textNode.parentNode.replaceChild(fragment, textNode);
    });
  }

  normalizeAmpersands(document.body);

  // Render visible numerals with the body font, even inside decorative headings.
  function normalizeNumerals(root) {
    if (!root) return;
    var excluded = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|SELECT)$/;
    var numberPattern = /\d+(?:[\s.,\u00a0]\d+)*(?:[+%])?/g;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function(node) {
        if (!node.nodeValue || !/\d/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent || excluded.test(parent.tagName) || parent.closest('.numeric-text')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function(textNode) {
      var text = textNode.nodeValue;
      var fragment = document.createDocumentFragment();
      var lastIndex = 0;
      text.replace(numberPattern, function(match, offset) {
        if (offset > lastIndex) {
          fragment.appendChild(document.createTextNode(text.slice(lastIndex, offset)));
        }
        var number = document.createElement('span');
        number.className = 'numeric-text';
        number.textContent = match;
        fragment.appendChild(number);
        lastIndex = offset + match.length;
        return match;
      });
      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
      textNode.parentNode.replaceChild(fragment, textNode);
    });
  }

  normalizeNumerals(document.body);

  // ── Language toggle (FR by default, EN on demand) ──
  var LANG_KEY = 'alafiaSiteLang';
  var langToggles = document.querySelectorAll('[data-lang-toggle]');

  function setCookie(name, value, days) {
    var expires = '';
    if (days) {
      var date = new Date();
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
      expires = '; expires=' + date.toUTCString();
    }
    document.cookie = name + '=' + value + expires + '; path=/; SameSite=Lax';
    if (window.location.hostname.indexOf('.') !== -1) {
      document.cookie = name + '=' + value + expires + '; path=/; domain=.' + window.location.hostname + '; SameSite=Lax';
    }
  }

  function clearCookie(name) {
    document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    if (window.location.hostname.indexOf('.') !== -1) {
      document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.' + window.location.hostname;
    }
  }

  function getStoredLanguage() {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'fr';
    } catch (e) {
      return 'fr';
    }
  }

  function storeLanguage(lang) {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {
      // localStorage can be unavailable in private browsing; the cookie still drives translation.
    }
  }

  function updateLanguageButtons(lang) {
    var target = lang === 'en' ? 'FR' : 'EN';
    var label = lang === 'en' ? 'Afficher le site en français' : 'Afficher le site en anglais';
    document.documentElement.setAttribute('lang', lang);
    langToggles.forEach(function(toggle) {
      toggle.textContent = target;
      toggle.setAttribute('aria-label', label);
      toggle.setAttribute('data-current-lang', lang);
      toggle.setAttribute('lang', target.toLowerCase());
    });
  }

  function loadGoogleTranslate() {
    if (document.getElementById('google_translate_element')) return;
    var holder = document.createElement('div');
    holder.id = 'google_translate_element';
    holder.className = 'notranslate';
    holder.setAttribute('translate', 'no');
    document.body.appendChild(holder);

    window.googleTranslateElementInit = function() {
      if (!window.google || !window.google.translate) return;
      new window.google.translate.TranslateElement({
        pageLanguage: 'fr',
        includedLanguages: 'fr,en',
        autoDisplay: false
      }, 'google_translate_element');
    };

    var script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.head.appendChild(script);
  }

  if (langToggles.length) {
    var currentLang = getStoredLanguage();
    updateLanguageButtons(currentLang);
    if (currentLang === 'en') {
      setCookie('googtrans', '/fr/en', 365);
      loadGoogleTranslate();
    }

    langToggles.forEach(function(toggle) {
      toggle.addEventListener('click', function() {
        var nextLang = getStoredLanguage() === 'en' ? 'fr' : 'en';
        storeLanguage(nextLang);

        if (nextLang === 'en') {
          setCookie('googtrans', '/fr/en', 365);
        } else {
          clearCookie('googtrans');
        }

        updateLanguageButtons(nextLang);
        window.location.reload();
      });
    });
  }

  function closeMenuItems(selector, openClass) {
    document.querySelectorAll(selector).forEach(function(item) {
      item.classList.remove(openClass);
      var toggle = item.querySelector('button[aria-expanded]');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  }

  function toggleMenuItem(item, openClass, allSelector) {
    var wasOpen = item.classList.contains(openClass);
    closeMenuItems(allSelector, openClass);
    if (!wasOpen) {
      item.classList.add(openClass);
      var toggle = item.querySelector('button[aria-expanded]');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
    }
  }

  // ── Sub-menu toggle ──
  document.querySelectorAll('.nav-secondary__link').forEach(function(link) {
    link.addEventListener('click', function(e) {
      var item = link.closest('.nav-secondary__item');
      var sub = item ? item.querySelector('.header-sub-nav') : null;
      if (!sub) return;

      e.preventDefault();
      toggleMenuItem(item, 'nav-secondary__item--open', '.nav-secondary__item--open');
    });
  });

  document.querySelectorAll('.site-topics__item > .site-topics__link').forEach(function(link) {
    link.addEventListener('click', function(e) {
      var item = link.closest('.site-topics__item');
      var sub = item ? item.querySelector('.site-topics-sub-nav') : null;
      if (!sub) return;

      e.preventDefault();
      toggleMenuItem(item, 'site-topics__item--open', '.site-topics__item--open');
    });
  });

  // ── Close sub-menus on outside click ──
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.nav-secondary__item')) {
      closeMenuItems('.nav-secondary__item--open', 'nav-secondary__item--open');
    }
    if (!e.target.closest('.site-topics__item')) {
      closeMenuItems('.site-topics__item--open', 'site-topics__item--open');
    }
  });

  // ── Search Overlay ──
  var searchBtns = document.querySelectorAll('.header__btn-search');
  var searchOverlay = document.getElementById('searchOverlay');
  var searchClose = document.getElementById('searchClose');
  var searchInput = searchOverlay ? searchOverlay.querySelector('input') : null;
  var searchResults = null;
  var searchIndexPromise = null;
  var siteSearchPages = [
    { url: 'index.html', title: 'Accueil' },
    { url: 'qui-sommes-nous.html', title: 'Qui sommes-nous ?' },
    { url: 'notre-histoire.html', title: 'Notre histoire' },
    { url: 'notre-vision.html', title: 'Notre vision' },
    { url: 'equipe.html', title: 'Notre equipe' },
    { url: 'actions.html', title: 'Nos actions' },
    { url: 'sante.html', title: 'Sante' },
    { url: 'education.html', title: 'Education et entrepreneuriat' },
    { url: 'agriculture.html', title: 'Agriculture' },
    { url: 'environnement.html', title: 'Environnement et climat' },
    { url: 'genre.html', title: 'Genre et autonomisation' },
    { url: 'actualites.html', title: 'Actualites' },
    { url: 'evenements.html', title: 'Agenda' },
    { url: 'ressources.html', title: 'Ressources' },
    { url: 'rapports-activite.html', title: 'Rapports activite' },
    { url: 'publications.html', title: 'Publications' },
    { url: 'documents-utiles.html', title: 'Documents utiles' },
    { url: 'mediatheque.html', title: 'Mediatheque' },
    { url: 'galerie.html', title: 'Galerie photos' },
    { url: 'contact.html', title: 'Contact' },
    { url: 'mentions-legales.html', title: 'Mentions legales' }
  ];

  function normalizeSearchText(value) {
    return (value || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function cleanSearchText(value) {
    return (value || '').replace(/\s+/g, ' ').trim();
  }

  function escapeSearchHtml(value) {
    return (value || '').replace(/[&<>"']/g, function(char) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }[char];
    });
  }

  function getPageTitle(doc, fallback) {
    var h1 = doc.querySelector('h1');
    var title = h1 ? h1.textContent : doc.title;
    return cleanSearchText(title || fallback || 'Page');
  }

  function buildSectionsFromDocument(doc, pageInfo) {
    var pageTitle = getPageTitle(doc, pageInfo.title);
    var main = doc.querySelector('main') || doc.body;
    var sections = [];
    if (!main) return sections;

    var headings = main.querySelectorAll('h1, h2, h3');
    headings.forEach(function(heading, index) {
      var container = heading.closest('section, article, .container, .pub-card, .event-card') || heading.parentElement || main;
      var title = cleanSearchText(heading.textContent);
      var text = cleanSearchText(container.textContent);
      if (!title || !text) return;
      var id = heading.id || container.id || '';
      sections.push({
        title: title,
        pageTitle: pageTitle,
        url: pageInfo.url + (id ? '#' + id : ''),
        text: text.slice(0, 900),
        haystack: normalizeSearchText(title + ' ' + pageTitle + ' ' + text),
        rank: index
      });
    });

    if (!sections.length) {
      var pageText = cleanSearchText(main.textContent);
      sections.push({
        title: pageTitle,
        pageTitle: pageTitle,
        url: pageInfo.url,
        text: pageText.slice(0, 900),
        haystack: normalizeSearchText(pageTitle + ' ' + pageText),
        rank: 0
      });
    }

    return sections;
  }

  function buildCurrentPageSearchEntry() {
    return buildSectionsFromDocument(document, {
      url: window.location.pathname.split('/').pop() || 'index.html',
      title: document.title
    });
  }

  function loadSearchIndex() {
    if (searchIndexPromise) return searchIndexPromise;
    var parser = new DOMParser();

    searchIndexPromise = Promise.all(siteSearchPages.map(function(pageInfo) {
      return fetch(pageInfo.url, { cache: 'no-store' })
        .then(function(response) {
          if (!response.ok) throw new Error('Page indisponible');
          return response.text();
        })
        .then(function(html) {
          return buildSectionsFromDocument(parser.parseFromString(html, 'text/html'), pageInfo);
        })
        .catch(function() {
          if ((window.location.pathname.split('/').pop() || 'index.html') === pageInfo.url) {
            return buildCurrentPageSearchEntry();
          }
          return [];
        });
    })).then(function(groups) {
      var entries = [];
      groups.forEach(function(group) {
        entries = entries.concat(group);
      });
      return entries;
    });

    return searchIndexPromise;
  }

  function ensureSearchResults() {
    if (!searchOverlay) return null;
    if (searchResults) return searchResults;
    searchResults = document.createElement('div');
    searchResults.className = 'search-results';
    searchResults.setAttribute('aria-live', 'polite');
    searchOverlay.appendChild(searchResults);
    return searchResults;
  }

  function makeSearchExcerpt(text, query) {
    var clean = cleanSearchText(text);
    var normalized = normalizeSearchText(clean);
    var normalizedQuery = normalizeSearchText(query);
    var position = normalized.indexOf(normalizedQuery);
    if (position < 0) return clean.slice(0, 150) + (clean.length > 150 ? '...' : '');
    var start = Math.max(0, position - 55);
    var end = Math.min(clean.length, position + normalizedQuery.length + 95);
    return (start > 0 ? '...' : '') + clean.slice(start, end) + (end < clean.length ? '...' : '');
  }

  function renderSearchResults(query, entries) {
    var target = ensureSearchResults();
    if (!target) return;
    var normalizedQuery = normalizeSearchText(query);

    if (!normalizedQuery) {
      target.classList.remove('search-results--visible');
      target.innerHTML = '';
      return;
    }

    var matches = entries
      .filter(function(entry) { return entry.haystack.indexOf(normalizedQuery) !== -1; })
      .sort(function(a, b) {
        var aTitle = normalizeSearchText(a.title).indexOf(normalizedQuery) === 0 ? -1 : 0;
        var bTitle = normalizeSearchText(b.title).indexOf(normalizedQuery) === 0 ? -1 : 0;
        return aTitle - bTitle || a.rank - b.rank;
      })
      .slice(0, 8);

    target.classList.add('search-results--visible');
    if (!matches.length) {
      target.innerHTML = '<p class="search-results__status">Aucun résultat trouvé pour "' + escapeSearchHtml(query) + '".</p>';
      return;
    }

    target.innerHTML =
      '<p class="search-results__status">' + matches.length + ' résultat' + (matches.length > 1 ? 's' : '') + ' trouvé' + (matches.length > 1 ? 's' : '') + '</p>' +
      '<ul class="search-results__list">' +
      matches.map(function(match) {
        return '<li><a class="search-result" href="' + escapeSearchHtml(match.url) + '">' +
          '<span class="search-result__title">' + escapeSearchHtml(match.title) + '</span>' +
          '<span class="search-result__page">' + escapeSearchHtml(match.pageTitle) + '</span>' +
          '<span class="search-result__excerpt">' + escapeSearchHtml(makeSearchExcerpt(match.text, query)) + '</span>' +
        '</a></li>';
      }).join('') +
      '</ul>';
  }

  function runSiteSearch(query) {
    var target = ensureSearchResults();
    if (target) {
      target.classList.add('search-results--visible');
      target.innerHTML = '<p class="search-results__status">Recherche en cours...</p>';
    }
    loadSearchIndex().then(function(entries) {
      renderSearchResults(query, entries);
    });
  }

  if (searchBtns.length && searchOverlay) {
    searchBtns.forEach(function(searchBtn) {
      searchBtn.addEventListener('click', function() {
        searchOverlay.classList.add('search-overlay--open');
        ensureSearchResults();
        if (searchInput) setTimeout(function() { searchInput.focus(); }, 150);
      });
    });
    if (searchClose) {
      searchClose.addEventListener('click', function() {
        searchOverlay.classList.remove('search-overlay--open');
      });
    }
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && searchOverlay.classList.contains('search-overlay--open')) {
        searchOverlay.classList.remove('search-overlay--open');
      }
    });
    if (searchInput) {
      searchInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && searchInput.value.trim()) {
          e.preventDefault();
          runSiteSearch(searchInput.value.trim());
        }
      });
      searchInput.addEventListener('input', function() {
        var query = searchInput.value.trim();
        if (query.length >= 2) runSiteSearch(query);
        else if (searchResults) {
          searchResults.classList.remove('search-results--visible');
          searchResults.innerHTML = '';
        }
      });
    }
  }

  // ── Mobile Panel ──
  var hamburger = document.querySelector('.btn-toggle-nav');
  var mobileOverlay = document.getElementById('mobileOverlay');
  var mobilePanel = document.getElementById('mobilePanel');
  var mobileClose = document.getElementById('mobileClose');

  function isMobile() { return window.innerWidth <= 920; }

  function openMobile() {
    if (!mobileOverlay || !mobilePanel) return;
    mobileOverlay.classList.add('nav-mobile-overlay--open');
    mobilePanel.classList.add('nav-mobile-panel--open');
    document.body.style.overflow = 'hidden';
    if (hamburger) hamburger.setAttribute('aria-expanded', 'true');
  }

  function closeMobile() {
    if (!mobileOverlay || !mobilePanel) return;
    mobileOverlay.classList.remove('nav-mobile-overlay--open');
    mobilePanel.classList.remove('nav-mobile-panel--open');
    document.body.style.overflow = '';
    if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
  }

  if (hamburger) {
    hamburger.addEventListener('click', function(e) {
      if (!isMobile()) return;
      e.stopPropagation();
      if (mobilePanel && mobilePanel.classList.contains('nav-mobile-panel--open')) {
        closeMobile();
      } else {
        openMobile();
      }
    });
  }

  if (mobileClose) mobileClose.addEventListener('click', closeMobile);
  if (mobileOverlay) mobileOverlay.addEventListener('click', closeMobile);
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeMobile();
  });

  // ── Header shadow on scroll ──
  var header = document.querySelector('.header');
  if (header) {
    window.addEventListener('scroll', function() {
      header.classList.toggle('header--scrolled', window.pageYOffset > 40);
    }, { passive: true });
  }

  // ── Homepage hero carousel ──
  var hero = document.querySelector('[data-hero-carousel]');
  if (hero) {
    var heroSlides = hero.querySelectorAll('.s4a-hero__slide');
    var heroPanels = hero.querySelectorAll('[data-hero-panel]');
    var heroDots = hero.querySelectorAll('[data-hero-dot]');
    var heroSegments = hero.querySelectorAll('.sp-segment');
    var heroPrev = hero.querySelector('[data-hero-prev]');
    var heroNext = hero.querySelector('[data-hero-next]');
    var heroIndex = 0;
    var heroTimer = null;
    var heroSlideDuration = 5000;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function setHeroSlide(index) {
      if (!heroSlides.length) return;
      heroIndex = (index + heroSlides.length) % heroSlides.length;

      heroSlides.forEach(function(slide, i) {
        slide.classList.toggle('s4a-hero__slide--active', i === heroIndex);
      });
      heroPanels.forEach(function(panel, i) {
        panel.classList.toggle('s4a-hero__copy--active', i === heroIndex);
      });
      heroDots.forEach(function(dot, i) {
        var active = i === heroIndex;
        if (dot.classList.contains('s4a-hero__dot')) {
          dot.classList.toggle('s4a-hero__dot--active', active);
        }
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      heroSegments.forEach(function(segment, i) {
        var fill = segment.querySelector('.sp-fill');
        segment.classList.toggle('completed', i < heroIndex);
        segment.classList.toggle('active', i === heroIndex);
        if (fill) {
          fill.style.animation = 'none';
          void fill.offsetWidth;
          if (i === heroIndex) {
            fill.style.animation = reduceMotion ? 'none' : 'fillBar ' + heroSlideDuration + 'ms linear forwards';
          }
        }
      });
    }

    function stopHeroAuto() {
      if (heroTimer) {
        clearInterval(heroTimer);
        heroTimer = null;
      }
      hero.classList.add('s4a-hero--paused');
    }

    function startHeroAuto() {
      stopHeroAuto();
      hero.classList.remove('s4a-hero--paused');
      if (!reduceMotion && heroSlides.length > 1) {
        heroTimer = setInterval(function() {
          setHeroSlide(heroIndex + 1);
        }, heroSlideDuration);
      }
    }

    heroDots.forEach(function(dot) {
      dot.addEventListener('click', function() {
        setHeroSlide(parseInt(dot.getAttribute('data-hero-dot'), 10) || 0);
        startHeroAuto();
      });
      dot.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setHeroSlide(parseInt(dot.getAttribute('data-hero-dot'), 10) || 0);
          startHeroAuto();
        }
      });
    });

    if (heroPrev) {
      heroPrev.addEventListener('click', function() {
        setHeroSlide(heroIndex - 1);
        startHeroAuto();
      });
    }

    if (heroNext) {
      heroNext.addEventListener('click', function() {
        setHeroSlide(heroIndex + 1);
        startHeroAuto();
      });
    }

    setHeroSlide(0);
    startHeroAuto();
  }

  // ── Donation modal ──
  var donationModal = null;
  var donationLastFocus = null;
  var donationPreviousOverflow = '';

  function getDonationModal() {
    if (donationModal) return donationModal;

    var wrapper = document.createElement('div');
    wrapper.id = 'donation';
    wrapper.className = 'donation-modal-overlay';
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.innerHTML = [
      '<div class="donation-modal" role="dialog" aria-modal="true" aria-labelledby="donation-title">',
      '  <button class="donation-modal__close" type="button" aria-label="Fermer">×</button>',
      '  <div class="donation-modal__header">',
      '    <h2 id="donation-title">Faites un don</h2>',
      '    <p>Votre générosité construit l&rsquo;avenir du Bénin.</p>',
      '  </div>',
      '  <form class="donation-form" action="#" method="POST">',
      '    <div class="donation-amount-grid" aria-label="Choix du montant">',
      '      <button type="button" class="donation-amount-btn" data-amount="10">10€</button>',
      '      <button type="button" class="donation-amount-btn is-active" data-amount="25">25€</button>',
      '      <button type="button" class="donation-amount-btn" data-amount="50">50€</button>',
      '      <button type="button" class="donation-amount-btn" data-amount="100">100€</button>',
      '    </div>',
      '    <div class="donation-custom-amount">',
      '      <span>€</span>',
      '      <input type="number" min="1" step="1" inputmode="numeric" placeholder="Autre montant" aria-label="Autre montant">',
      '    </div>',
      '    <div class="donation-field">',
      '      <label for="donation-email">Votre Email</label>',
      '      <input type="email" id="donation-email" placeholder="ex: jean.dupont@email.com" required>',
      '    </div>',
      '    <div class="donation-field">',
      '      <label for="donation-card">Numéro de carte</label>',
      '      <input type="text" id="donation-card" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" required>',
      '    </div>',
      '    <div class="donation-card-row">',
      '      <div class="donation-field">',
      '        <label for="donation-expiry">Expiration</label>',
      '        <input type="text" id="donation-expiry" autocomplete="cc-exp" placeholder="MM/AA" required>',
      '      </div>',
      '      <div class="donation-field">',
      '        <label for="donation-cvc">CVC</label>',
      '        <input type="text" id="donation-cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" required>',
      '      </div>',
      '    </div>',
      '    <button type="submit" class="donation-submit">',
      '      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
      '      <span>Donner 25€</span>',
      '    </button>',
      '  </form>',
      '  <div class="donation-modal__footer">',
      '    <div class="donation-secure-text">',
      '      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>',
      '      Paiement 100% sécurisé via Stripe',
      '    </div>',
      '    <div class="donation-socials" aria-label="Réseaux sociaux">',
      '      <a href="#" class="donation-social" aria-label="Facebook"><span aria-hidden="true">f</span></a>',
      '      <a href="#" class="donation-social" aria-label="Instagram"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="4"></rect><circle cx="12" cy="12" r="3.2"></circle><circle cx="16.6" cy="7.4" r="0.8"></circle></svg></a>',
      '      <a href="#" class="donation-social" aria-label="LinkedIn"><span aria-hidden="true">in</span></a>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    document.body.appendChild(wrapper);
    donationModal = wrapper;

    var closeBtn = wrapper.querySelector('.donation-modal__close');
    var amountBtns = wrapper.querySelectorAll('.donation-amount-btn');
    var customAmount = wrapper.querySelector('.donation-custom-amount input');
    var submitText = wrapper.querySelector('.donation-submit span');
    var form = wrapper.querySelector('.donation-form');

    function setDonationAmount(amount) {
      submitText.textContent = 'Donner ' + amount + '€';
    }

    amountBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        amountBtns.forEach(function(other) { other.classList.remove('is-active'); });
        btn.classList.add('is-active');
        if (customAmount) customAmount.value = '';
        setDonationAmount(btn.getAttribute('data-amount') || btn.textContent.replace(/\D/g, '') || '25');
      });
    });

    if (customAmount) {
      customAmount.addEventListener('input', function() {
        amountBtns.forEach(function(btn) { btn.classList.remove('is-active'); });
        setDonationAmount(customAmount.value ? customAmount.value : '25');
      });
    }

    if (closeBtn) closeBtn.addEventListener('click', closeDonationModal);

    wrapper.addEventListener('click', function(e) {
      if (e.target === wrapper) closeDonationModal();
    });

    if (form) {
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        var submit = form.querySelector('.donation-submit span');
        if (!submit) return;
        var original = submit.textContent;
        submit.textContent = 'Merci pour votre soutien !';
        setTimeout(function() { submit.textContent = original; }, 2600);
      });
    }

    return donationModal;
  }

  function openDonationModal(trigger) {
    var modal = getDonationModal();
    closeMobile();
    donationLastFocus = trigger || document.activeElement;
    donationPreviousOverflow = document.body.style.overflow;
    modal.classList.add('is-active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var closeBtn = modal.querySelector('.donation-modal__close');
    if (closeBtn) closeBtn.focus();
  }

  function closeDonationModal() {
    if (!donationModal || !donationModal.classList.contains('is-active')) return;
    donationModal.classList.remove('is-active');
    donationModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = donationPreviousOverflow || '';
    if (donationLastFocus && typeof donationLastFocus.focus === 'function') {
      donationLastFocus.focus();
    }
  }

  document.addEventListener('click', function(e) {
    var trigger = e.target.closest('[data-donation-open], .btn-don-sleek');
    if (!trigger) return;
    e.preventDefault();
    e.stopPropagation();
    openDonationModal(trigger);
  }, true);

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeDonationModal();
  });

  // ── Smooth scroll ──
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      var href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      var target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - 85, behavior: 'smooth' });
        closeMobile();
      }
    });
  });

  // ── Scroll animations ──
  var animatedEls = document.querySelectorAll('[data-animate]');
  if (animatedEls.length) {
    if (reduceMotion) {
      animatedEls.forEach(function(el) { el.classList.add('animated'); });
    } else {
      var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('animated');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
      animatedEls.forEach(function(el) { observer.observe(el); });
    }
  }

  // ── Back to top ──
  var btt = document.querySelector('.footer__scroll-top');
  if (btt) {
    window.addEventListener('scroll', function() {
      btt.classList.toggle('footer__scroll-top--visible', window.pageYOffset > 500);
    }, { passive: true });
    btt.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ── Counter animation ──
  var counterObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting && !entry.target.dataset.counted) {
        entry.target.dataset.counted = 'true';
        var target = parseInt(entry.target.getAttribute('data-count'), 10);
        if (!target) return;
        var start = performance.now();
        var el = entry.target;
        var duration = 1800;
        function tick(now) {
          var p = Math.min((now - start) / duration, 1);
          el.textContent = Math.floor((1 - Math.pow(1 - p, 3)) * target).toLocaleString('fr-FR');
          if (p < 1) requestAnimationFrame(tick);
          else el.textContent = target.toLocaleString('fr-FR');
        }
        requestAnimationFrame(tick);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-count]').forEach(function(el) { counterObserver.observe(el); });

  // ── Forms ──
  var nf = document.querySelector('.newsletter__form');
  if (nf) {
    nf.addEventListener('submit', function(e) {
      e.preventDefault();
      var inp = nf.querySelector('input');
      var btn = nf.querySelector('button');
      if (inp && inp.value && btn) {
        var orig = btn.textContent;
        btn.textContent = '\u2713 Inscrit !';
        btn.style.cssText = 'background:#10b981;border-color:#10b981;';
        inp.value = '';
        setTimeout(function() { btn.textContent = orig; btn.style.cssText = ''; }, 2500);
      }
    });
  }

  var cf = document.querySelector('.contact-form');
  if (cf) {
    cf.addEventListener('submit', function(e) {
      e.preventDefault();
      var btn = cf.querySelector('button[type="submit"]');
      if (btn) {
        var orig = btn.textContent;
        btn.textContent = '\u2713 Message envoy\u00e9 !';
        btn.style.cssText = 'background:#10b981;border-color:#10b981;';
        btn.disabled = true;
        setTimeout(function() { btn.textContent = orig; btn.style.cssText = ''; btn.disabled = false; cf.reset(); }, 2500);
      }
    });
  }

  // ── Filter buttons ──
  document.querySelectorAll('.filter-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.filter-btn').forEach(function(b) { b.classList.remove('filter-btn--active'); });
      btn.classList.add('filter-btn--active');
      var filter = btn.getAttribute('data-filter');
      document.querySelectorAll('[data-category]').forEach(function(card) {
        card.style.display = (filter === 'all' || card.getAttribute('data-category') === filter) ? '' : 'none';
      });
    });
  });

})();
