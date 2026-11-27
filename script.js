(() => {
  'use strict';

  /* OPTIONAL: only fill this in if you later connect your own domain,
     e.g. 'https://catalog.mybusiness.com/'. Leave it empty otherwise:
     the page then uses its real published address automatically. */
  const CATALOG_URL = '';

  const PDF_FILE = 'catalog.pdf';
  const $ = (id) => document.getElementById(id);

  /* ---------- Where is the page running? ---------- */
  const host = location.hostname;
  const isLocal = !CATALOG_URL && (
    !/^https?:$/.test(location.protocol) ||
    host === 'localhost' || host === '[::1]' ||
    /^(127|10|192\.168)\./.test(host) || host.endsWith('.local')
  );
  const pageUrl = CATALOG_URL || location.href.split(/[?#]/)[0].replace(/index\.html$/, '');

  /* ---------- Reading area ----------
     Computers show the PDF inside the page. Phones and tablets cannot reliably
     show multi-page PDFs inline, so they open it in their own built-in viewer. */
  const canEmbed = navigator.pdfViewerEnabled !== false &&
                   !window.matchMedia('(pointer: coarse)').matches;
  const frame = $('pdfFrame');
  const viewBtn = $('viewBtn');

  if (canEmbed) {
    frame.loading = 'lazy';
    frame.src = PDF_FILE + '#view=FitH&navpanes=0';
    frame.hidden = false;
  } else {
    $('cover').hidden = false;
    viewBtn.href = PDF_FILE;
    viewBtn.target = '_blank';
    viewBtn.rel = 'noopener';
  }

  /* ---------- Share ---------- */
  const shareBtn = $('shareBtn');
  shareBtn.addEventListener('click', async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url: pageUrl });
        return;
      }
      await navigator.clipboard.writeText(pageUrl);
      const label = shareBtn.textContent;
      shareBtn.textContent = 'Link copied ✓';
      setTimeout(() => (shareBtn.textContent = label), 2000);
    } catch (err) {
      if (err && err.name === 'AbortError') return;      // user closed the share sheet
      window.prompt('Copy this link:', pageUrl);          // last-resort fallback
    }
  });

  /* ---------- QR code ---------- */
  const canvas = $('qrCanvas');
  const qrBtn = $('qrDownload');
  const note = $('qrNote');

  function showNote(text) { note.textContent = text; note.hidden = false; }

  function drawQR(text) {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const quiet = 4;                                       // white border required by scanners
    const cells = count + quiet * 2;
    const scale = Math.max(1, Math.floor(1000 / cells));   // high resolution for printing
    canvas.width = canvas.height = cells * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1d1a17';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  }

  if (typeof qrcode !== 'function') {
    qrBtn.disabled = true;
    showNote('The QR code could not load. Please check your internet connection and refresh.');
  } else {
    drawQR(pageUrl);
    if (isLocal) {
      qrBtn.disabled = true;
      showNote('Local preview: this code points to your own computer. It switches to your real link automatically once the site is published online.');
    }
  }

  qrBtn.addEventListener('click', () => {
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'catalog-qr-code.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  });
})();
