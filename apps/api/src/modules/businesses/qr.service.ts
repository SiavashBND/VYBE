import { Inject, Injectable } from '@nestjs/common';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { APP_CONFIG, AppConfig } from '../../config';
import { FONT, registerFonts } from '../../common/render/fonts';

/** Printable check-in QR (PNG poster + A5 PDF) pointing to {web}/c/{qrToken}. */
@Injectable()
export class QrService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  checkInUrl(qrToken: string): string {
    return `${this.config.PUBLIC_WEB_URL}/c/${qrToken}`;
  }

  async poster(name: string, qrToken: string): Promise<Buffer> {
    registerFonts();
    const W = 1240;
    const H = 1748; // A5 @ 150dpi
    const c = createCanvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = '#0E1220';
    g.fillRect(0, 0, W, H);
    const grad = g.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#FF5A5F');
    grad.addColorStop(1, '#FFB547');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, 24);

    g.direction = 'rtl';
    g.textAlign = 'center';
    g.fillStyle = '#F4F6FB';
    g.font = `bold 84px ${FONT}`;
    g.fillText('اینجا بودی؟ مهرش رو بگیر!', W / 2, 220);
    g.font = `500 56px ${FONT}`;
    g.fillStyle = '#A8B0C7';
    g.fillText(name, W / 2, 320);

    const qr = await QRCode.toBuffer(this.checkInUrl(qrToken), {
      width: 760,
      margin: 2,
      errorCorrectionLevel: 'M',
    });
    const img = await loadImage(qr);
    g.fillStyle = '#FFFFFF';
    const size = 820;
    const x = (W - size) / 2;
    const y = 420;
    g.beginPath();
    g.roundRect(x, y, size, size, 32);
    g.fill();
    g.drawImage(img, x + 30, y + 30, size - 60, size - 60);

    g.fillStyle = '#F4F6FB';
    g.font = `500 48px ${FONT}`;
    g.fillText('دوربین گوشی رو بگیر روی کد', W / 2, 1380);
    g.fillStyle = '#A8B0C7';
    g.font = `400 36px ${FONT}`;
    g.fillText('تجربه‌ت توی پاسپورت VYBE ثبت می‌شه', W / 2, 1450);
    g.direction = 'ltr';
    g.font = `bold 44px ${FONT}`;
    g.fillStyle = grad;
    g.fillText('VYBE · Make Life Happen', W / 2, 1640);
    return c.toBuffer('image/png');
  }

  async pdf(name: string, qrToken: string): Promise<Buffer> {
    const png = await this.poster(name, qrToken);
    const doc = new PDFDocument({ size: 'A5', margin: 0, info: { Title: `VYBE QR - ${qrToken}` } });
    const chunks: Buffer[] = [];
    doc.on('data', (d: Buffer) => chunks.push(d));
    const done = new Promise<Buffer>((resolve) =>
      doc.on('end', () => resolve(Buffer.concat(chunks))),
    );
    doc.image(png, 0, 0, { width: doc.page.width, height: doc.page.height });
    doc.end();
    return done;
  }
}
