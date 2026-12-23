import { degreeLabel, type Profile } from '@/lib/astrology';
import { lords, range, periodText, topics, type Reading } from '@/lib/life-timeline';
import { areaGuide, letter } from '@/lib/life-guide';
import type { systems } from '@/lib/life-systems';
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function canvas(width: number, height: number) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext('2d');
  if (!ctx) throw new Error('canvas');
  return ctx;
}
export async function shareCard(signs: string, title: string) {
  const ctx = canvas(1080, 1350);
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = '#bca779';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * i) / 6;
    ctx.beginPath();
    ctx.arc(540 + 130 * Math.cos(angle), 505 + 130 * Math.sin(angle), 168, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = '32px monospace';
  ctx.fillText('A S T R A L', 540, 110);
  ctx.font = '86px Georgia';
  ctx.fillText(title, 540, 970, 950);
  ctx.font = '34px sans-serif';
  ctx.fillText(signs, 540, 1085, 970);
  ctx.fillStyle = '#cdb789';
  ctx.font = '25px monospace';
  ctx.fillText('YAŞAM REHBERİ', 540, 1250);
  const blob = await new Promise<Blob>((resolve, reject) =>
    ctx.canvas.toBlob((b) => (b ? resolve(b) : reject())),
  );
  const file = new File([blob], 'astral.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return;
    }
  }
  download(blob, file.name);
}
export async function downloadReport(
  p: Profile,
  r: Reading,
  data: ReturnType<typeof systems>,
  visible: number[],
  questions: string[][],
) {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.setTitle('Astral · Yaşam Rehberi');
  const ctx = canvas(1240, 1754);
  let y = 0;
  function reset() {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 1240, 1754);
    ctx.fillStyle = '#555';
    ctx.font = '24px monospace';
    ctx.fillText('A S T R A L    /    YAŞAM REHBERİ', 90, 90);
    ctx.fillText(String(doc.getPageCount() + 1), 1100, 90);
    y = 176;
  }
  async function flush() {
    const image = await doc.embedJpg(ctx.canvas.toDataURL('image/jpeg', 0.91));
    doc.addPage([595, 842]).drawImage(image, { x: 0, y: 0, width: 595, height: 842 });
    reset();
  }
  async function write(value: string, heading = false) {
    const font = heading ? '48px Georgia' : '29px sans-serif';
    ctx.font = font;
    const lines: string[] = [];
    let line = '';
    for (const word of value.split(/\s+/)) {
      if (line && ctx.measureText(line + ' ' + word).width > 1050) {
        lines.push(line);
        line = '';
      }
      line = (line + ' ' + word).trim();
    }
    lines.push(line);
    const height = heading ? 64 : 43;
    if (y + lines.length * height + (heading ? 100 : 0) > 1670) await flush();
    ctx.font = font;
    ctx.fillStyle = heading ? '#161616' : '#333';
    if (heading) y += 25;
    for (const text of lines) {
      ctx.fillText(text, 90, y, 1050);
      y += height;
    }
    y += 15;
  }
  reset();
  await write(p.firstName + ' · Yaşam rehberin', true);
  await write(data.list[0].title);
  await write(
    'Dönemler yaklaşık ve yorumlar semboliktir. ' +
      (p.birthTime
        ? 'Vedik tarihler Ay konumu ve Vimşottari döngüsüne dayanır.'
        : 'Doğum saati bilinmediğinden çizelgede Güneş burcu esas alındı.'),
  );
  if (r.current) {
    await write('Şu an · ' + range(r.current), true);
    await write(periodText(p, r.current, r.now));
  }
  for (const topic of [9, 4, 3]) {
    const area = areaGuide(r, topic);
    await write(topics[topic][0], true);
    await write(area.intro);
    if (area.next) await write(range(area.next) + ' · ' + area.next.text);
  }
  await flush();
  await write('Doğum haritan', true);
  const names = [...new Set([...r.chart.positions, ...r.vedic.points].map((point) => point.name))];
  const row = (cells: string[], heading = false) => {
    ctx.fillStyle = heading ? '#242424' : '#f5f4f2';
    ctx.fillRect(90, y - 40, 1060, 61);
    ctx.fillStyle = heading ? '#ffffff' : '#222222';
    ctx.font = '28px sans-serif';
    cells.forEach((text, i) => ctx.fillText(text, [114, 410, 792][i], y, 330));
    y += 65;
  };
  row(['Yerleşim', 'Batı', 'Vedik'], true);
  if (r.chart.ascendant !== null && r.vedic.asc !== null)
    row(['Yükselen', degreeLabel(r.chart.ascendant), degreeLabel(r.vedic.asc)]);
  for (const name of names) {
    if (name === 'Ay' && r.chart.unknownTime) continue;
    const labels = [r.chart.positions, r.vedic.points].map((points) => {
      const item = points.find((pt) => pt.name === name);
      return item ? degreeLabel(item.longitude) : '—';
    });
    row([name, ...labels]);
  }
  await write(
    'Batı haritasında tropikal, Vedik haritada yıldızlara göre hesaplanan zodyak kullanılır. Bu yüzden aynı gezegeni farklı burçlarda görebilirsin.',
  );
  if (r.chart.unknownTime)
    await write(
      'Saat bilinmediği için konumlar yerel öğle saatine göre yaklaşık hesaplandı. Ay ve yükselen tabloya dahil edilmedi.',
    );
  await flush();
  if (r.periods.length) {
    await write('Yaşam dönemlerin', true);
    for (const s of r.periods)
      await write(
        range(s) + ' · ' + lords[s.major] + ' / ' + lords[s.minor] + ' — ' + periodText(p, s, r.now),
      );
  }
  for (const past of [true, false]) {
    const groups = new Map<string, Set<string>>();
    for (const w of r.windows) {
      if (!visible.includes(w.topic) || w.end <= r.now !== past) continue;
      const key = topics[w.topic][0] + ' · ' + w.text;
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key)!.add(range(w));
    }
    if (!groups.size) continue;
    await write(past ? 'Geçmişindeki temalar' : 'Şimdi ve ileride', true);
    for (const [text, dates] of groups) await write(text + ' ' + Array.from(dates).join(' / '));
  }
  await write('Yedi sistem', true);
  for (const s of data.list)
    await write(s.name + ' · ' + s.title + '. ' + s.detail.replace(/\.$/, '') + '. ' + s.copy);
  await write('Önündeki altı yıl', true);
  for (const y of data.years)
    await write(y.year + ' · ' + y.title + ' — ' + y.votes.map((v) => v.name + ' · ' + v.label).join(', '));
  await write('Sorular', true);
  for (const [q, a] of questions) await write(q + ' ' + a);
  await write('Semboller', true);
  await write(data.lucky.join(' · '));
  await write('Gelecek ayın mektubu', true);
  for (const line of letter(r.chart, r.now, 'month')) await write(line);
  await flush();
  const bytes = await doc.save();
  download(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'astral-yasam-rehberi.pdf');
}
