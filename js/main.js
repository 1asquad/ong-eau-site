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

  // ── Sub-menu toggle (click for touch / mobile) ──
  document.querySelectorAll('.nav-secondary__link').forEach(function(link) {
    link.addEventListener('click', function(e) {
      var item = link.closest('.nav-secondary__item');
      var sub = item ? item.querySelector('.header-sub-nav') : null;
      if (!sub) return;

      if (window.innerWidth <= 1024 || e.pointerType === 'touch') {
        e.preventDefault();
        var wasOpen = item.classList.contains('nav-secondary__item--open');
        document.querySelectorAll('.nav-secondary__item--open').forEach(function(i) {
          i.classList.remove('nav-secondary__item--open');
        });
        if (!wasOpen) item.classList.add('nav-secondary__item--open');
      }
    });
  });

  // ── Close sub-menus on outside click ──
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.nav-secondary__item')) {
      document.querySelectorAll('.nav-secondary__item--open').forEach(function(item) {
        item.classList.remove('nav-secondary__item--open');
      });
    }
  });

  // ── Search Overlay ──
  var searchBtns = document.querySelectorAll('.header__btn-search');
  var searchOverlay = document.getElementById('searchOverlay');
  var searchClose = document.getElementById('searchClose');
  var searchInput = searchOverlay ? searchOverlay.querySelector('input') : null;

  if (searchBtns.length && searchOverlay) {
    searchBtns.forEach(function(searchBtn) {
      searchBtn.addEventListener('click', function() {
        searchOverlay.classList.add('search-overlay--open');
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
          alert('Recherche : ' + searchInput.value);
          searchOverlay.classList.remove('search-overlay--open');
          searchInput.value = '';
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
    var heroPrev = hero.querySelector('[data-hero-prev]');
    var heroNext = hero.querySelector('[data-hero-next]');
    var heroIndex = 0;
    var heroTimer = null;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function restartHeroProgress() {
      heroDots.forEach(function(dot) {
        dot.classList.remove('s4a-hero__dot--progressing');
      });

      if (reduceMotion || !heroDots.length) return;

      var activeDot = heroDots[heroIndex];
      if (activeDot) {
        void activeDot.offsetWidth;
        activeDot.classList.add('s4a-hero__dot--progressing');
      }
    }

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
        dot.classList.toggle('s4a-hero__dot--active', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      restartHeroProgress();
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
      restartHeroProgress();
      if (!reduceMotion && heroSlides.length > 1) {
        heroTimer = setInterval(function() {
          setHeroSlide(heroIndex + 1);
        }, 6500);
      }
    }

    heroDots.forEach(function(dot) {
      dot.addEventListener('click', function() {
        setHeroSlide(parseInt(dot.getAttribute('data-hero-dot'), 10) || 0);
        startHeroAuto();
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

    hero.addEventListener('mouseenter', stopHeroAuto);
    hero.addEventListener('mouseleave', startHeroAuto);
    setHeroSlide(0);
    startHeroAuto();
  }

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
