document.addEventListener('DOMContentLoaded', async () => {
  // Check if an owner/admin is currently signed in via Supabase Auth
  let isAdmin = false;
  try {
    if (typeof sb !== 'undefined') {
      const { data } = await sb.auth.getSession();
      isAdmin = Boolean(data?.session);
    }
  } catch (_) {}

  // 1. Load uploaded Hero Banner (never flash upload hint to regular visitors)
  const heroData = await getMedia('hero_banner');
  const heroImg = document.getElementById('heroBgImg');
  const heroHint = document.getElementById('heroUploadHint');

  if (heroData && heroImg) {
    heroImg.src = heroData;
    heroImg.style.display = 'block';
    if (heroHint) heroHint.style.display = 'none';
  } else if (heroHint) {
    heroHint.style.display = isAdmin ? 'flex' : 'none';
  }

  // 2. Render max 6 Featured Products
  const allProducts = await getAllProducts();
  const featured = allProducts.filter((p) => p.featured !== false).slice(0, 6);
  const grid = document.getElementById('homeProductGrid');
  const viewAllWrap = document.getElementById('viewAllWrap');

  if (grid) {
    if (featured.length === 0) {
      grid.style.display = 'block';
      grid.innerHTML = isAdmin
        ? `
          <div class="empty-showcase">
            <h3>Your Showcase Awaits</h3>
            <p>No jewelry pieces have been uploaded yet. Open the Owner Studio to upload your hero banner and add up to 6 featured pieces for the main page.</p>
            <a href="admin.html" class="btn-crimson">Open Owner Studio</a>
          </div>
        `
        : `
          <div class="empty-showcase">
            <h3>Collection Coming Soon</h3>
            <p>We are out of stock or items have not been added.</p>
          </div>
        `;
    } else {
      grid.innerHTML = featured
        .map(
          (p) => `
        <article class="product-card" data-id="${escapeHtml(p.id)}">
          <div class="product-img-frame">
            ${p.soldOut ? '<span class="sold-out-tag">Sold Out</span>' : ''}
            ${renderProductMedia(p)}
          </div>
          <h3 class="product-title">${escapeHtml(p.name)}</h3>
          ${p.sizes ? `<p class="product-size">Size: ${escapeHtml(p.sizes)}</p>` : ''}
          <p class="product-price">${formatPrice(p.price)}</p>
        </article>
      `
        )
        .join('');

      grid.querySelectorAll('.product-card').forEach((card) => {
        card.addEventListener('click', () => {
          const item = featured.find((x) => x.id === card.dataset.id);
          if (item) openProductModal(item);
        });
      });

      if (viewAllWrap && allProducts.length > 0) {
        viewAllWrap.style.display = 'block';
      }
    }
  }

  // 3. Render 6-tile Gallery Strip (static photos, no Instagram redirect)
  const igStrip = document.getElementById('igStrip');
  if (igStrip) {
    let tilesHtml = '';
    for (let i = 1; i <= 6; i++) {
      const tileImg = await getMedia(`ig_tile_${i}`);
      if (tileImg) {
        tilesHtml += `
          <div class="ig-tile">
            <img src="${tileImg}" alt="Burmese Jewel gallery ${i}" loading="lazy" />
          </div>
        `;
      } else if (isAdmin) {
        tilesHtml += `
          <a href="admin.html" class="ig-tile">
            <span class="ig-placeholder">Slot ${i}<br/>Upload in Studio</span>
          </a>
        `;
      }
    }
    igStrip.innerHTML = tilesHtml;
  }
});