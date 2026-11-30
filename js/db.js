const SUPABASE_URL = 'https://wqjbrntuebkvsixjqmvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_6f_cjnLpneJygq9xsK5zAA_dENLkE6r';
const sb = window.supabase.createClient('https://wqjbrntuebkvsixjqmvn.supabase.co','sb_publishable_6f_cjnLpneJygq9xsK5zAA_dENLkE6r');

let cachedSettings = {
  whatsapp: '6580000000',
  instagram: 'https://instagram.com/burmese_jewel',
  currency: 'SGD'
};

async function loadSettingsFromDB() {
  const { data } = await sb.from('site_settings').select('*').eq('id', 1).single();
  if (data) cachedSettings = data;
  return cachedSettings;
}

function getSettings() {
  return cachedSettings;
}

async function saveSettings(partial) {
  cachedSettings = { ...cachedSettings, ...partial };
  await sb.from('site_settings').update({
    whatsapp: cachedSettings.whatsapp,
    instagram: cachedSettings.instagram,
    currency: cachedSettings.currency
  }).eq('id', 1);
  return cachedSettings;
}

function formatPrice(amount) {
  const { currency } = getSettings();
  return `${currency} $${(Number(amount) || 0).toFixed(2)}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function uploadImageToStorage(dataUrl, folder = 'items') {
  if (!dataUrl.startsWith('data:')) return dataUrl;
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.webp`;

  const { error } = await sb.storage.from('jewelry-images').upload(filePath, blob, {
    contentType: 'image/webp',
    upsert: true
  });
  if (error) throw error;

  const { data } = sb.storage.from('jewelry-images').getPublicUrl(filePath);
  return data.publicUrl;
}

async function getAllProducts() {
  await loadSettingsFromDB();
  const { data, error } = await sb
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return [];
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    price: row.price,
    category: row.category,
    description: row.description,
    featured: row.featured,
    soldOut: row.sold_out,
    image: row.image_url,
    createdAt: row.created_at
  }));
}

async function saveProduct(product) {
  const hostedUrl = await uploadImageToStorage(product.image, 'products');
  const { error } = await sb.from('products').upsert({
    id: product.id,
    name: product.name,
    price: product.price,
    category: product.category,
    description: product.description,
    featured: product.featured,
    sold_out: product.soldOut,
    image_url: hostedUrl,
    created_at: product.createdAt
  });
  if (error) throw error;
}

async function deleteProduct(id) {
  await sb.from('products').delete().eq('id', id);
}

async function getMedia(key) {
  const { data } = await sb.from('site_media').select('image_url').eq('key', key).single();
  return data ? data.image_url : null;
}

async function setMedia(key, dataUrl) {
  const hostedUrl = await uploadImageToStorage(dataUrl, 'media');
  await sb.from('site_media').upsert({ key, image_url: hostedUrl });
}

function compressImage(file, maxWidth = 1400, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}