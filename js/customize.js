document.addEventListener('DOMContentLoaded', async () => {
  const settings = await loadSettingsFromDB();
  const waNumber = String(settings.whatsapp || '').replace(/\D/g, '');

  // Direct "Skip Form" link
  const skipBtn = document.getElementById('skip-wa-btn');
  if (skipBtn && waNumber) {
    const quickMsg = encodeURIComponent("Hi Burmese Jewel! I'd love to inquire about a custom jewelry piece.");
    skipBtn.href = `https://wa.me/${waNumber}?text=${quickMsg}`;
  }

  // Form Submission
  const form = document.getElementById('custom-form');
  const submitBtn = document.getElementById('cust-submit-btn');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    submitBtn.textContent = 'Preparing WhatsApp Inquiry...';

    const latest = await loadSettingsFromDB();
    const targetWa = String(latest.whatsapp || '').replace(/\D/g, '');

    if (!targetWa) {
      alert('WhatsApp number is not configured yet. Please set it in Owner Studio.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Custom Request via WhatsApp';
      return;
    }

    const name = document.getElementById('cust-name').value.trim();
    const type = document.getElementById('cust-type').value;
    const material = document.getElementById('cust-material').value;
    const remarks = document.getElementById('cust-remarks').value.trim();
    const refFile = document.getElementById('cust-ref-file').files[0];

    let refUrl = '';
    if (refFile) {
      try {
        const compressed = await compressImage(refFile, 1200, 0.82);
        refUrl = await uploadImageToStorage(compressed, 'custom-refs');
      } catch (err) {
        console.warn('Reference upload skipped:', err);
      }
    }

    const lines = [
      `Hi Burmese Jewel! I would like to request a *Custom Jewelry* piece:`,
      ``,
      `*Name:* ${name}`,
      `*Jewelry Type:* ${type}`,
      `*Material:* ${material}`,
      `*Remarks:* ${remarks}`,
      refUrl ? `*Reference Image:* ${refUrl}` : ''
    ].filter(Boolean);

    const waUrl = `https://wa.me/${targetWa}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(waUrl, '_blank', 'noopener');

    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Custom Request via WhatsApp';
  });
});