document.addEventListener('DOMContentLoaded', async () => {
  let isAdmin = false;
  try {
    if (typeof sb !== 'undefined') {
      const { data } = await sb.auth.getSession();
      isAdmin = Boolean(data?.session);
    }
  } catch (_) {}

  const allProducts = await getAllProducts();
  const grid = document.getElementById('shopProductGrid');
  const searchInput = document.getElementById('shopSearchInput');
  const sortSelect = document.getElementById('shopSortSelect');
  const pills = document.querySelectorAll('.filter-pill');

  let activeCategory = 'ALL';

  function renderShop() {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const sortBy = sortSelect?.value || 'newest';

    let filtered = allProducts.filter((p) => {
      const matchesCat =
        activeCategory === 'ALL' ||
        (p.category || '').toUpperCase() === activeCategory;
      const matchesQuery =
        !query ||
        (p.name || '').toLowerCase().includes(query) ||
        (p.description || '').toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });

    if (sortBy === 'price-asc') {
      filtered.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      filtered.sort((a, b) => Number(b.price) - Number(a.price));
    }

    if (filtered.length === 0) {
      grid.style.display = 'block';
      grid.innerHTML = isAdmin
        ? `
          <div class="empty-showcase">
            <h3>No Pieces Found</h3>
            <p>We are out of stock or items have not been added.</p>
            <a href="admin.html" class="btn-outline-crimson">Manage Catalogue</a>
          </div>
        `
        : `
          <div class="empty-showcase">
            <h3>No Pieces Found</h3>
            <p>We are out of stock or items have not been added.</p>
          </div>
        `;
      return;
    }

    grid.style.display = 'grid';
    grid.innerHTML = filtered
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
        const item = filtered.find((x) => x.id === card.dataset.id);
        if (item) openProductModal(item);
      });
    });
  }

  pills.forEach((btn) => {
    btn.addEventListener('click', () => {
      pills.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category;
      renderShop();
    });
  });

  if (searchInput) searchInput.addEventListener('input', renderShop);
  if (sortSelect) sortSelect.addEventListener('change', renderShop);

  renderShop();
});