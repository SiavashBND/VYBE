import { Inject, Injectable } from '@nestjs/common';
import { createCanvas, loadImage, SKRSContext2D } from '@napi-rs/canvas';
import { STORAGE_ADAPTER, StorageAdapter } from '../../adapters/storage/storage.adapter';
import { FONT, jalaliDate, registerFonts } from '../../common/render/fonts';

export interface CardInput {
  title: string;
  placeName: string | null;
  categoryName: string;
  happenedAt: Date;
  verified: boolean;
  note: string | null;
  rating: number | null;
  photo: Buffer | null;
  userName: string | null;
  totalExperiences: number;
}

const SIZES = { story: { w: 1080, h: 1920 }, square: { w: 1080, h: 1080 } } as const;
const fa = (n: number) => new Intl.NumberFormat('fa-IR').format(n);

/** Wraps RTL text into lines that fit `maxWidth`. */
function wrap(g: SKRSContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = next;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) lines[maxLines - 1] += '…';
  return lines;
}

/** Server-rendered share card (story 1080×1920 / square 1080×1080), RTL, brand style. */
@Injectable()
export class CardService {
  constructor(@Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter) {}

  async photoFromUrl(url: string | null): Promise<Buffer | null> {
    if (!url) return null;
    const m = url.match(/(media\/[\w-]+\/\d+\.webp)$/);
    if (!m?.[1]) return null;
    return this.storage.getObject(m[1]).catch(() => null);
  }

  async render(input: CardInput, format: keyof typeof SIZES): Promise<Buffer> {
    registerFonts();
    const { w: W, h: H } = SIZES[format];
    const c = createCanvas(W, H);
    const g = c.getContext('2d');
    const story = format === 'story';
    const pad = 80;

    g.fillStyle = '#0E1220';
    g.fillRect(0, 0, W, H);
    const accent = g.createLinearGradient(0, 0, W, H);
    accent.addColorStop(0, '#FF5A5F');
    accent.addColorStop(1, '#FFB547');

    // Photo (or gradient glow) on top.
    const photoH = input.photo ? (story ? 1060 : 520) : story ? 820 : 420;
    if (input.photo) {
      const img = await loadImage(input.photo);
      const scale = Math.max(W / img.width, photoH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      g.save();
      g.beginPath();
      g.rect(0, 0, W, photoH);
      g.clip();
      g.drawImage(img, (W - dw) / 2, (photoH - dh) / 2, dw, dh);
      g.restore();
      const fade = g.createLinearGradient(0, photoH - 360, 0, photoH);
      fade.addColorStop(0, 'rgba(14,18,32,0)');
      fade.addColorStop(1, 'rgba(14,18,32,1)');
      g.fillStyle = fade;
      g.fillRect(0, photoH - 360, W, 360);
    } else {
      const glow = g.createRadialGradient(W * 0.8, 0, 50, W * 0.8, 0, photoH);
      glow.addColorStop(0, 'rgba(255,90,95,0.55)');
      glow.addColorStop(0.6, 'rgba(255,181,71,0.15)');
      glow.addColorStop(1, 'rgba(14,18,32,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, W, photoH);
    }

    // Stamp seal.
    const sealR = story ? 120 : 90;
    const sealX = pad + sealR;
    const sealY = photoH - (story ? 40 : 10);
    g.save();
    g.translate(sealX, sealY);
    g.rotate(-0.18);
    g.beginPath();
    g.arc(0, 0, sealR, 0, Math.PI * 2);
    g.fillStyle = accent;
    g.fill();
    g.beginPath();
    g.arc(0, 0, sealR - 14, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(14,18,32,0.55)';
    g.lineWidth = 5;
    g.setLineDash([10, 8]);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#0E1220';
    g.textAlign = 'center';
    g.direction = 'rtl';
    g.font = `900 ${story ? 44 : 34}px ${FONT}`;
    g.fillText(input.verified ? 'رفتم!' : 'ثبت شد', 0, -6);
    g.font = `700 ${story ? 26 : 20}px ${FONT}`;
    g.fillText(input.verified ? 'با QR تأیید شد' : 'پاسپورت VYBE', 0, story ? 34 : 26);
    g.restore();

    // Text block (right aligned, RTL).
    g.direction = 'rtl';
    g.textAlign = 'right';
    const x = W - pad;
    let y = photoH + (story ? 150 : 110);
    g.fillStyle = '#A8B0C7';
    g.font = `500 ${story ? 36 : 30}px ${FONT}`;
    g.fillText(`${input.categoryName} · ${jalaliDate(input.happenedAt)}`, x, y);
    y += story ? 100 : 80;
    g.fillStyle = '#F4F6FB';
    g.font = `900 ${story ? 78 : 62}px ${FONT}`;
    for (const line of wrap(g, input.title, W - pad * 2, 2)) {
      g.fillText(line, x, y);
      y += story ? 96 : 76;
    }
    if (input.placeName && input.placeName !== input.title) {
      g.fillStyle = accent;
      g.font = `700 ${story ? 44 : 36}px ${FONT}`;
      g.fillText(input.placeName, x, y);
      y += story ? 80 : 60;
    }
    if (input.rating) {
      g.fillStyle = '#FFB547';
      g.font = `400 ${story ? 48 : 38}px ${FONT}`;
      g.fillText('★'.repeat(input.rating) + '☆'.repeat(5 - input.rating), x, y);
      y += story ? 80 : 60;
    }
    if (input.note && story) {
      g.fillStyle = '#D5DAE8';
      g.font = `400 40px ${FONT}`;
      for (const line of wrap(g, `«${input.note}»`, W - pad * 2, 3)) {
        g.fillText(line, x, y);
        y += 62;
      }
    }

    // Footer.
    const footY = H - (story ? 110 : 70);
    g.fillStyle = '#A8B0C7';
    g.font = `500 ${story ? 34 : 28}px ${FONT}`;
    const who = input.userName ? `${input.userName} · ` : '';
    g.fillText(`${who}تجربه‌ی شماره‌ی ${fa(input.totalExperiences)}`, x, footY);
    g.direction = 'ltr';
    g.textAlign = 'left';
    g.fillStyle = accent;
    g.font = `900 ${story ? 46 : 38}px ${FONT}`;
    g.fillText('VYBE', pad, footY);
    return c.toBuffer('image/png');
  }
}
