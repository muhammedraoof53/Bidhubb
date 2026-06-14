// ── BidHub App ──
(function () {
  'use strict';

  // ── State ──
  const STATE = {
    db: null,
    currentUser: null,
    currentPage: 'home',
    activeCategory: 'All',
    searchQuery: '',
    timers: {},
    watchlist: new Set(),
  };

  // ── Emoji map for products ──
  const EMOJI = {
    laptop:  { icon: '💻', bg: 'linear-gradient(135deg,#1e1b4b,#312e81)' },
    watch:   { icon: '⌚', bg: 'linear-gradient(135deg,#1c1917,#44403c)' },
    gaming:  { icon: '🎮', bg: 'linear-gradient(135deg,#0f172a,#1e293b)' },
    art:     { icon: '🖼️', bg: 'linear-gradient(135deg,#1a0533,#2e1065)' },
    card:    { icon: '🃏', bg: 'linear-gradient(135deg,#1c0a00,#451a03)' },
    car:     { icon: '🚗', bg: 'linear-gradient(135deg,#0a0a0a,#1a1a1a)' },
    jewelry: { icon: '💍', bg: 'linear-gradient(135deg,#1c1a0d,#3d3415)' },
    fashion: { icon: '👗', bg: 'linear-gradient(135deg,#1a0a1a,#3b0764)' },
  };

  // ── Load DB ──
  async function loadDB() {
    try {
      const res = await fetch('data/db.json');
      STATE.db = await res.json();
      // Restore session
      const savedUser = sessionStorage.getItem('bidhub_user');
      if (savedUser) {
        const uid = parseInt(savedUser, 10);
        STATE.currentUser = STATE.db.users.find(u => u.id === uid) || null;
      }
      // Load watchlist
      const wl = localStorage.getItem('bidhub_watchlist');
      if (wl) STATE.watchlist = new Set(JSON.parse(wl));
      render();
    } catch (e) {
      console.error('Failed to load DB:', e);
      showToast('Failed to load product data.', 'error');
    }
  }

  // ── Render ──
  function render() {
    renderNav();
    renderPage(STATE.currentPage);
  }

  // ── Navigation ──
  function renderNav() {
    const authEl = document.getElementById('nav-auth');
    const userEl = document.getElementById('nav-user');

    if (STATE.currentUser) {
      authEl.classList.add('hidden');
      userEl.classList.remove('hidden');
      document.getElementById('nav-avatar').textContent = STATE.currentUser.avatar;
      document.getElementById('nav-username').textContent = STATE.currentUser.username;
      document.getElementById('nav-balance').textContent = `₹${STATE.currentUser.balance.toLocaleString()}`;
    } else {
      authEl.classList.remove('hidden');
      userEl.classList.add('hidden');
    }
  }

  function navigateTo(page) {
    STATE.currentPage = page;
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${page}`)?.classList.add('active');
    document.querySelectorAll('.nav-link[data-page]').forEach(l => {
      l.classList.toggle('active', l.dataset.page === page);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderPage(page);
  }

  function renderPage(page) {
    switch (page) {
      case 'home':      renderHome();      break;
      case 'auctions':  renderAuctions();  break;
      case 'dashboard': renderDashboard(); break;
      case 'watchlist': renderWatchlist(); break;
    }
  }

  // ── HOME PAGE ──
  function renderHome() {
    if (!STATE.db) return;
    renderFeatured();
    renderCategories('home-category-strip');
    renderProductGrid('home-product-grid', STATE.db.products.slice(0, 8));
  }

  function renderFeatured() {
    const p = STATE.db.products.find(p => p.featured) || STATE.db.products[0];
    if (!p) return;
    const el = document.getElementById('featured-product');
    if (!el) return;
    const emoji = EMOJI[p.image] || { icon: '📦', bg: '' };
    const seller = STATE.db.users.find(u => u.id === p.seller);
    el.innerHTML = `
      <div class="featured-text">
        <div class="featured-label">⭐ FEATURED AUCTION</div>
        <div class="featured-title">${p.title}</div>
        <div class="featured-desc">${p.description.substring(0,120)}…</div>
        <div style="margin-top:1rem;display:flex;gap:.75rem;flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="App.openProduct(${p.id})">🔥 Place Bid</button>
          <button class="btn btn-secondary" onclick="App.openProduct(${p.id})">View Details</button>
        </div>
      </div>
      <div class="featured-price-block">
        ${p.imageUrl
          ? `<div class="featured-photo"><img src="${p.imageUrl}" alt="${p.title.replace(/"/g,'')}" loading="lazy" onerror="this.parentElement.outerHTML='<div style=&quot;font-size:3rem;margin-bottom:.5rem;&quot;>${emoji.icon}</div>'"></div>`
          : `<div style="font-size:3rem;margin-bottom:.5rem;">${emoji.icon}</div>`}
        <div class="featured-price-label">CURRENT BID</div>
        <div class="featured-price">₹${p.currentBid.toLocaleString()}</div>
        <div style="margin-top:.5rem;font-size:.78rem;color:var(--text-dim);">${p.bids.length} bids · Ends ${timeLeft(p.endTime)}</div>
        <div style="margin-top:.25rem;font-size:.78rem;color:var(--text-dim);">by <span style="color:var(--text-mid)">${seller?.username || 'unknown'}</span></div>
      </div>
    `;
  }

  function renderCategories(containerId) {
    const el = document.getElementById(containerId);
    if (!el || !STATE.db) return;
    const cats = ['All', ...STATE.db.categories];
    el.innerHTML = cats.map(c => `
      <button class="category-chip${STATE.activeCategory === c ? ' active' : ''}"
        onclick="App.setCategory('${c}','${containerId}')">${c}</button>
    `).join('');
  }

  function renderProductGrid(containerId, products) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!products || products.length === 0) {
      el.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-state-icon">🔭</div>No products found in this galaxy.</div>`;
      return;
    }
    el.innerHTML = products.map(p => productCardHTML(p)).join('');
    // Start timers for cards
    products.forEach(p => startCardTimer(p));
  }

  function productMediaHTML(p, emoji) {
    if (p.imageUrl) {
      return `<img src="${p.imageUrl}" alt="${p.title.replace(/"/g,'')}" loading="lazy"
        onerror="this.parentElement.innerHTML='<div class=&quot;card-img-placeholder&quot; style=&quot;background:${emoji.bg}&quot;><span style=&quot;font-size:3.5rem&quot;>${emoji.icon}</span><span>${p.category.toUpperCase()}</span></div>'">`;
    }
    return `<div class="card-img-placeholder" style="background:${emoji.bg}">
        <span style="font-size:3.5rem">${emoji.icon}</span>
        <span>${p.category.toUpperCase()}</span>
      </div>`;
  }

  function productCardHTML(p) {
    const emoji = EMOJI[p.image] || { icon: '📦', bg: 'linear-gradient(135deg,#1e1b4b,#312e81)' };
    const seller = STATE.db.users.find(u => u.id === p.seller);
    const isWatched = STATE.watchlist.has(p.id);
    const isEndingSoon = timeLeftMs(p.endTime) < 3600000;
    return `
      <div class="product-card" onclick="App.openProduct(${p.id})">
        <div class="card-image">
          ${productMediaHTML(p, emoji)}
          ${p.featured ? `<span class="card-badge badge-featured">⭐ Featured</span>` : ''}
          ${isEndingSoon ? `<span class="card-badge badge-ending" style="top:${p.featured?'2.2rem':'.75rem'}">🔥 Ending Soon</span>` : ''}
          <div class="card-watch">👁 ${p.views.toLocaleString()}</div>
        </div>
        <div class="card-body">
          <div class="card-category">${p.category}</div>
          <div class="card-title">${p.title}</div>
          <div class="card-pricing">
            <div>
              <div class="card-bid-label">Current Bid</div>
              <div class="card-bid-amount">₹${p.currentBid.toLocaleString()}</div>
            </div>
            <div class="card-bid-count">${p.bids.length} bids</div>
          </div>
          <div class="card-timer" id="timer-${p.id}">
            ⏳ ${timeLeft(p.endTime)}
          </div>
          <div class="card-actions" onclick="event.stopPropagation()">
            <button class="btn btn-primary btn-sm" onclick="App.openProduct(${p.id})">Bid Now</button>
            <button class="btn btn-secondary btn-sm" onclick="App.toggleWatch(${p.id}, event)" id="watch-btn-${p.id}">
              ${isWatched ? '💜 Watching' : '♡ Watch'}
            </button>
          </div>
        </div>
      </div>`;
  }

  // ── AUCTIONS PAGE ──
  function renderAuctions() {
    if (!STATE.db) return;
    renderCategories('auctions-category-strip');
    let products = [...STATE.db.products];
    if (STATE.activeCategory !== 'All') {
      products = products.filter(p => p.category === STATE.activeCategory);
    }
    if (STATE.searchQuery) {
      const q = STATE.searchQuery.toLowerCase();
      products = products.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    renderProductGrid('auctions-product-grid', products);

    // Update count
    const countEl = document.getElementById('auctions-count');
    if (countEl) countEl.textContent = `${products.length} listings`;
  }

  // ── DASHBOARD ──
  function renderDashboard() {
    if (!STATE.currentUser) { navigateTo('home'); openLoginModal(); return; }
    const u = STATE.currentUser;

    // Profile card
    document.getElementById('dash-avatar').textContent = u.avatar;
    document.getElementById('dash-name').textContent = u.username;
    document.getElementById('dash-email').textContent = u.email;
    document.getElementById('dash-balance').textContent = `₹${u.balance.toLocaleString()}`;
    document.getElementById('dash-bids').textContent = u.bids;
    document.getElementById('dash-wins').textContent = u.wins;
    document.getElementById('dash-rating').textContent = u.rating;

    // Active bids
    const myBids = STATE.db.products.filter(p =>
      p.bids.some(b => b.userId === u.id)
    );
    const activeBidsEl = document.getElementById('dash-active-bids');
    if (myBids.length === 0) {
      activeBidsEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🌌</div>No active bids yet. Start bidding!</div>`;
    } else {
      activeBidsEl.innerHTML = myBids.map(p => {
        const myBid = [...p.bids].filter(b => b.userId === u.id).sort((a,b) => b.amount - a.amount)[0];
        const isLeading = p.bids[0].userId === u.id;
        return `
          <div class="activity-item">
            <div class="activity-icon bid">${EMOJI[p.image]?.icon || '📦'}</div>
            <div class="activity-text">
              <div style="font-weight:600;font-size:.88rem">${p.title.substring(0,40)}…</div>
              <div style="font-size:.78rem;color:var(--text-dim)">Your bid: <span style="color:var(--pulsar-bright);font-weight:700">₹${myBid.amount.toLocaleString()}</span>
                · <span style="color:${isLeading ? 'var(--success)' : 'var(--danger)'}">${isLeading ? '🟢 Leading' : '🔴 Outbid'}</span>
              </div>
            </div>
            <button class="btn btn-sm btn-secondary" onclick="App.openProduct(${p.id})">View</button>
          </div>`;
      }).join('');
    }

    // Watchlist summary
    const wlEl = document.getElementById('dash-watchlist-summary');
    const wlProducts = STATE.db.products.filter(p => STATE.watchlist.has(p.id));
    if (wlProducts.length === 0) {
      wlEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🔭</div>Nothing in your watchlist yet.</div>`;
    } else {
      wlEl.innerHTML = wlProducts.slice(0,4).map(p => `
        <div class="activity-item">
          <div class="activity-icon sell">${EMOJI[p.image]?.icon || '📦'}</div>
          <div class="activity-text">
            <div style="font-weight:600;font-size:.86rem">${p.title.substring(0,38)}…</div>
            <div style="font-size:.78rem;color:var(--text-dim)">Current: <span style="color:var(--pulsar-bright)">₹${p.currentBid.toLocaleString()}</span> · ${timeLeft(p.endTime)}</div>
          </div>
          <button class="btn btn-sm btn-primary" onclick="App.openProduct(${p.id})">Bid</button>
        </div>
      `).join('');
    }
  }

  // ── WATCHLIST PAGE ──
  function renderWatchlist() {
    if (!STATE.db) return;
    const products = STATE.db.products.filter(p => STATE.watchlist.has(p.id));
    renderProductGrid('watchlist-product-grid', products);
    document.getElementById('watchlist-count').textContent = `${products.length} items`;
  }

  // ── PRODUCT DETAIL MODAL ──
  window.App = window.App || {};

  App.openProduct = function (id) {
    const p = STATE.db.products.find(p => p.id === id);
    if (!p) return;
    const emoji = EMOJI[p.image] || { icon: '📦', bg: '' };
    const seller = STATE.db.users.find(u => u.id === p.seller);
    const isWatched = STATE.watchlist.has(p.id);
    const minBid = p.currentBid + 50;

    const modal = document.getElementById('modal-product');
    modal.innerHTML = `
      <div class="modal modal-lg">
        <button class="modal-close" onclick="App.closeModal('modal-product')">✕</button>
        <div class="detail-image" style="background:${emoji.bg}">${p.imageUrl
          ? `<img src="${p.imageUrl}" alt="${p.title.replace(/"/g,'')}" loading="lazy" onerror="this.parentElement.innerHTML='${emoji.icon}'">`
          : emoji.icon}</div>
        <div class="detail-meta">
          <span class="detail-tag">📁 ${p.category}</span>
          <span class="detail-tag">🔧 ${p.condition}</span>
          <span class="detail-tag">👁 ${p.views.toLocaleString()} views</span>
          <span class="detail-tag">💜 ${p.watchCount} watching</span>
          <span class="detail-tag" style="color:var(--text-dim)">Sold by: <strong style="color:var(--nova-bright)">${seller?.username || 'Unknown'}</strong></span>
        </div>
        <div class="detail-title">${p.title}</div>
        <div class="detail-desc">${p.description}</div>

        <div class="detail-pricing">
          <div>
            <div class="detail-price-item-label">STARTING PRICE</div>
            <div class="detail-price-item-value starting">₹${p.startingPrice.toLocaleString()}</div>
          </div>
          <div>
            <div class="detail-price-item-label">CURRENT BID</div>
            <div class="detail-price-item-value current">₹${p.currentBid.toLocaleString()}</div>
          </div>
          <div>
            <div class="detail-price-item-label">BUY NOW</div>
            <div class="detail-price-item-value buy-now">${p.buyNow ? '₹' + p.buyNow.toLocaleString() : '—'}</div>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.75rem;flex-wrap:wrap;gap:.5rem;">
          <div class="live-badge"><div class="live-dot"></div> ENDS ${timeLeft(p.endTime)}</div>
          <div style="font-size:.8rem;color:var(--text-dim)">${p.bids.length} bids placed</div>
        </div>

        <div id="bid-area-${p.id}">
          ${renderBidArea(p, minBid)}
        </div>

        <div class="bid-history">
          <div class="bid-history-title">📋 Bid History</div>
          ${p.bids.length === 0
            ? '<div style="color:var(--text-dim);font-size:.85rem;text-align:center;padding:1rem">No bids yet. Be the first!</div>'
            : p.bids.slice(0, 8).map((b, i) => {
                const bidder = STATE.db.users.find(u => u.id === b.userId);
                return `
                  <div class="bid-row">
                    <div class="bid-user">
                      ${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '  '}
                      ${bidder?.username || 'Anonymous'}
                    </div>
                    <div class="bid-amount">₹${b.amount.toLocaleString()}</div>
                    <div class="bid-time">${formatTime(b.time)}</div>
                  </div>`;
              }).join('')
          }
        </div>
      </div>`;

    openModal('modal-product');
  };

  function renderBidArea(p, minBid) {
    if (!STATE.currentUser) {
      return `
        <div style="background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1.25rem;text-align:center;margin-bottom:.75rem;">
          <div style="font-size:.9rem;color:var(--text-mid);margin-bottom:.75rem;">Sign in to place a bid on this item.</div>
          <button class="btn btn-primary" onclick="App.closeModal('modal-product');openLoginModal()">Login to Bid</button>
        </div>`;
    }
    const isSeller = STATE.currentUser.id === p.seller;
    if (isSeller) {
      return `<div style="background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1rem;text-align:center;color:var(--text-dim);font-size:.88rem;">You are the seller of this item.</div>`;
    }
    return `
      <div style="background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1.25rem;margin-bottom:.75rem;">
        <div style="font-size:.8rem;color:var(--text-dim);margin-bottom:.6rem;">Minimum next bid: <strong style="color:var(--pulsar-bright)">₹${minBid.toLocaleString()}</strong></div>
        <div class="bid-input-row">
          <div class="bid-input-prefix">₹</div>
          <input type="number" id="bid-amount-${p.id}" class="form-input" placeholder="${minBid}" min="${minBid}" value="${minBid}">
        </div>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;">
          <button class="btn btn-primary" style="flex:1" onclick="App.placeBid(${p.id})">🚀 Place Bid</button>
          ${p.buyNow ? `<button class="btn btn-success" onclick="App.buyNow(${p.id})">⚡ Buy Now ₹${p.buyNow.toLocaleString()}</button>` : ''}
        </div>
        <div style="margin-top:.5rem;font-size:.75rem;color:var(--text-dim)">Your balance: <span style="color:var(--stardust)">₹${STATE.currentUser.balance.toLocaleString()}</span></div>
      </div>`;
  }

  App.placeBid = function (productId) {
    if (!STATE.currentUser) { openLoginModal(); return; }
    const p = STATE.db.products.find(p => p.id === productId);
    if (!p) return;
    const input = document.getElementById(`bid-amount-${productId}`);
    const amount = parseInt(input?.value || 0, 10);
    const minBid = p.currentBid + 50;

    if (amount < minBid) {
      showToast(`Bid must be at least ₹${minBid.toLocaleString()}`, 'error');
      return;
    }
    if (amount > STATE.currentUser.balance) {
      showToast('Insufficient balance for this bid.', 'error');
      return;
    }
    if (p.seller === STATE.currentUser.id) {
      showToast('You cannot bid on your own listing.', 'error');
      return;
    }

    // Apply bid
    p.bids.unshift({ userId: STATE.currentUser.id, amount, time: new Date().toISOString() });
    p.currentBid = amount;
    STATE.currentUser.bids += 1;

    showToast(`🚀 Bid of ₹${amount.toLocaleString()} placed successfully!`, 'success');
    App.openProduct(productId); // refresh modal
    renderPage(STATE.currentPage);
  };

  App.buyNow = function (productId) {
    if (!STATE.currentUser) { openLoginModal(); return; }
    const p = STATE.db.products.find(p => p.id === productId);
    if (!p || !p.buyNow) return;
    if (STATE.currentUser.balance < p.buyNow) {
      showToast('Insufficient balance.', 'error');
      return;
    }
    STATE.currentUser.balance -= p.buyNow;
    STATE.currentUser.wins += 1;
    showToast(`⚡ You bought "${p.title.substring(0,30)}…" for ₹${p.buyNow.toLocaleString()}!`, 'success');
    App.closeModal('modal-product');
    renderNav();
    renderPage(STATE.currentPage);
  };

  App.toggleWatch = function (productId, event) {
    if (event) event.stopPropagation();
    if (STATE.watchlist.has(productId)) {
      STATE.watchlist.delete(productId);
      showToast('Removed from watchlist', 'info');
    } else {
      STATE.watchlist.add(productId);
      showToast('Added to watchlist 💜', 'success');
    }
    localStorage.setItem('bidhub_watchlist', JSON.stringify([...STATE.watchlist]));
    renderPage(STATE.currentPage);
  };

  App.setCategory = function (cat, stripId) {
    STATE.activeCategory = cat;
    renderCategories(stripId);
    renderPage(STATE.currentPage);
  };

  // ── TIMERS ──
  function timeLeftMs(endTime) {
    return new Date(endTime) - new Date();
  }

  function timeLeft(endTime) {
    const ms = timeLeftMs(endTime);
    if (ms <= 0) return 'Ended';
    const d = Math.floor(ms / 86400000);
    const h = Math.floor((ms % 86400000) / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    if (d > 0) return `${d}d ${h}h left`;
    if (h > 0) return `${h}h ${m}m left`;
    return `${m}m ${s}s left`;
  }

  function startCardTimer(p) {
    const el = () => document.getElementById(`timer-${p.id}`);
    if (STATE.timers[p.id]) return;
    STATE.timers[p.id] = setInterval(() => {
      const timerEl = el();
      if (timerEl) {
        const tl = timeLeft(p.endTime);
        const urgent = timeLeftMs(p.endTime) < 3600000;
        timerEl.textContent = `⏳ ${tl}`;
        timerEl.className = `card-timer${urgent ? ' timer-urgent' : ''}`;
      }
    }, 1000);
  }

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
    } catch { return iso; }
  }

  // ── AUTH ──
  window.openLoginModal = function () {
    document.getElementById('modal-login').classList.add('open');
    clearAuthErrors();
  };

  window.openRegisterModal = function () {
    document.getElementById('modal-login').classList.remove('open');
    document.getElementById('modal-register').classList.add('open');
    clearAuthErrors();
  };

  function clearAuthErrors() {
    document.querySelectorAll('.form-error').forEach(e => e.textContent = '');
  }

  App.login = function () {
    const email = document.getElementById('login-email').value.trim();
    const pass  = document.getElementById('login-pass').value;
    const errEl = document.getElementById('login-error');

    if (!email || !pass) { errEl.textContent = 'Please fill in all fields.'; return; }
    const user = STATE.db.users.find(u => u.email === email && u.password === pass);
    if (!user) { errEl.textContent = 'Invalid email or password.'; return; }

    STATE.currentUser = user;
    sessionStorage.setItem('bidhub_user', user.id);
    App.closeModal('modal-login');
    showToast(`Welcome back, ${user.username}! 🚀`, 'success');
    render();
  };

  App.register = function () {
    const username = document.getElementById('reg-username').value.trim();
    const email    = document.getElementById('reg-email').value.trim();
    const pass     = document.getElementById('reg-pass').value;
    const pass2    = document.getElementById('reg-pass2').value;
    const errEl    = document.getElementById('reg-error');

    if (!username || !email || !pass || !pass2) { errEl.textContent = 'Please fill in all fields.'; return; }
    if (pass !== pass2) { errEl.textContent = 'Passwords do not match.'; return; }
    if (pass.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; return; }
    if (STATE.db.users.find(u => u.email === email)) { errEl.textContent = 'Email already registered.'; return; }
    if (STATE.db.users.find(u => u.username === username)) { errEl.textContent = 'Username already taken.'; return; }

    const newUser = {
      id: STATE.db.users.length + 1,
      username, email, password: pass,
      avatar: username.substring(0,2).toUpperCase(),
      balance: 1000,
      rating: 5.0,
      bids: 0,
      wins: 0
    };
    STATE.db.users.push(newUser);
    STATE.currentUser = newUser;
    sessionStorage.setItem('bidhub_user', newUser.id);
    App.closeModal('modal-register');
    showToast(`Account created! Welcome to BidHub, ${username}! 🎉`, 'success');
    render();
  };

  App.logout = function () {
    STATE.currentUser = null;
    sessionStorage.removeItem('bidhub_user');
    navigateTo('home');
    showToast('Logged out. See you in the cosmos! 🌌', 'info');
    render();
  };

  // ── MODALS ──
  function openModal(id) {
    document.getElementById(id)?.classList.add('open');
  }
  App.closeModal = function (id) {
    document.getElementById(id)?.classList.remove('open');
  };

  // Close on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });

  // ── SEARCH ──
  window.handleSearch = function (e) {
    STATE.searchQuery = e.target.value.trim();
    if (STATE.searchQuery && STATE.currentPage !== 'auctions') {
      navigateTo('auctions');
    } else {
      renderPage(STATE.currentPage);
    }
  };

  // ── TOAST ──
  function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-msg">${msg}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">✕</button>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'toastOut .35s forwards';
      setTimeout(() => toast.remove(), 350);
    }, 3500);
  }
  window.showToast = showToast;

  // ── INIT ──
  loadDB();

})();

  // ── Expose globals for inline handlers ──
  window._navigateTo = navigateTo;
  window._renderAuctions = function() { renderPage('auctions'); };

  // Patch sort to use exposed render
  App.sortProducts = function(val) {
    if (!STATE.db) return;
    const products = STATE.db.products;
    if (val === 'price-asc')   products.sort((a,b) => a.currentBid - b.currentBid);
    else if (val === 'price-desc') products.sort((a,b) => b.currentBid - a.currentBid);
    else if (val === 'ending') products.sort((a,b) => new Date(a.endTime) - new Date(b.endTime));
    else if (val === 'bids')   products.sort((a,b) => b.bids.length - a.bids.length);
    else products.sort((a,b) => (b.featured?1:0)-(a.featured?1:0));
    renderPage('auctions');
  };

  // Expose DB for listing creation
  Object.defineProperty(window, '_bidhubDB', { get: () => STATE.db });
  Object.defineProperty(window, '_renderAuctions', { get: () => () => renderPage('auctions'), configurable: true });

