import { calendarFile } from '@/lib/event-calendar';
import type { WrappedReport } from '@/lib/wrapped';

function save(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export function saveDates(report: WrappedReport) {
  const content = calendarFile(
    report.future.dates.map((m) => m.event),
    Date.now(),
  );
  save(new File([content], 'astral-2027.ics', { type: 'text/calendar;charset=utf-8' }));
}

// No birth information or name in the share file. Render the story artwork locally.
export async function renderCard(report: WrappedReport, art: SVGSVGElement) {
  const ranking = art.classList.contains('aw-ranking');
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = ranking ? 1620 : 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error();
  const svg = art.cloneNode(true) as SVGSVGElement;
  svg.setAttribute('width', ranking ? '1080' : '1260');
  svg.setAttribute('height', ranking ? '1620' : '1188');
  const image = new Image();
  image.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await image.decode();
  if (ranking) ctx.drawImage(image, 0, 0);
  else {
    ctx.fillStyle = '#160e2c';
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.drawImage(image, -90, 270, 1260, 1188);
    ctx.textAlign = 'center';
    const label = (y: number, text: string, font: string, color = '#fff9dc') => {
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.fillText(text, 540, y, 940);
    };
    label(125, 'A S T R A L    ✦    2 0 2 6', 'bold 38px sans-serif');
    label(350, 'Wrapped', 'italic 208px Georgia', '#ffaf94');
    label(1480, report.headline, 'italic 114px Georgia');
    label(
      1590,
      (report.planet ?? report.memory.focus) + '   /   ' + report.memory.date,
      'bold 55px sans-serif',
      '#ffb197',
    );
    label(1710, report.sky.map(([label, name]) => label + ' ' + name).join('  ·  '), '40px sans-serif');
    label(1845, 'astral-inky.vercel.app/#wrapped', '30px monospace', '#d3c0ff');
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error();
  return new File([blob], ranking ? 'astral-enler-2026.png' : 'astral-wrapped-2026.png', {
    type: 'image/png',
  });
}

export async function shareCard(file: File, download: boolean) {
  if (!download && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'Kart paylaşıldı.';
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return '';
    }
  }
  save(file);
  return 'Kartın PNG olarak indirildi.';
}
