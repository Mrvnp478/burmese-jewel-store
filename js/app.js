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
  const cleanPhone = String(whatsapp).replace(/\D/g, '');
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
    a.href = instagram || 'https://instagram.com/burmese_jewel';
  });
}

function openProductModal(product) {
  const modal = document.getElementById('productModal');
  if (!modal) return;
  document.getElementById('modalImg').src = product.image || '';
  document.getElementById('modalImg').alt = product.name;
  document.getElementById('modalCategory').textContent = product.category || 'FINE JEWELRY';
  document.getElementById('modalTitle').textContent = product.name;
  document.getElementById('modalPrice').textContent = formatPrice(product.price);
  document.getElementById('modalDesc').textContent =
    product.description || 'Handcrafted Burmese gemstone and sterling silver piece.';

  const buyBtn = document.getElementById('modalBuyBtn');
  if (product.soldOut) {
    buyBtn.textContent = 'SOLD OUT — INQUIRE RESTOCK';
  } else {
    buyBtn.textContent = 'BUY NOW VIA WHATSAPP';
  }
  buyBtn.href = buildWhatsAppUrl(product);
  modal.classList.add('open');
}

function initSharedUI() {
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