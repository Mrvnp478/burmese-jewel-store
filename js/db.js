const SUPABASE_URL = 'https://wqjbrntuebkvsixjqmvn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_6f_cjnLpneJygq9xsK5zAA_dENLkE6r';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let cachedSettings = {
  id: 1,
  whatsapp: '',
  instagram: '',
  currency: 'SGD'
};

let settingsPromise = null;

async function loadSettingsFromDB() {
  if (!settingsPromise) {
    settingsPromise = sb
      .from('site_settings')
      .select('*')
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('Settings load error:', error);
        if (data) {
          cachedSettings = {
            id: data.id,
            whatsapp: data.whatsapp || data.whatsapp_number || '',
            instagram: data.instagram || '',
            currency: data.currency || 'SGD'
          };
        }
        return cachedSettings;
      })
      .catch((err) => {
        console.error('Settings fetch failed:', err);
        return cachedSettings;
      });
  }
  return settingsPromise;
}

function getSettings() {
  return cachedSettings;
}

async function saveSettings(partial) {
  cachedSettings = { ...cachedSettings, ...partial };
  const { error } = await sb.from('site_settings').upsert({
    id: cachedSettings.id || 1,
    whatsapp: cachedSettings.whatsapp,
    instagram: cachedSettings.instagram,
    currency: cachedSettings.currency
  });
  if (error) throw error;
  settingsPromise = Promise.resolve(cachedSettings);
  return cachedSettings;
}

function formatPrice(amount) {
  const { currency } = getSettings();
  return `${currency || 'SGD'} $${(Number(amount) || 0).toFixed(2)}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function uploadImageToStorage(dataUrl, folder = 'items') {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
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
  return data.map((row) => {
    const imgs = (Array.isArray(row.images) && row.images.length > 0)
      ? row.images
      : (row.image_url ? [row.image_url] : []);
    return {
      id: row.id,
      name: row.name,
      price: row.price,
      category: row.category,
      sizes: row.sizes || '',
      description: row.description,
      featured: row.featured,
      soldOut: row.sold_out,
      image: imgs[0] || row.image_url || '',
      images: imgs,
      createdAt: row.created_at
    };
  });
}

async function saveProduct(product) {
  const rawList = (Array.isArray(product.images) && product.images.length > 0)
    ? product.images
    : [product.image].filter(Boolean);

  const hostedUrls = [];
  for (const src of rawList) {
    hostedUrls.push(await uploadImageToStorage(src, 'products'));
  }

  const { error } = await sb.from('products').upsert({
    id: product.id,
    name: product.name,
    price: product.price,
    category: product.category,
    sizes: product.sizes || '',
    description: product.description,
    featured: product.featured,
    sold_out: product.soldOut,
    image_url: hostedUrls[0] || '',
    images: hostedUrls,
    created_at: product.createdAt
  });
  if (error) throw error;
}

async function deleteProduct(id) {
  await sb.from('products').delete().eq('id', id);
}

async function getMedia(key) {
  const { data } = await sb.from('site_media').select('image_url').eq('key', key).maybeSingle();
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