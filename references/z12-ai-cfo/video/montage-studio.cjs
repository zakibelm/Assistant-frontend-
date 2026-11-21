#!/usr/bin/env node
// Montage « studio » de la vidéo présentée par Zakaria Belmeddah (≈ 2 min 40, 1920×1080, 30 i/s) :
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
const SORTIE = opt('sortie', path.join(__dirname, 'presentation-studio.mp4'));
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
  // L'interface est accélérée (×1,6 au plus) quand elle dure plus longtemps que la phrase : tout reste visible.
  const vitesse = Math.min(1.6, Math.max(1, duree(sequence) / (d + 0.3)));
  const entreesTag = chapitre ? ['-i', tag(chapitre)] : [];
  const poseTag = chapitre ? `[ui0][2:v]overlay=272:H-h-40[ui1]` : `[ui0]null[ui1]`;
  ff(['-i', sequence, '-i', clip, ...entreesTag,
    '-filter_complex', `[0:v]setpts=PTS/${vitesse.toFixed(3)},fps=30,scale=1920:1080,setsar=1,tpad=stop_mode=clone:stop_duration=30[ui0];${poseTag};[1:v]scale=392:392:force_original_aspect_ratio=increase,crop=392:392,pad=400:400:4:4:color=${VERT}[pip];[ui1][pip]overlay=W-w-48:H-h-48,${fondu(d)}[v];[1:a]${afondu(d)}[a]`,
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

const p = (id) => path.join(Z, `${id}.mp4`); const s = (id) => path.join(S, `${id}.mp4`);
zakaria('00', p('s00-intro'), 0, duree(p('s00-intro')) - 0.3, path.join(P, 'intro.png'));
pip('01', s('c01-accueil'), p('s01-accueil'), null);
const pages = [['02', 'studio', 1], ['03', 'tableau', 2], ['04', 'documents', 3], ['05', 'pipeline', 4], ['06', 'gouvernance', 5],
  ['07', 'equipe', 6], ['08', 'parametres', 7], ['09', 'sandbox', 8], ['10', 'rapprochement', 9]];
for (const [n, nom, chap] of pages) pip(n, s(`c${n}-${nom}`), p(`s${n}-${nom}`), chap);
zakaria('11', p('s11-transition'), 0, duree(p('s11-transition')) - 0.3, path.join(P, 'demande.png'));
pip('12', s('c12-demande'), p('s12-demande'), 10);
pip('13', s('c13-resultats'), p('s13-resultats'), 11);
const d14 = duree(p('s14-conclusion'));
zakaria('14a', p('s14-conclusion'), 0, 4.6, path.join(P, 'gains.png'));
zakaria('14b', p('s14-conclusion'), 4.6, d14 - 0.2, path.join(P, 'cta.png'));
{
  const out = path.join(T, '15-fin.mp4');
  ff(['-loop', '1', '-t', '4', '-i', path.join(P, 'fin.png'), '-f', 'lavfi', '-t', '4', '-i', 'anullsrc=r=48000:cl=stereo',
    '-filter_complex', `[0:v]scale=1920:1080,setsar=1,fade=t=in:st=0:d=0.4[v]`, '-map', '[v]', '-map', '1:a', ...VID, ...AUD, '-t', '4', out]);
  morceaux.push(out);
}

const liste = path.join(T, 'liste.txt');
fs.writeFileSync(liste, morceaux.map((m) => `file '${m}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', liste, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', ...VID, ...AUD, '-movflags', '+faststart', SORTIE]);
fs.rmSync(T, { recursive: true, force: true });
console.log(`Vidéo : ${SORTIE} · ${duree(SORTIE).toFixed(1)} s · ${(fs.statSync(SORTIE).size / 1048576).toFixed(1)} Mo`);
