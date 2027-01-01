/**
 * Genera los 3 vídeos cortos de la home (ES / DE / EN).
 * Requiere: ffmpeg-static (incluido en devDependencies).
 * Ejecutar: npm run generate:demo-videos
 */
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  rmSync,
  writeFileSync,
  existsSync,
  createWriteStream,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";
import ffmpegPath from "ffmpeg-static";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const publicDir = path.join(root, "public");
const logoPath = path.join(publicDir, "logo1.png");

const W = 1280;
const H = 720;
const SCENE_SEC = 4.8;
const TOTAL_SEC = SCENE_SEC * 5;

const MUSIC_URLS = [
  "https://cdn.pixabay.com/audio/2022/03/15/audio_8cb749bf14.mp3",
  "https://assets.mixkit.co/music/preview/mixkit-corporate-tales-847.mp3",
];
const MUSIC_OUT = path.join(publicDir, "demo-saas-music.mp3");

const LOCALES = {
  es: {
    file: "demo-salespilot-es.mp4",
    slides: [
      {
        title: "SalesPilot AI",
        subtitle: "Contenido listo para tus redes en minutos",
      },
      {
        title: "Paso 1",
        subtitle: "Cuéntanos qué vendes y en qué sector trabajas",
      },
      {
        title: "Paso 2",
        subtitle: "Elige tu objetivo: más clientes, visibilidad, leads…",
      },
      {
        title: "Paso 3",
        subtitle: "Recibe textos listos para copiar y publicar",
      },
      {
        title: "Empieza hoy",
        subtitle: "Prueba gratis — sin agencia, sin horas escribiendo",
      },
    ],
  },
  de: {
    file: "demo-salespilot-de.mp4",
    slides: [
      {
        title: "SalesPilot AI",
        subtitle: "Fertige Inhalte für Ihre Kanäle in Minuten",
      },
      {
        title: "Schritt 1",
        subtitle: "Erzählen Sie, was Sie anbieten und in welcher Branche",
      },
      {
        title: "Schritt 2",
        subtitle: "Wählen Sie Ihr Ziel: Kunden, Sichtbarkeit, Leads…",
      },
      {
        title: "Schritt 3",
        subtitle: "Texte zum Kopieren und Veröffentlichen erhalten",
      },
      {
        title: "Jetzt starten",
        subtitle: "Kostenlos testen — ohne Agentur, ohne stundenlang Schreiben",
      },
    ],
  },
  en: {
    file: "demo-salespilot-en.mp4",
    slides: [
      {
        title: "SalesPilot AI",
        subtitle: "Ready social content in minutes",
      },
      {
        title: "Step 1",
        subtitle: "Tell us what you sell and your industry",
      },
      {
        title: "Step 2",
        subtitle: "Pick your goal: customers, visibility, leads…",
      },
      {
        title: "Step 3",
        subtitle: "Get copy-ready posts to publish today",
      },
      {
        title: "Start today",
        subtitle: "Try for free — no agency, no hours of writing",
      },
    ],
  },
};

function escapeXml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapSubtitle(text, maxChars = 42) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

async function renderSlide(outPath, { title, subtitle }, stepIndex) {
  const lines = wrapSubtitle(subtitle);
  const lineSvg = lines
    .map(
      (ln, i) =>
        `<text x="640" y="${380 + i * 36}" text-anchor="middle" fill="#94a3b8" font-size="26" font-family="Segoe UI, Arial, sans-serif">${escapeXml(ln)}</text>`,
    )
    .join("\n");

  const stepBadge =
    stepIndex > 0
      ? `<rect x="540" y="120" width="200" height="8" rx="4" fill="#22d3ee" opacity="0.35"/>`
      : "";

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#020617"/>
      <stop offset="55%" style="stop-color:#0f172a"/>
      <stop offset="100%" style="stop-color:#134e4a"/>
    </linearGradient>
    <radialGradient id="glow" cx="30%" cy="20%" r="55%">
      <stop offset="0%" style="stop-color:#22d3ee;stop-opacity:0.25"/>
      <stop offset="100%" style="stop-color:#22d3ee;stop-opacity:0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
  ${stepBadge}
  <text x="640" y="300" text-anchor="middle" fill="#ffffff" font-size="48" font-family="Segoe UI, Arial, sans-serif" font-weight="700">${escapeXml(title)}</text>
  ${lineSvg}
</svg>`;

  const base = await sharp(Buffer.from(svg)).png().toBuffer();
  const logo = await sharp(logoPath).resize(96, 96).png().toBuffer();
  await sharp(base)
    .composite([{ input: logo, top: 56, left: Math.round((W - 96) / 2) }])
    .png()
    .toFile(outPath);
}

function runFfmpeg(args) {
  if (!ffmpegPath) throw new Error("ffmpeg-static no disponible");
  execFileSync(ffmpegPath, args, { stdio: "inherit" });
}

async function downloadMusic() {
  if (existsSync(MUSIC_OUT)) return;
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    Referer: "https://pixabay.com/",
  };
  let lastErr;
  for (const url of MUSIC_URLS) {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await pipeline(res.body, createWriteStream(MUSIC_OUT));
      return;
    } catch (e) {
      lastErr = e;
      rmSync(MUSIC_OUT, { force: true });
    }
  }
  console.warn("Música remota no disponible; generando pista SaaS local…");
  const synth = path.join(publicDir, ".music-synth.wav");
  runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=392:duration=24",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=523.25:duration=24",
    "-filter_complex",
    "[0:a]volume=0.08[a0];[1:a]volume=0.05[a1];[a0][a1]amix=inputs=2:duration=first,afade=t=in:st=0:d=1,afade=t=out:st=22:d=2",
    synth,
  ]);
  runFfmpeg(["-y", "-i", synth, "-codec:a", "libmp3lame", "-q:a", "4", MUSIC_OUT]);
  rmSync(synth, { force: true });
  if (lastErr) console.warn(String(lastErr));
}

async function buildVideo(localeKey, config) {
  const workDir = path.join(root, ".tmp-demo-video", localeKey);
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });

  const segmentPaths = [];
  for (let i = 0; i < config.slides.length; i++) {
    const slidePath = path.join(workDir, `slide-${i}.png`);
    await renderSlide(slidePath, config.slides[i], i);
    const segPath = path.join(workDir, `seg-${i}.mp4`);
    runFfmpeg([
      "-y",
      "-loop",
      "1",
      "-i",
      slidePath,
      "-c:v",
      "libx264",
      "-t",
      String(SCENE_SEC),
      "-pix_fmt",
      "yuv420p",
      "-vf",
      `scale=${W}:${H}`,
      segPath,
    ]);
    segmentPaths.push(segPath);
  }

  const listPath = path.join(workDir, "concat.txt");
  writeFileSync(
    listPath,
    segmentPaths.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"),
  );

  const videoOnly = path.join(workDir, "video-only.mp4");
  runFfmpeg([
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    listPath,
    "-c",
    "copy",
    videoOnly,
  ]);

  const outPath = path.join(publicDir, config.file);
  runFfmpeg([
    "-y",
    "-i",
    videoOnly,
    "-i",
    MUSIC_OUT,
    "-filter:a",
    "volume=0.28",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-t",
    String(TOTAL_SEC),
    "-shortest",
    outPath,
  ]);

  console.log(`✓ ${config.file}`);
}

async function main() {
  if (!existsSync(logoPath)) {
    throw new Error("Falta public/logo1.png");
  }
  await downloadMusic();
  for (const [key, cfg] of Object.entries(LOCALES)) {
    await buildVideo(key, cfg);
  }
  rmSync(path.join(root, ".tmp-demo-video"), { recursive: true, force: true });
  console.log("Vídeos listos en public/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});