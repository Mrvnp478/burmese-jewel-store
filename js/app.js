function showToast(msg) {
  let el = document.getElementById('globalToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'globalToast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

function buildWhatsAppUrl(product) {
  const { whatsapp } = getSettings();
  const cleanPhone = String(whatsapp || '').replace(/\D/g, '');
  if (!cleanPhone) return '#';
  const text = product
    ? `Hi Burmese Jewel! I'm interested in purchasing "${product.name}" (${formatPrice(product.price)}). Is it available?`
    : `Hi Burmese Jewel! I'd love to inquire about your jewelry collection.`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

function syncContactLinks() {
  const { instagram } = getSettings();
  document.querySelectorAll('[data-wa-link]').forEach((a) => {
    a.href = buildWhatsAppUrl(null);
  });
  document.querySelectorAll('[data-ig-link]').forEach((a) => {
    if (instagram) {
      a.href = instagram;
    } else {
      a.removeAttribute('href');
    }
  });
}

async function openProductModal(product) {
  const modal = document.getElementById('productModal');
  if (!modal) return;

  await loadSettingsFromDB();
  syncContactLinks();

  document.getElementById('modalImg').src = product.image || '';
  document.getElementById('modalImg').alt = product.name;
  document.getElementById('modalCategory').textContent = product.category || 'FINE JEWELRY';
  document.getElementById('modalTitle').textContent = product.name;
  document.getElementById('modalPrice').textContent = formatPrice(product.price);

  const sizePrefix = product.sizes ? `Available Sizes: ${product.sizes}\n\n` : '';
  document.getElementById('modalDesc').textContent =
    sizePrefix + (product.description || 'Handcrafted Burmese gemstone and sterling silver piece.');

  const buyBtn = document.getElementById('modalBuyBtn');
  if (product.soldOut) {
    buyBtn.textContent = 'SOLD OUT — INQUIRE RESTOCK';
  } else {
    buyBtn.textContent = 'BUY NOW VIA WHATSAPP';
  }
  buyBtn.href = buildWhatsAppUrl(product);
  modal.classList.add('open');
}

async function initSharedUI() {
  await loadSettingsFromDB();
  syncContactLinks();

  const modal = document.getElementById('productModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  if (modal && closeBtn) {
    closeBtn.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
  }

  const newsForm = document.getElementById('newsletterForm');
  if (newsForm) {
    newsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsForm.querySelector('input');
      if (input && input.value.trim()) {
        input.value = '';
        const btn = newsForm.querySelector('button');
        if (btn) btn.textContent = '✓ SUBSCRIBED';
        showToast('Thank you for subscribing to Burmese Jewel.');
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', initSharedUI);

function renderProductMedia(product) {
  const imgs = (Array.isArray(product.images) && product.images.length > 0)
    ? product.images
    : [product.image || product.image_url].filter(Boolean);

  if (imgs.length <= 1) {
    return `<img src="${imgs[0] || ''}" alt="${escapeHtml(product.name || '')}" loading="lazy" />`;
  }

  return `
    <div class="product-carousel" data-index="0">
      <div class="carousel-track">
        ${imgs.map((src, i) => `
          <img src="${src}" alt="${escapeHtml(product.name || '')} (${i + 1})" class="carousel-slide ${i === 0 ? 'active' : ''}" loading="lazy" />
        `).join('')}
      </div>
      <button type="button" class="carousel-btn prev" aria-label="Previous photo" onclick="moveCarousel(event, this, -1)">&#8249;</button>
      <button type="button" class="carousel-btn next" aria-label="Next photo" onclick="moveCarousel(event, this, 1)">&#8250;</button>
      <div class="carousel-dots">
        ${imgs.map((_, i) => `<span class="dot ${i === 0 ? 'active' : ''}"></span>`).join('')}
      </div>
    </div>
  `;
}

window.moveCarousel = function (e, btn, step) {
  e.preventDefault();
  e.stopPropagation();
  const box = btn.closest('.product-carousel');
  const slides = box.querySelectorAll('.carousel-slide');
  const dots = box.querySelectorAll('.dot');
  let idx = (parseInt(box.dataset.index || '0', 10) + step + slides.length) % slides.length;
  box.dataset.index = idx;
  slides.forEach((s, i) => s.classList.toggle('active', i === idx));
  dots.forEach((d, i) => d.classList.toggle('active', i === idx));
};