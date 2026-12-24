export function downloadSvgElement(svgEl: SVGSVGElement | null, filename: string) {
  if (!svgEl) return;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const source = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(URL.createObjectURL(blob), `${filename}.svg`);
}

export function downloadSvgAsPng(svgEl: SVGSVGElement | null, filename: string, size = 1024, bgColor = '#FFFFFF') {
  if (!svgEl) return;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(size));
  clone.setAttribute('height', String(size));
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const source = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  img.onload = () => {
    const canvas = document.createElement('canvas');
    const pad = Math.round(size * 0.08);
    canvas.width = size + pad * 2;
    canvas.height = size + pad * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, pad, pad, size, size);
      canvas.toBlob((blob) => {
        if (blob) triggerDownload(URL.createObjectURL(blob), `${filename}.png`);
      }, 'image/png');
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

export function printQrStand({
  businessName,
  category,
  qrLabel,
  title,
  subtitle,
  accentColor,
  svgMarkup,
  showBranding,
}: {
  businessName: string;
  category: string;
  qrLabel: string;
  title: string;
  subtitle: string;
  accentColor: string;
  svgMarkup: string;
  showBranding: boolean;
}) {
  const win = window.open('', '_blank', 'width=720,height=920');
  if (!win) return;
  win.document.write(`<!doctype html>
  <html>
    <head>
      <title>${businessName} — Printable QR Stand</title>
      <style>
        @page { size: A5 portrait; margin: 0; }
        * { box-sizing: border-box; font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; }
        body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #f4f4f5; padding: 24px; }
        .card { width: 420px; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 24px; overflow: hidden; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.08); }
        .bar { height: 10px; background: ${accentColor}; }
        .inner { padding: 36px 32px 28px; }
        .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #f4f4f5; color: #52525b; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; margin-bottom: 12px; }
        h1 { margin: 0; font-size: 26px; letter-spacing: -0.025em; color: #09090b; }
        .cat { margin: 4px 0 22px; font-size: 13px; color: #71717a; }
        .qr-wrap { display: inline-flex; padding: 18px; background: #fff; border: 1.5px solid #e4e4e7; border-radius: 20px; }
        .qr-wrap svg { width: 220px; height: 220px; display: block; }
        h2 { margin: 22px 0 6px; font-size: 18px; color: #09090b; letter-spacing: -0.015em; }
        p { margin: 0; font-size: 13px; color: #52525b; line-height: 1.5; }
        .loc { margin-top: 18px; padding-top: 14px; border-top: 1px solid #f4f4f5; font-size: 11px; color: #71717a; display: flex; justify-content: space-between; }
        .print-btn { margin-top: 20px; padding: 10px 20px; background: #09090b; color: #fff; border: none; border-radius: 8px; font-weight: 500; cursor: pointer; }
        @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; width: 100%; border-radius: 0; } .no-print { display: none; } }
      </style>
    </head>
    <body>
      <div>
        <div class="card">
          <div class="bar"></div>
          <div class="inner">
            <div class="badge">${category}</div>
            <h1>${businessName}</h1>
            <div class="cat">Point your phone camera below</div>
            <div class="qr-wrap">${svgMarkup}</div>
            <h2>${title}</h2>
            <p>${subtitle}</p>
            <div class="loc">
              <span>Placement: ${qrLabel}</span>
              <span>${showBranding ? 'Powered by TAPRATE' : ''}</span>
            </div>
          </div>
        </div>
        <div style="text-align:center" class="no-print">
          <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
        </div>
      </div>
    </body>
  </html>`);
  win.document.close();
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
