document.addEventListener('DOMContentLoaded', async () => {
  const loginGate = document.getElementById('loginGate');
  const studioPanel = document.getElementById('studioPanel');
  const loginForm = document.getElementById('loginForm');

  // Hide demo auto-fill button in live Supabase mode
  const autoFillBtn = document.getElementById('autoFillBtn');
  if (autoFillBtn) autoFillBtn.style.display = 'none';

  async function checkAuth() {
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      loginGate.style.display = 'none';
      studioPanel.style.display = 'block';
      await loadAdminData(session.user.email);
    } else {
      loginGate.style.display = 'block';
      studioPanel.style.display = 'none';
    }
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPass').value;

    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      showToast(error.message || 'Incorrect email or password');
    } else {
      await checkAuth();
      showToast('Signed in to Burmese Jewel Studio');
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await sb.auth.signOut();
    await checkAuth();
  });

  // Tab switching
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => (p.style.display = 'none'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.target).style.display = 'block';
    });
  });

  // Product Form Handling
  let currentImageData = '';
  const prodPhotoInput = document.getElementById('prodPhotoInput');
  const prodPreview = document.getElementById('prodPreview');

  prodPhotoInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    currentImageData = await compressImage(file, 1200, 0.85);
    prodPreview.src = currentImageData;
    prodPreview.style.display = 'block';
  });

  document.getElementById('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('prodEditId').value;
    const name = document.getElementById('prodName').value.trim();
    const price = parseFloat(document.getElementById('prodPrice').value);
    const category = document.getElementById('prodCategory').value;
    const description = document.getElementById('prodDesc').value.trim();
    const featured = document.getElementById('prodFeatured').checked;

    if (!currentImageData) {
      showToast('Please upload a jewelry photo first.');
      return;
    }

    showToast('Uploading & saving...');
    try {
      const existing = editId ? (await getAllProducts()).find((p) => p.id === editId) : null;
      const product = {
        id: editId || 'bj_' + Date.now(),
        name,
        price,
        category,
        description,
        featured,
        soldOut: existing ? existing.soldOut : false,
        image: currentImageData,
        createdAt: existing ? existing.createdAt : Date.now()
      };

      await saveProduct(product);
      resetProductForm();
      await renderAdminProducts();
      showToast(editId ? 'Piece updated!' : 'New piece published live!');
    } catch (err) {
      showToast('Upload failed: ' + err.message);
    }
  });

  document.getElementById('cancelEditBtn').addEventListener('click', resetProductForm);

  function resetProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('prodEditId').value = '';
    document.getElementById('prodFeatured').checked = true;
    document.getElementById('formHeading').textContent = 'Add New Jewelry Piece';
    document.getElementById('cancelEditBtn').style.display = 'none';
    currentImageData = '';
    prodPreview.style.display = 'none';
  }

  async function renderAdminProducts() {
    const list = await getAllProducts();
    const container = document.getElementById('adminProductList');
    if (list.length === 0) {
      container.innerHTML = '<p style="font-size:13px;color:var(--ink-muted);">No items uploaded yet.</p>';
      return;
    }
    container.innerHTML = list
      .map(
        (p) => `
      <div class="admin-item-row">
        <img src="${p.image}" alt="" class="admin-item-thumb" />
        <div class="admin-item-meta">
          <div style="font-size:12px;font-weight:600;color:var(--crimson);">${escapeHtml(p.name)}</div>
          <div style="font-size:12px;color:var(--ink-muted);margin:3px 0;">
            ${formatPrice(p.price)} · ${escapeHtml(p.category)}
            ${p.featured !== false ? '· <strong>Home</strong>' : ''}
            ${p.soldOut ? '· <span style="color:#A93232;">Sold Out</span>' : ''}
          </div>
          <div class="admin-item-actions" style="margin-top:6px;">
            <button type="button" class="mini-btn" data-act="edit" data-id="${p.id}">Edit</button>
            <button type="button" class="mini-btn" data-act="sold" data-id="${p.id}">${p.soldOut ? 'Restock' : 'Mark Sold'}</button>
            <button type="button" class="mini-btn danger" data-act="del" data-id="${p.id}">Delete</button>
          </div>
        </div>
      </div>
    `
      )
      .join('');

    container.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        const items = await getAllProducts();
        const item = items.find((x) => x.id === id);
        if (!item) return;

        if (act === 'del') {
          await deleteProduct(id);
          await renderAdminProducts();
          showToast('Item deleted.');
        } else if (act === 'sold') {
          item.soldOut = !item.soldOut;
          await saveProduct(item);
          await renderAdminProducts();
          showToast(item.soldOut ? 'Marked as Sold Out' : 'Restocked');
        } else if (act === 'edit') {
          document.getElementById('prodEditId').value = item.id;
          document.getElementById('prodName').value = item.name;
          document.getElementById('prodPrice').value = item.price;
          document.getElementById('prodCategory').value = item.category;
          document.getElementById('prodDesc').value = item.description || '';
          document.getElementById('prodFeatured').checked = item.featured !== false;
          currentImageData = item.image;
          prodPreview.src = item.image;
          prodPreview.style.display = 'block';
          document.getElementById('formHeading').textContent = 'Edit Jewelry Piece';
          document.getElementById('cancelEditBtn').style.display = 'inline-flex';
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });
  }

  // Hero & Instagram Strip Uploads
  document.getElementById('heroUploadInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    showToast('Uploading hero banner...');
    const dataUrl = await compressImage(file, 1800, 0.86);
    await setMedia('hero_banner', dataUrl);
    document.getElementById('heroAdminPreview').src = dataUrl;
    document.getElementById('heroAdminPreview').style.display = 'block';
    showToast('Hero banner updated!');
  });

  async function renderIgSlots() {
    const container = document.getElementById('igSlotsAdmin');
    let html = '';
    for (let i = 1; i <= 6; i++) {
      const existing = await getMedia(`ig_tile_${i}`);
      html += `
        <div class="ig-slot-card">
          <img src="${existing || ''}" id="igPrev_${i}" class="ig-slot-preview" alt="Slot ${i}" />
          <label class="mini-btn" style="display:inline-block;">
            Upload Slot ${i}
            <input type="file" accept="image/*" data-slot="${i}" style="display:none;" />
          </label>
        </div>
      `;
    }
    container.innerHTML = html;
    container.querySelectorAll('input[type="file"]').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const slot = inp.dataset.slot;
        showToast(`Uploading Slot ${slot}...`);
        const dataUrl = await compressImage(file, 800, 0.84);
        await setMedia(`ig_tile_${slot}`, dataUrl);
        document.getElementById(`igPrev_${slot}`).src = dataUrl;
        showToast(`Instagram Tile ${slot} saved!`);
      });
    });
  }

  // Store Settings & Password Update
  document.getElementById('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSettings({
      whatsapp: document.getElementById('setWhatsapp').value.trim(),
      currency: document.getElementById('setCurrency').value
    });

    const newPass = document.getElementById('setAdminPass').value.trim();
    if (newPass && newPass.length >= 6) {
      const { error } = await sb.auth.updateUser({ password: newPass });
      if (error) {
        showToast('Password update failed: ' + error.message);
        return;
      }
      document.getElementById('setAdminPass').value = '';
    }
    showToast('Settings & password updated!');
  });

  async function loadAdminData(userEmail) {
    await loadSettingsFromDB();
    const s = getSettings();
    document.getElementById('setWhatsapp').value = s.whatsapp;
    document.getElementById('setCurrency').value = s.currency;
    document.getElementById('setAdminEmail').value = userEmail;
    document.getElementById('setAdminEmail').readOnly = true;
    document.getElementById('setAdminPass').value = '';
    document.getElementById('setAdminPass').placeholder = 'Leave blank to keep current password (min 6 chars)';
    document.getElementById('setAdminPass').required = false;

    const hero = await getMedia('hero_banner');
    if (hero) {
      const prev = document.getElementById('heroAdminPreview');
      prev.src = hero;
      prev.style.display = 'block';
    }
    await renderAdminProducts();
    await renderIgSlots();
  }

  await checkAuth();
});