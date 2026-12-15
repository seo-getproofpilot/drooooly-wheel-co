/* Turn one source clip into the four frame sets the player expects.
 *
 *   node scripts/make-film.mjs <source.mp4> hero
 *
 * full  300 frames 1920x1080   laptops (tablets read every second one)
 * phone 150 frames  960x540    phones on their side
 * tall  150 frames  720x1280   phones upright, centre crop
 *
 * Frames are JPEG: the player keeps them compressed in memory and decodes
 * a window, so file size matters far more than decode speed.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, readdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";

const [src, name = "hero"] = process.argv.slice(2);
if (!src) { console.error("usage: make-film.mjs <source> [name]"); process.exit(1); }

const out = join("public", "film", name);
rmSync(out, { recursive: true, force: true });

const sets = [
  { dir: "full",  n: 300, vf: "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080", q: 5 },
  { dir: "phone", n: 150, vf: "scale=960:540:force_original_aspect_ratio=increase,crop=960:540",     q: 6 },
  { dir: "tall",  n: 150, vf: "scale=-2:1280,crop=720:1280",                                          q: 6 },
];

for (const s of sets) {
  const dir = join(out, s.dir);
  mkdirSync(dir, { recursive: true });
  execFileSync("ffmpeg", [
    "-v", "error", "-i", src,
    "-vf", `${s.vf},fps=${s.n}/DURATION`.replace("DURATION", String(durationOf(src))),
    "-q:v", String(s.q), "-frames:v", String(s.n),
    join(dir, "%04d.jpg"),
  ], { stdio: "inherit" });
  // ffmpeg numbers from 1; the player counts from 0
  readdirSync(dir).sort().forEach((f, i) => {
    const to = join(dir, String(i).padStart(4, "0") + ".jpg");
    if (join(dir, f) !== to) execFileSync("mv", [join(dir, f), to]);
  });
  console.log(`${s.dir}: ${s.n} frames`);
}

copyFileSync(join(out, "full", "0000.jpg"), join(out, "first.jpg"));
console.log("first frame copied");

function durationOf(file) {
  const o = execFileSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration",
    "-of", "default=nw=1:nk=1", file,
  ]).toString().trim();
  return Number(o) || 10;
}
