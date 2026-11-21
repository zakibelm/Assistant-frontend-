#!/usr/bin/env node
// Montage de la vidéo complète présentée par Zakaria Belmeddah (≈ 4 min, 1920×1080, 30 i/s) :
// introduction, page d'accueil (brève), les 9 pages du menu une par une, une demande en direct avec
// les réponses des spécialistes et la synthèse, puis la conclusion et l'appel à l'action.
//
// Trois façons de montrer :
//   zakaria   Zakaria plein cadre (carré à gauche) + panneau à droite ; son du plan parlé
//   pip       interface plein cadre + Zakaria en médaillon (bas droite) ; son du plan parlé
//   voix      interface plein cadre ; voix clonée de Zakaria (fichier .wav de la réplique)
// Une étiquette de chapitre (tag-NN.png) est posée en bas à gauche sur l'interface.
//
// Entrées : --parles (plans parlés <id>.mp4 + z5.mp4), --voix (<id>.wav), --sequences (<id>.mp4),
//           --panneaux (PNG de panneaux.cjs) ; --sortie fichier.mp4
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const Z = opt('parles'); const V = opt('voix'); const S = opt('sequences'); const P = opt('panneaux');
const SORTIE = opt('sortie', path.join(__dirname, 'presentation-complete.mp4'));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'z12-montage-complet-'));
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const duree = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const VID = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30'];
const AUD = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2'];
const VERT = '0x3fd49a';
const fondu = (d) => `fade=t=in:st=0:d=0.25,fade=t=out:st=${(d - 0.25).toFixed(3)}:d=0.25`;
const afondu = (d) => `afade=t=in:st=0:d=0.06,afade=t=out:st=${Math.max(0, d - 0.2).toFixed(3)}:d=0.2`;
const morceaux = [];
const tag = (n) => path.join(P, `tag-${String(n).padStart(2, '0')}.png`);

function zakaria(nom, clip, debut, fin, panneau) {
  const d = fin - debut; const out = path.join(T, `${nom}.mp4`);
  ff(['-ss', String(debut), '-t', String(d), '-i', clip, '-loop', '1', '-t', String(d), '-i', panneau,
    '-filter_complex', `[0:v]scale=1080:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1080,setsar=1[z];[1:v]scale=840:1080,setsar=1[p];[z][p]hstack=inputs=2,${fondu(d)}[v];[0:a]${afondu(d)}[a]`,
    '-map', '[v]', '-map', '[a]', ...VID, ...AUD, '-t', String(d), out]);
  morceaux.push(out);
}
function pip(nom, sequence, clip, chapitre) {
  const d = duree(clip) - 0.6; const out = path.join(T, `${nom}.mp4`);
  const entreesTag = chapitre ? ['-i', tag(chapitre)] : [];
  const poseTag = chapitre ? `[ui0][2:v]overlay=272:H-h-40[ui1]` : `[ui0]null[ui1]`;
  ff(['-i', sequence, '-i', clip, ...entreesTag,
    '-filter_complex', `[0:v]fps=30,scale=1920:1080,setsar=1,tpad=stop_mode=clone:stop_duration=30[ui0];${poseTag};[1:v]scale=392:392:force_original_aspect_ratio=increase,crop=392:392,pad=400:400:4:4:color=${VERT}[pip];[ui1][pip]overlay=W-w-48:H-h-48,${fondu(d)}[v];[1:a]${afondu(d)}[a]`,
    '-map', '[v]', '-map', '[a]', ...VID, ...AUD, '-t', String(d), out]);
  morceaux.push(out);
}
function voix(nom, sequence, wav, chapitre) {
  const d = Math.max(duree(sequence), duree(wav) + 0.9); const out = path.join(T, `${nom}.mp4`);
  ff(['-i', sequence, '-i', wav, '-i', tag(chapitre),
    '-filter_complex', `[0:v]fps=30,scale=1920:1080,setsar=1,tpad=stop_mode=clone:stop_duration=30[ui];[ui][2:v]overlay=272:H-h-40,${fondu(d)}[v];[1:a]adelay=300|300,apad,atrim=0:${d.toFixed(3)},${afondu(d)}[a]`,
    '-map', '[v]', '-map', '[a]', ...VID, ...AUD, '-t', String(d), out]);
  morceaux.push(out);
}

const p = (id) => path.join(Z, `${id}.mp4`); const s = (id) => path.join(S, `${id}.mp4`); const w = (id) => path.join(V, `${id}.wav`);
zakaria('00', p('c00-intro'), 0, duree(p('c00-intro')) - 0.4, path.join(P, 'intro.png'));
pip('01', s('c01-accueil'), p('c01-accueil'), null);
pip('02', s('c02-studio'), p('c02-studio'), 1);
voix('03', s('c03-tableau'), w('c03-tableau'), 2);
voix('04', s('c04-documents'), w('c04-documents'), 3);
voix('05', s('c05-pipeline'), w('c05-pipeline'), 4);
pip('06', s('c06-gouvernance'), p('c06-gouvernance'), 5);
voix('07', s('c07-equipe'), w('c07-equipe'), 6);
voix('08', s('c08-parametres'), w('c08-parametres'), 7);
voix('09', s('c09-sandbox'), w('c09-sandbox'), 8);
voix('10', s('c10-rapprochement'), w('c10-rapprochement'), 9);
zakaria('11', p('c11-transition'), 0, duree(p('c11-transition')) - 0.3, path.join(P, 'demande.png'));
voix('12', s('c12-demande'), w('c12-demande'), 10);
voix('13', s('c13-resultats'), w('c13-resultats'), 11);
const d5 = duree(p('z5'));
zakaria('14a', p('z5'), 0, 7.9, path.join(P, 'gains.png'));
zakaria('14b', p('z5'), 7.9, d5, path.join(P, 'cta.png'));
{
  const out = path.join(T, '15-fin.mp4');
  ff(['-loop', '1', '-t', '5', '-i', path.join(P, 'fin.png'), '-f', 'lavfi', '-t', '5', '-i', 'anullsrc=r=48000:cl=stereo',
    '-filter_complex', `[0:v]scale=1920:1080,setsar=1,fade=t=in:st=0:d=0.4[v]`, '-map', '[v]', '-map', '1:a', ...VID, ...AUD, '-t', '5', out]);
  morceaux.push(out);
}

const liste = path.join(T, 'liste.txt');
fs.writeFileSync(liste, morceaux.map((m) => `file '${m}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', liste, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', ...VID, ...AUD, '-movflags', '+faststart', SORTIE]);
fs.rmSync(T, { recursive: true, force: true });
console.log(`Vidéo : ${SORTIE} · ${duree(SORTIE).toFixed(1)} s · ${(fs.statSync(SORTIE).size / 1048576).toFixed(1)} Mo`);
