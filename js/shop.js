/* Shop landing: merch quick view and cart.
   Shares the 'rockCart' record with water.html, so one cart follows the shopper. */
(function () {
  var API = 'https://rock-1234314.myshopify.com/api/2025-01/graphql.json';
  var TOKEN = '03b89e7d424e00e12f09045648f5440a';
  var GID = 'gid://shopify/ProductVariant/';
  var ITEMS = {
    water: { id: GID + '48041430679793', qty: 'qty12pack', name: 'Spring Water', meta: '12 pack', price: 34, img: 'tile-can.webp' },
    hat: { id: GID + '48133051318513', qty: 'hatQty', name: 'Hat', meta: 'Navy', price: 55, img: 'tile-hat.webp', photos: ['shop-hat-beach.webp', 'shop-hat-golf.webp'] },
    cap: { id: GID + '48167020331249', qty: 'saunacapQty', name: 'Sauna Cap', meta: 'Gray', price: 40, img: 'tile-cap.webp', photos: ['shop-cap-tub.webp', 'shop-cap-sauna.webp', 'shop-cap-group.webp'] }
  };
  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) { return '$' + n.toFixed(2); };
  var drawer = $('cart-drawer'), overlay = $('shop-cart-overlay'), view = $('view');
  var cart = read(), busy = false, lastFocus = null;

  function read() {
    try { return JSON.parse(localStorage.getItem('rockCart')) || {}; } catch (e) { return {}; }
  }
  function gql(query, variables) {
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
      body: JSON.stringify({ query: query, variables: variables || {} })
    }).then(function (r) { return r.json(); });
  }
  function priceOf(key) {
    return key === 'water' && cart.activeSellingPlanId12pack && cart.subscriptionPrice12pack ? cart.subscriptionPrice12pack : ITEMS[key].price;
  }

  // Build a fresh Shopify cart for the new quantities, then keep what Shopify accepted
  function setQty(key, n) {
    if (busy) return Promise.resolve(false);
    busy = true;
    var next = Object.assign({}, cart);
    next[ITEMS[key].qty] = Math.max(0, n);
    var lines = Object.keys(ITEMS).filter(function (k) { return next[ITEMS[k].qty] > 0; }).map(function (k) {
      var line = { merchandiseId: ITEMS[k].id, quantity: next[ITEMS[k].qty] };
      if (k === 'water' && next.activeSellingPlanId12pack) line.sellingPlanId = next.activeSellingPlanId12pack;
      return line;
    });
    var job = !lines.length ? Promise.resolve(null) : gql('mutation($input: CartInput!) { cartCreate(input: $input) { cart { id checkoutUrl lines(first: 10) { nodes { quantity merchandise { ... on ProductVariant { id } } } } } userErrors { message } } }', { input: { lines: lines } }).then(function (res) {
      var c = res.data && res.data.cartCreate && res.data.cartCreate.cart;
      if (!c) throw new Error('cart');
      return c;
    });
    return job.then(function (c) {
      next.cartId = c ? c.id : null;
      next.checkoutUrl = c ? c.checkoutUrl : null;
      if (c) Object.keys(ITEMS).forEach(function (k) {
        next[ITEMS[k].qty] = c.lines.nodes.reduce(function (s, l) { return s + (l.merchandise.id === ITEMS[k].id ? l.quantity : 0); }, 0);
      });
      next.qty8pack = 0;
      next.savedAt = Date.now();
      cart = next;
      localStorage.setItem('rockCart', JSON.stringify(cart));
      busy = false; render(); return true;
    }).catch(function () {
      busy = false; render();
      alert('Something went wrong. Please try again.');
      return false;
    });
  }

  function render() {
    var total = 0, count = 0, html = '';
    Object.keys(ITEMS).forEach(function (k) {
      var it = ITEMS[k], n = cart[it.qty] || 0;
      if (!n) return;
      count += n; total += n * priceOf(k);
      html += '<div class="cart-drawer__item" style="display:flex"><div class="cart-drawer__item-img"><img src="images/fast/' + it.img + '" alt=""></div>' +
        '<div class="cart-drawer__item-info"><p class="cart-drawer__item-name">' + it.name + '</p><p class="cart-drawer__item-meta">' + it.meta + (k === 'water' && cart.activeSellingPlanId12pack ? ', monthly' : '') + '</p>' +
        '<div class="cart-qty-control"><button class="cart-qty-btn" data-set="' + k + '" data-n="' + (n - 1) + '" aria-label="One less ' + it.name + '"' + (n < 2 ? ' disabled' : '') + '>&minus;</button><span class="cart-qty-value">' + n + '</span><button class="cart-qty-btn" data-set="' + k + '" data-n="' + (n + 1) + '" aria-label="One more ' + it.name + '">+</button></div>' +
        '<button class="cart-drawer__remove" data-set="' + k + '" data-n="0">Remove</button></div>' +
        '<div class="cart-drawer__item-price">' + money(n * priceOf(k)) + '</div></div>';
    });
    $('shop-cart-lines').innerHTML = html || '<p class="shop-cart__empty">Your cart is empty</p>';
    $('shop-cart-footer').style.display = count ? '' : 'none';
    $('shop-cart-subtotal').textContent = money(total);
    var badge = $('header-cart-count');
    badge.textContent = count; badge.style.display = count ? 'flex' : 'none';
  }

  function openCart() {
    lastFocus = document.activeElement;
    drawer.classList.add('cart-drawer--open'); overlay.classList.add('cart-drawer__overlay--active');
    document.body.style.overflow = 'hidden'; $('shop-cart-close').focus();
  }
  function closeCart() {
    if (!drawer.classList.contains('cart-drawer--open')) return;
    drawer.classList.remove('cart-drawer--open'); overlay.classList.remove('cart-drawer__overlay--active');
    document.body.style.overflow = ''; if (lastFocus) lastFocus.focus();
  }

  function add(key, btn) {
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Adding';
    setQty(key, (cart[ITEMS[key].qty] || 0) + 1).then(function (ok) {
      btn.disabled = false; btn.textContent = label;
      if (ok) { if (view.open) view.close(); openCart(); }
    });
  }

  function show(key) {
    var it = ITEMS[key];
    $('view-photos').innerHTML = [it.img].concat(it.photos).map(function (p, i) { return '<img src="images/fast/' + p + '" alt="' + (i ? it.name + ', worn' : it.name) + '">'; }).join('');
    $('view-name').textContent = it.name; $('view-meta').textContent = it.meta; $('view-price').textContent = money(it.price);
    var b = $('view-add'); b.dataset.add = key; b.disabled = !!it.out; b.textContent = it.out ? 'Sold out' : 'Add to cart';
    view.showModal(); view.focus(); document.body.style.overflow = 'hidden'; strip.scrollLeft = 0; $('view-dots').innerHTML = strip.innerHTML.replace(/<img[^>]*>/g, '<i></i>'); mark(0);
  }
  view.addEventListener('close', function () { document.body.style.overflow = ''; });
  view.addEventListener('click', function (e) { if (e.target === view || e.target.closest('.view__close')) view.close(); });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-view],[data-set]');
    if (!t) return;
    if (t.dataset.add) add(t.dataset.add, t);
    else if (t.dataset.view) show(t.dataset.view);
    else setQty(t.dataset.set, +t.dataset.n);
  });
  // One photo at a time: swipe, arrows, arrow keys or a tap on the photo
  var strip = $('view-photos'), at = 0;
  function mark(i) { at = i; [].forEach.call($('view-dots').children, function (d, n) { d.className = n === i ? 'is-on' : ''; }); }
  function step(n) {
    var len = strip.children.length; if (len < 2) return;
    mark((at + n + len) % len);
    strip.scrollTo({ left: at * strip.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  var settle;
  strip.addEventListener('scroll', function () { clearTimeout(settle); settle = setTimeout(function () { if (strip.clientWidth) mark(Math.round(strip.scrollLeft / strip.clientWidth)); }, 120); }, { passive: true });
  view.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]');
    if (b) step(+b.dataset.step); else if (e.target.parentNode === strip) step(1);
  });
  view.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } });
  $('header-cart-btn').addEventListener('click', openCart);
  ['shop-cart-close', 'shop-cart-continue', 'shop-cart-overlay'].forEach(function (id) { $(id).addEventListener('click', closeCart); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });
  $('cart-checkout').addEventListener('click', function () { if (cart.checkoutUrl) window.location.href = cart.checkoutUrl; });
  window.addEventListener('pageshow', function () { cart = read(); render(); });

  if (window.rockPresale && window.rockPresale.on) document.querySelectorAll('[data-presale]').forEach(function (el) {
    el.textContent = 'Preorder, ships ' + window.rockPresale.ship; el.hidden = false;
  });

  // Live price and stock for merch
  gql('{ nodes(ids: ["' + ITEMS.hat.id + '","' + ITEMS.cap.id + '"]) { ... on ProductVariant { id availableForSale price { amount } } } }').then(function (res) {
    (res.data.nodes || []).forEach(function (v) {
      if (!v) return;
      var key = v.id === ITEMS.hat.id ? 'hat' : 'cap', card = document.querySelector('[data-item="' + key + '"]');
      ITEMS[key].price = +v.price.amount; ITEMS[key].out = !v.availableForSale;
      card.querySelector('.tile__price').textContent = ITEMS[key].out ? 'Sold out' : money(ITEMS[key].price).replace('.00', '');
    });
    render();
  }).catch(function () {});
  render();
})();
