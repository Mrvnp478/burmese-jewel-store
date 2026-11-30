document.addEventListener('DOMContentLoaded', async () => {
  // 1. Load uploaded Hero Banner
  const heroData = await getMedia('hero_banner');
  const heroImg = document.getElementById('heroBgImg');
  const heroHint = document.getElementById('heroUploadHint');
  if (heroData && heroImg) {
    heroImg.src = heroData;
    heroImg.style.display = 'block';
    if (heroHint) heroHint.style.display = 'none';
  }

  // 2. Render max 6 Featured Products
  const allProducts = await getAllProducts();
  const featured = allProducts.filter((p) => p.featured !== false).slice(0, 6);
  const grid = document.getElementById('homeProductGrid');
  const viewAllWrap = document.getElementById('viewAllWrap');

  if (grid) {
    if (featured.length === 0) {
      grid.style.display = 'block';
      grid.innerHTML = `
        <div class="empty-showcase">
          <h3>Your Showcase Awaits</h3>
          <p>No jewelry pieces have been uploaded yet. Open the Owner Studio to upload your hero banner and add up to 6 featured pieces for the main page.</p>
          <a href="admin.html" class="btn-crimson">Open Owner Studio</a>
        </div>
      `;
    } else {
      grid.innerHTML = featured
        .map(
          (p) => `
        <article class="product-card" data-id="${escapeHtml(p.id)}">
          <div class="product-img-frame">
            ${p.soldOut ? '<span class="sold-out-tag">Sold Out</span>' : ''}
            <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy" />
          </div>
          <h3 class="product-title">${escapeHtml(p.name)}</h3>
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

  // 3. Render 6-tile Instagram Strip
  const igStrip = document.getElementById('igStrip');
  if (igStrip) {
    const { instagram } = getSettings();
    let tilesHtml = '';
    for (let i = 1; i <= 6; i++) {
      const tileImg = await getMedia(`ig_tile_${i}`);
      if (tileImg) {
        tilesHtml += `
          <a href="${escapeHtml(instagram)}" target="_blank" rel="noopener" class="ig-tile">
            <img src="${tileImg}" alt="Burmese Jewel gallery ${i}" loading="lazy" />
          </a>
        `;
      } else {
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