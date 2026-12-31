/* ============================================================
   ROCK WATER — Main JavaScript
   Cart system, navigation, scroll effects, animations
   ============================================================ */

(function () {
  'use strict';

  // =========================
  // KLAVIYO ONSITE TRACKING
  // Identifies email clickers and fires Viewed Product for browse abandonment
  // =========================
  (function () {
    if (!window.klaviyo) {
      window._klOnsite = window._klOnsite || [];
      window.klaviyo = { push: function () { window._klOnsite.push.apply(window._klOnsite, arguments); } };
    }
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://static.klaviyo.com/onsite/js/VdzwjP/klaviyo.js?company_id=VdzwjP';
    document.head.appendChild(s);

    var page = location.pathname.split('/').pop().replace('.html', '');
    if (['water', 'product', 'product-12oz', 'product-16oz'].indexOf(page) !== -1) {
      window.klaviyo.push(['track', 'Viewed Product', {
        ProductName: 'Spring Water + Electrolytes',
        ProductID: '9552967631089',
        ImageURL: 'https://cdn.shopify.com/s/files/1/0784/9888/9969/files/newproductshot.png',
        URL: location.origin + location.pathname,
        Price: 34,
        Page: page
      }]);
    }
  })();

  // Shared with the popup and footer forms further down this file
  window.klaviyoIdentify = klaviyoIdentify;
  function klaviyoIdentify(email) {
    try { window.klaviyo.push(['identify', { email: email }]); } catch (err) {}
  }

  // =========================
  // PRESALE MODE
  // Set PRESALE.on to false when the next run is in stock to go back to normal.
  // Every water buy button shows a presale notice first, then continues to the
  // same checkout. Water lines are tagged "Presale: Ships January 2027" so it
  // shows in checkout, on the order and in the confirmation email.
  // =========================
  var PRESALE = { on: true, ship: 'January 2027' };
  window.rockPresale = PRESALE;
  var WATER_GID = 'gid://shopify/ProductVariant/48041430679793';
  var PRESALE_ACK_KEY = 'rock_presale_ack';
  var presaleAck = false;
  try { presaleAck = sessionStorage.getItem(PRESALE_ACK_KEY) === '1'; } catch (err) {}

  if (PRESALE.on) {
    var PRESALE_ATTR = { key: 'Presale', value: 'Ships ' + PRESALE.ship };

    // Tag water lines on every Storefront cart call
    var nativeFetch = window.fetch;
    window.fetch = function (url, opts) {
      try {
        if (typeof url === 'string' && url.indexOf('myshopify.com/api/') !== -1 && opts && typeof opts.body === 'string' && opts.body.indexOf('48041430679793') !== -1) {
          var payload = JSON.parse(opts.body);
          if (payload.query) {
            payload.query = payload.query.split('merchandiseId:"' + WATER_GID + '"').join('merchandiseId:"' + WATER_GID + '", attributes:[{key:"Presale",value:"' + PRESALE_ATTR.value + '"}]');
          }
          var v = payload.variables || {};
          var lines = (v.input && v.input.lines) || v.lines || [];
          lines.forEach(function (line) {
            if (line.merchandiseId === WATER_GID) line.attributes = [PRESALE_ATTR];
          });
          opts = Object.assign({}, opts, { body: JSON.stringify(payload) });
        }
      } catch (err) {}
      return nativeFetch.call(this, url, opts);
    };

    var GATED = '#buy-btn, #sticky-buy-btn, #close-cta-subscribe, #shop-now-subscribe, .shop-now__media, .shop-now__onetime, .add-to-cart-btn, #cart-checkout';

    function cartHasWater() {
      try {
        var c = JSON.parse(localStorage.getItem('rockCart') || '{}');
        return (c.qty12pack || 0) > 0;
      } catch (err) { return true; }
    }

    function showPresaleNotice(onContinue) {
      var wrap = document.createElement('div');
      wrap.className = 'presale-notice';
      wrap.setAttribute('role', 'dialog');
      wrap.setAttribute('aria-modal', 'true');
      wrap.setAttribute('aria-labelledby', 'presale-title');
      wrap.innerHTML =
        '<style>' +
        '.presale-notice{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,24,32,.55)}' +
        '.presale-notice__card{background:#fff;max-width:420px;width:100%;border-radius:18px;padding:32px 28px 24px;text-align:center;font-family:inherit;color:#231f20;box-shadow:0 20px 60px rgba(0,0,0,.25)}' +
        '.presale-notice__eyebrow{margin:0 0 10px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#6b6560}' +
        '.presale-notice h2{margin:0 0 14px;font-size:26px;line-height:1.2;font-weight:600;color:#1b3a6b}' +
        '.presale-notice p{margin:0 0 12px;font-size:15px;line-height:1.6}' +
        '.presale-notice__ship{display:inline-block;margin:4px 0 16px;padding:8px 16px;border-radius:999px;background:#f8f2e1;color:#1b3a6b;font-weight:600;font-size:14px}' +
        '.presale-notice__small{font-size:13px!important;color:#6b6560}' +
        '.presale-notice__go{display:block;width:100%;margin-top:8px;padding:15px 20px;border:0;border-radius:999px;background:#1b3a6b;color:#fff;font-size:15px;font-weight:700;letter-spacing:.03em;cursor:pointer;font-family:inherit}' +
        '.presale-notice__no{display:block;width:100%;margin-top:8px;padding:10px;border:0;background:none;color:#6b6560;font-size:14px;cursor:pointer;font-family:inherit}' +
        '</style>' +
        '<div class="presale-notice__card">' +
        '<p class="presale-notice__eyebrow">Presale</p>' +
        '<h2 id="presale-title">This run is sold out.</h2>' +
        '<p>You can still order today. Presale orders ship with our next run of ROCK.</p>' +
        '<span class="presale-notice__ship">Ships ' + PRESALE.ship + '</span>' +
        '<p class="presale-notice__small">Your card is charged at checkout. Choosing Subscribe and save? Billing starts today and repeats on the schedule you pick, with your first delivery in ' + PRESALE.ship + '.</p>' +
        '<button type="button" class="presale-notice__go">Continue to presale</button>' +
        '<button type="button" class="presale-notice__no">Not now</button>' +
        '</div>';
      document.body.appendChild(wrap);
      var prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      function close() {
        wrap.remove();
        document.body.style.overflow = prevOverflow;
        document.removeEventListener('keydown', onKey);
      }
      function onKey(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      wrap.querySelector('.presale-notice__no').addEventListener('click', close);
      wrap.querySelector('.presale-notice__go').addEventListener('click', function () {
        presaleAck = true;
        try { sessionStorage.setItem(PRESALE_ACK_KEY, '1'); } catch (err) {}
        close();
        onContinue();
      });
      wrap.querySelector('.presale-notice__go').focus();
    }

    // Cart permalinks (homepage) carry the presale note as a cart attribute
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll('a[href*="/cart/48041430679793"]').forEach(function (a) {
        a.href += (a.href.indexOf('?') === -1 ? '?' : '&') + 'attributes[Presale]=' + encodeURIComponent(PRESALE_ATTR.value);
      });
    });

    document.addEventListener('click', function (e) {
      if (presaleAck) return;
      var el = e.target.closest && e.target.closest(GATED);
      if (!el) return;
      if (el.id === 'cart-checkout' && !cartHasWater()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      showPresaleNotice(function () { el.click(); });
    }, true);
  }

  // =========================
  // CART SYSTEM
  // =========================
  const CART_KEY = 'rockwater_cart';

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartUI();
  }

  // Expose addToCart globally for product page
  window.addToCart = function (item) {
    const cart = getCart();
    const existing = cart.find(function (c) { return c.id === item.id; });

    if (existing) {
      existing.quantity += item.quantity || 1;
    } else {
      cart.push({
        id: item.id,
        title: item.title,
        price: item.price,
        size: item.size,
        quantity: item.quantity || 1
      });
    }

    saveCart(cart);
    openCart();
  };

  function removeFromCart(id) {
    var cart = getCart().filter(function (item) { return item.id !== id; });
    saveCart(cart);
  }

  function updateCartUI() {
    var cart = getCart();
    var countEl = document.getElementById('cart-count');
    var itemsEl = document.getElementById('cart-items');
    var emptyEl = document.getElementById('cart-empty');
    var footerEl = document.getElementById('cart-footer');
    var totalEl = document.getElementById('cart-total');

    if (!countEl) return;

    // Update count badge
    var totalItems = cart.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    countEl.textContent = totalItems;
    if (totalItems > 0) {
      countEl.classList.remove('hidden');
    } else {
      countEl.classList.add('hidden');
    }

    // Update cart sidebar contents
    if (!itemsEl) return;

    if (cart.length === 0) {
      if (emptyEl) emptyEl.style.display = '';
      if (footerEl) footerEl.style.display = 'none';
      // Remove all cart items but keep the empty state
      var cartItemEls = itemsEl.querySelectorAll('.cart-item');
      cartItemEls.forEach(function (el) { el.remove(); });
      return;
    }

    if (emptyEl) emptyEl.style.display = 'none';
    if (footerEl) footerEl.style.display = '';

    // Remove existing cart item elements
    var existingItems = itemsEl.querySelectorAll('.cart-item');
    existingItems.forEach(function (el) { el.remove(); });

    // Build cart items
    var subtotal = 0;

    cart.forEach(function (item) {
      subtotal += item.price * item.quantity;

      var div = document.createElement('div');
      div.className = 'cart-item';

      div.innerHTML =
        '<div class="cart-item__image">' +
        '  <img src="images/product-lifestyle1.png" alt="ROCK Water" style="width: 50px; height: 65px; object-fit: cover; border-radius: 4px;">' +
        '</div>' +
        '<div class="cart-item__details">' +
        '  <span class="cart-item__name">' + item.title + '</span>' +
        '  <span class="cart-item__variant">' + item.size + '</span>' +
        '  <span class="cart-item__qty">Qty: ' + item.quantity + '</span>' +
        '  <button class="cart-item__remove" data-id="' + item.id + '">Remove</button>' +
        '</div>' +
        '<span class="cart-item__price">$' + (item.price * item.quantity).toFixed(2) + '</span>';

      itemsEl.appendChild(div);
    });

    // Subtotal
    if (totalEl) {
      totalEl.textContent = '$' + subtotal.toFixed(2);
    }

    // Bind remove buttons
    itemsEl.querySelectorAll('.cart-item__remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        removeFromCart(this.getAttribute('data-id'));
      });
    });
  }

  // =========================
  // CART SIDEBAR TOGGLE
  // =========================
  function openCart() {
    var sidebar = document.getElementById('cart-sidebar');
    var overlay = document.getElementById('cart-overlay');
    if (sidebar) sidebar.classList.add('active');
    if (overlay) overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    var sidebar = document.getElementById('cart-sidebar');
    var overlay = document.getElementById('cart-overlay');
    if (sidebar) sidebar.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  // =========================
  // HEADER SCROLL EFFECT
  // =========================
  function handleHeaderScroll() {
    var header = document.getElementById('header');
    if (!header) return;

    if (window.scrollY > 50) {
      header.classList.add('header--scrolled');
    } else {
      header.classList.remove('header--scrolled');
    }

    // Hide announcement bar after scrolling
    var bar = document.querySelector('.announcement-bar');
    if (bar) {
      if (window.scrollY > 50) {
        bar.classList.add('announcement-bar--hidden');
        document.body.classList.add('announcement-hidden');
      } else {
        bar.classList.remove('announcement-bar--hidden');
        document.body.classList.remove('announcement-hidden');
      }
    }
  }

  // =========================
  // MOBILE NAVIGATION
  // =========================
  function toggleMobileNav() {
    var mobileNav = document.getElementById('mobile-nav');
    var menuToggle = document.getElementById('menu-toggle');
    if (!mobileNav || !menuToggle) return;

    menuToggle.classList.toggle('active');
    mobileNav.classList.toggle('active');

    if (mobileNav.classList.contains('active')) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  // =========================
  // SCROLL ANIMATIONS
  // =========================
  function initScrollAnimations() {
    var fadeEls = document.querySelectorAll('.fade-in');
    if (!fadeEls.length) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    fadeEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  // =========================
  // SCROLL ZOOM EFFECT
  // =========================
  function initScrollZoom() {
    var zoomSection = document.getElementById('scroll-zoom');
    if (!zoomSection) return;

    var zoomText = zoomSection.querySelector('.scroll-zoom__text');
    if (!zoomText) return;

    var startScale = 1.8;
    var endScale = 1;

    function updateZoom() {
      var rect = zoomSection.getBoundingClientRect();
      var windowHeight = window.innerHeight;

      // Progress: 0 when top of section enters bottom of viewport
      //           1 when section is centered in viewport
      var sectionCenter = rect.top + rect.height / 2;
      var viewportCenter = windowHeight / 2;

      // Map: sectionCenter at windowHeight (just entered) → progress 0
      //      sectionCenter at viewportCenter (centered) → progress 1
      var progress = (windowHeight - sectionCenter) / (windowHeight - viewportCenter);
      progress = Math.max(0, Math.min(1, progress));

      // Smoothstep easing for a natural feel
      progress = progress * progress * (3 - 2 * progress);

      var scale = startScale - (startScale - endScale) * progress;
      zoomText.style.transform = 'scale(' + scale.toFixed(4) + ')';
    }

    window.addEventListener('scroll', updateZoom, { passive: true });
    updateZoom();
  }

  // =========================
  // INITIALIZE
  // =========================
  // =========================
  // GLOBAL CART ICON (all pages)
  // =========================
  function injectGlobalCartIcon() {
    // Cart icons are now baked into each page's HTML header (login + cart before
    // the hamburger). Nothing to inject at runtime. Keeping this as a no-op so
    // callers below don't error.
  }

  document.addEventListener('DOMContentLoaded', function () {
    injectGlobalCartIcon();

    // Cart UI
    updateCartUI();

    // Cart toggle
    var cartToggle = document.getElementById('cart-toggle');
    if (cartToggle) {
      cartToggle.addEventListener('click', openCart);
    }

    // Cart close
    var cartClose = document.getElementById('cart-close');
    if (cartClose) {
      cartClose.addEventListener('click', closeCart);
    }

    // Cart overlay close
    var cartOverlay = document.getElementById('cart-overlay');
    if (cartOverlay) {
      cartOverlay.addEventListener('click', closeCart);
    }

    // Mobile menu
    var menuToggle = document.getElementById('menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', toggleMobileNav);
    }

    // Header scroll
    handleHeaderScroll();
    window.addEventListener('scroll', handleHeaderScroll, { passive: true });

    // Scroll animations
    initScrollAnimations();

    // Scroll zoom effect
    initScrollZoom();

    // Close mobile nav on link click
    var mobileNavLinks = document.querySelectorAll('.mobile-nav a');
    mobileNavLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        var mobileNav = document.getElementById('mobile-nav');
        var menuBtn = document.getElementById('menu-toggle');
        if (mobileNav) mobileNav.classList.remove('active');
        if (menuBtn) menuBtn.classList.remove('active');
        document.body.style.overflow = '';
      });
    });


    // Ingredient tooltip — tap-to-toggle on mobile
    var tooltipTags = document.querySelectorAll('.product-detail__feature-tag[data-tooltip]');
    tooltipTags.forEach(function (tag) {
      var parent = tag.parentElement;
      var inlineEl = parent.querySelector('.tooltip-inline-text');
      if (!inlineEl) {
        inlineEl = document.createElement('div');
        inlineEl.className = 'tooltip-inline-text';
        parent.appendChild(inlineEl);
      }

      tag.addEventListener('click', function () {
        var wasActive = tag.classList.contains('tooltip-active');
        var localInline = tag.parentElement.querySelector('.tooltip-inline-text');
        tooltipTags.forEach(function (t) { t.classList.remove('tooltip-active'); });
        document.querySelectorAll('.tooltip-inline-text').forEach(function (el) {
          el.classList.remove('visible');
          el.textContent = '';
        });
        if (!wasActive) {
          tag.classList.add('tooltip-active');
          if (localInline) {
            localInline.textContent = tag.getAttribute('data-tooltip');
            localInline.classList.add('visible');
          }
        }
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.product-detail__feature-tag[data-tooltip]')) {
        tooltipTags.forEach(function (t) { t.classList.remove('tooltip-active'); });
        document.querySelectorAll('.tooltip-inline-text').forEach(function (el) {
          el.classList.remove('visible');
          el.textContent = '';
        });
      }
    });

    // ESC key closes cart and mobile nav
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeCart();
        var mobileNav = document.getElementById('mobile-nav');
        var menuBtn = document.getElementById('menu-toggle');
        if (mobileNav && mobileNav.classList.contains('active')) {
          mobileNav.classList.remove('active');
          if (menuBtn) menuBtn.classList.remove('active');
          document.body.style.overflow = '';
        }
      }
    });

    // Footer accordion on mobile
    var footerHeadings = document.querySelectorAll('.footer__heading');
    footerHeadings.forEach(function (heading) {
      heading.addEventListener('click', function () {
        if (window.innerWidth > 768) return;
        var links = heading.nextElementSibling;
        if (!links) return;
        var isOpen = links.classList.contains('open');

        // Close all others
        footerHeadings.forEach(function (h) {
          h.classList.remove('active');
          var l = h.nextElementSibling;
          if (l) l.classList.remove('open');
        });

        // Toggle clicked one
        if (!isOpen) {
          heading.classList.add('active');
          links.classList.add('open');
        }
      });
    });
  });
})();

/* ========== Reviews Carousel ========== */
(function() {
  var carousel = document.getElementById('reviews-carousel');
  if (!carousel) return;

  var track = carousel.querySelector('.reviews-carousel__track');
  var slides = track.querySelectorAll('.review-slide');
  var dotsContainer = document.getElementById('reviews-dots');
  var current = 0;
  var total = slides.length;
  var interval;

  // Build dots
  for (var i = 0; i < total; i++) {
    var dot = document.createElement('button');
    dot.className = 'reviews-carousel__dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', 'Go to review ' + (i + 1));
    dot.dataset.index = i;
    dot.addEventListener('click', function() {
      goTo(parseInt(this.dataset.index));
      resetAutoplay();
    });
    dotsContainer.appendChild(dot);
  }

  function goTo(index) {
    current = index;
    track.style.transform = 'translateX(-' + (current * 100) + '%)';
    var dots = dotsContainer.querySelectorAll('.reviews-carousel__dot');
    dots.forEach(function(d, j) {
      d.classList.toggle('active', j === current);
    });
  }

  function next() {
    goTo((current + 1) % total);
  }

  function resetAutoplay() {
    clearInterval(interval);
    interval = setInterval(next, 5000);
  }

  // Touch/swipe support
  var startX = 0;
  var deltaX = 0;
  track.addEventListener('touchstart', function(e) {
    startX = e.touches[0].clientX;
    deltaX = 0;
  }, { passive: true });
  track.addEventListener('touchmove', function(e) {
    deltaX = e.touches[0].clientX - startX;
  }, { passive: true });
  track.addEventListener('touchend', function() {
    if (Math.abs(deltaX) > 50) {
      if (deltaX < 0) goTo(Math.min(current + 1, total - 1));
      else goTo(Math.max(current - 1, 0));
      resetAutoplay();
    }
  });

  interval = setInterval(next, 5000);
})();

/* ========== Educational Accordion ========== */
document.addEventListener('DOMContentLoaded', function() {
  var items = document.querySelectorAll('.edu-accordion__item');
  if (!items.length) return;

  items.forEach(function(item) {
    var trigger = item.querySelector('.edu-accordion__trigger');
    if (!trigger) return;
    trigger.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      var isActive = item.classList.contains('active');

      // Close all
      items.forEach(function(i) {
        i.classList.remove('active');
      });

      // Open clicked if it wasn't already open
      if (!isActive) {
        item.classList.add('active');
      }
    });
  });

  // ===== Scroll-triggered Count-up =====
  var counterEls = document.querySelectorAll('.counter-number');
  if (counterEls.length && 'IntersectionObserver' in window) {
    var formatNumber = function (value, target) {
      // Preserve thousands separators for big numbers
      if (target >= 1000) return Math.round(value).toLocaleString();
      return Math.round(value).toString();
    };

    var animateCounter = function (el) {
      if (el.dataset.animated === 'true') return;
      el.dataset.animated = 'true';

      var target = parseFloat(el.dataset.target) || 0;
      var prefix = el.dataset.prefix || '';
      var suffix = el.dataset.suffix || '';
      // Scale duration with magnitude so 10,000 doesn't blur past — small numbers stay snappy.
      var magnitude = Math.max(1, Math.log10(Math.max(target, 1)));
      var duration = Math.min(3200, 900 + magnitude * 600); // ~900ms for 1, ~3200ms for 10k+
      var start = performance.now();

      // For static "0" values, just stamp and exit
      if (target === 0) {
        el.textContent = prefix + '0' + suffix;
        return;
      }

      var tick = function (now) {
        var elapsed = now - start;
        var progress = Math.min(elapsed / duration, 1);
        // ease-out cubic
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = target * eased;
        el.textContent = prefix + formatNumber(current, target) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    counterEls.forEach(function (el) { counterObserver.observe(el); });
  }

  // ===== Rotating fun-fact ticker — cycles through facts while visible =====
  var factTextEl = document.getElementById('fact-ticker-text');
  if (factTextEl && 'IntersectionObserver' in window) {
    var facts = [
      'Spring water supports muscle function and cellular hydration, key for active lifestyles.',
      'Most tap water is treated with chlorine and fluoride. Spring water gives you hydration without the additives.',
      'Hydration plays a real role in focus and creativity. Small upgrades to your water add up.',
      'Even mild dehydration can affect mood, energy, and concentration throughout the day.',
      'Plastic bottles take up to 450 years to decompose. Aluminum cans? 60 days.',
      '75% of all aluminum ever produced is still in use today.',
      'Every minute, around 1 million plastic bottles are bought worldwide.',
      'The average American uses 167 single-use plastic water bottles a year.',
      'Aluminum is infinitely recyclable. It never loses its quality.',
      'Microplastics have been found in 93% of bottled water samples tested.'
    ];
    var factIndex = 0;
    var rotateMs = 5000;
    var fadeMs = 400;
    var factTimer = null;

    var renderFact = function () {
      factTextEl.classList.add('is-fading');
      setTimeout(function () {
        factIndex = (factIndex + 1) % facts.length;
        factTextEl.textContent = facts[factIndex];
        factTextEl.classList.remove('is-fading');
      }, fadeMs);
    };

    var startFactRotation = function () {
      if (factTimer) return;
      factTimer = setInterval(renderFact, rotateMs);
    };
    var stopFactRotation = function () {
      if (!factTimer) return;
      clearInterval(factTimer);
      factTimer = null;
    };

    var factObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) startFactRotation();
        else stopFactRotation();
      });
    }, { threshold: 0.2 });

    factObserver.observe(factTextEl);
  }
});

/* ========== Announcement Bar — runs on every page ========== */
document.addEventListener('DOMContentLoaded', function () {
  var announcementEl = document.getElementById('announcement-text');
  if (!announcementEl) return;
  var announcements = [
    'Now shipping nationwide',
    'Proud product of the USA'
  ];
  var aIndex = 0;
  setInterval(function () {
    announcementEl.classList.add('is-fading');
    setTimeout(function () {
      aIndex = (aIndex + 1) % announcements.length;
      announcementEl.textContent = announcements[aIndex];
      announcementEl.classList.remove('is-fading');
    }, 350);
  }, 4500);
});

/* ========== Community Email Modal — once per visitor ========== */
document.addEventListener('DOMContentLoaded', function () {
  var DISMISSED_KEY = 'rockwater_community_modal_dismissed';
  // Don't re-show if already dismissed or subscribed
  var forced = /[?&]offer=1/.test(window.location.search);
  if (localStorage.getItem(DISMISSED_KEY) === 'true' && !forced) return;

  // Skip on checkout-like pages and retailer-only pages
  var path = (window.location.pathname || '').toLowerCase();
  if (/cart|checkout|thank|wholesale-subscribe/.test(path)) return;

  // Build modal markup
  var modal = document.createElement('div');
  modal.className = 'community-modal';
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = ''
    + '<div class="community-modal__overlay" data-close></div>'
    + '<div class="community-modal__card" role="dialog" aria-modal="true" aria-labelledby="community-modal-title">'
    +   '<button class="community-modal__close" type="button" aria-label="Close" data-close>&times;</button>'
    +   '<div class="community-modal__image" aria-hidden="true"></div>'
    +   '<div class="community-modal__body">'
    +     '<h2 class="community-modal__title" id="community-modal-title">10% off</h2>'
    +     '<p class="community-modal__sub">Your first order</p>'
    +     '<form class="community-modal__form" method="POST">'
    +       '<input type="email" name="email" class="community-modal__input" placeholder="Your email" aria-label="Email address" autocomplete="email" required>'
    +       '<button type="submit" class="community-modal__submit">Get my 10% off</button>'
    +     '</form>'
    +     '<p class="community-modal__small">By signing up you agree to get emails from Rock. <a href="/privacy.html">Privacy</a></p>'
    +     '<button type="button" class="community-modal__decline" data-close>No thanks</button>'
    +   '</div>'
    + '</div>';
  document.body.appendChild(modal);

  function dismiss() {
    try { localStorage.setItem(DISMISSED_KEY, 'true'); } catch (e) {}
    modal.classList.remove('community-modal--open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function open() {
    if (modal.classList.contains('community-modal--open')) return;
    modal.classList.add('community-modal--open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  // Close handlers
  modal.querySelectorAll('[data-close]').forEach(function (el) {
    el.addEventListener('click', dismiss);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('community-modal--open')) {
      dismiss();
    }
  });

  // Submit to Klaviyo (DTC Newsletter list) → triggers Welcome Series flow
  var KLAVIYO_PUBLIC_KEY = 'VdzwjP';
  var KLAVIYO_LIST_ID = 'Ywwwa6';
  var form = modal.querySelector('.community-modal__form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var emailInput = form.querySelector('input[type="email"]');
    var email = (emailInput.value || '').trim();
    if (!email) return;

    var submitBtn = form.querySelector('.community-modal__submit');
    submitBtn.disabled = true;
    var originalText = submitBtn.textContent;
    submitBtn.textContent = 'Sending...';

    fetch('https://a.klaviyo.com/client/subscriptions/?company_id=' + KLAVIYO_PUBLIC_KEY, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'revision': '2024-02-15'
      },
      body: JSON.stringify({
        data: {
          type: 'subscription',
          attributes: {
            custom_source: 'Community Modal (drinkrockwater.com)',
            profile: {
              data: {
                type: 'profile',
                attributes: { email: email }
              }
            }
          },
          relationships: {
            list: { data: { type: 'list', id: KLAVIYO_LIST_ID } }
          }
        }
      })
    }).then(function (r) {
      if (r.ok || r.status === 202) {
        klaviyoIdentify(email);
        try { localStorage.setItem(DISMISSED_KEY, 'true'); } catch (err) {}
        modal.querySelector('.community-modal__title').textContent = 'Thank you';
        modal.querySelector('.community-modal__sub').textContent = 'Check your email for your code';
        form.remove();
        modal.querySelector('.community-modal__small').remove();
        modal.querySelector('.community-modal__decline').textContent = 'Keep shopping';
      } else {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
      }
    }).catch(function () {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    });
  });

  // Trigger logic: exit-intent on desktop, 15s timer fallback on mobile/touch
  var isTouch = window.matchMedia('(hover: none)').matches || 'ontouchstart' in window;
  var triggered = false;
  function trigger() {
    if (triggered || modal.classList.contains('community-modal--open')) return;
    // Never cover the cart, a product view or the presale notice
    if (document.querySelector('.cart-drawer--open, .presale-notice, dialog[open]')) { setTimeout(trigger, 5000); return; }
    triggered = true;
    open();
  }

  if (forced) {
    trigger();
  } else if (isTouch) {
    setTimeout(trigger, 15000);
  } else {
    // Exit intent: mouse leaves through the top of the viewport
    var exitHandler = function (e) {
      if (e.clientY <= 0) trigger();
    };
    document.addEventListener('mouseout', exitHandler);
    // Fallback: 25s timer even on desktop in case they never trigger exit
    setTimeout(trigger, 25000);
  }
});

/* ========== Footer Newsletter Forms → Klaviyo ========== */
(function () {
  var KLAVIYO_PUBLIC_KEY = 'VdzwjP';
  var KLAVIYO_LIST_ID = 'Ywwwa6';

  function bindFooterForm(form) {
    if (form.dataset.klaviyoBound === 'true') return;
    form.dataset.klaviyoBound = 'true';

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var emailInput = form.querySelector('input[type="email"]');
      var email = emailInput ? (emailInput.value || '').trim() : '';
      if (!email) return;

      var submitBtn = form.querySelector('button[type="submit"]');
      var originalText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }

      fetch('https://a.klaviyo.com/client/subscriptions/?company_id=' + KLAVIYO_PUBLIC_KEY, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'revision': '2024-02-15'
        },
        body: JSON.stringify({
          data: {
            type: 'subscription',
            attributes: {
              custom_source: 'Footer Newsletter (drinkrockwater.com)',
              profile: {
                data: {
                  type: 'profile',
                  attributes: { email: email }
                }
              }
            },
            relationships: {
              list: { data: { type: 'list', id: KLAVIYO_LIST_ID } }
            }
          }
        })
      }).then(function (r) {
        if (r.ok || r.status === 202) {
          klaviyoIdentify(email);
          if (submitBtn) submitBtn.textContent = 'Subscribed!';
          if (emailInput) emailInput.value = '';
        } else {
          if (submitBtn) { submitBtn.textContent = originalText; submitBtn.disabled = false; }
        }
      }).catch(function () {
        if (submitBtn) { submitBtn.textContent = originalText; submitBtn.disabled = false; }
      });
    });
  }

  function initAll() {
    document.querySelectorAll('.footer__newsletter-form').forEach(bindFooterForm);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();

/* ========== Smooth scrolling: rest videos and moving strips while off screen ========== */
document.addEventListener('DOMContentLoaded', function () {
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var el = e.target;
      if (el.tagName !== 'VIDEO') { el.classList.toggle('is-offscreen', !e.isIntersecting); return; }
      if (!e.isIntersecting) { el.pause(); return; }
      var p = el.play(); if (p && p.catch) p.catch(function () {});
    });
  }, { rootMargin: '200px 0px' });
  document.querySelectorAll('video[autoplay][loop][muted], .marquee, .filmstrip').forEach(function (el) { io.observe(el); });
});
// Background music, loaded as soon as the page is built.
(function (src) {
  function add() { var s = document.createElement('script'); s.src = src.replace('main.js', 'music.js'); document.body.appendChild(s); }
  if (document.readyState !== 'loading') add(); else document.addEventListener('DOMContentLoaded', add);
})(document.currentScript.src);
