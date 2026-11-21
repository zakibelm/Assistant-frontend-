#!/usr/bin/env node
// Montage de la vidéo présentée par Zak (≈ 75 s, 1920×1080, 30 i/s) : Zak qui parle, l'interface,
// et les deux à la fois (Zak en médaillon sur l'interface). L'accent est sur l'application ; la page
// d'accueil n'apparaît que quelques secondes, sans commentaire.
//
// Entrées (dossier --entrees) :
//   z1.mp4  intro parlée (Higgsfield Intone)          z2.mp4  « Voici Z12… Je vous montre » (OmniHuman 2.0)
//   z3.mp4  tour du menu, parlé (OmniHuman 2.0)       z5.mp4  conclusion + appel à l'action (OmniHuman 2.0)
//   v4.wav  voix de la scène de traitement (voix clonée « Zak », Higgsfield Seed Audio)
// Séquences d'interface (--sequences, sequences.cjs) : accueil.mp4, menu.mp4, traitement.mp4
// Panneaux (--panneaux, panneaux.cjs) : intro.png, voici.png, gains.png, cta.png, fin.png
// Usage : node montage.cjs --entrees D --sequences D --panneaux D [--sortie fichier.mp4]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const E = opt('entrees'); const S = opt('sequences'); const P = opt('panneaux');
const SORTIE = opt('sortie', path.join(__dirname, 'presentation-zak.mp4'));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'z12-montage-'));
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const duree = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const VID = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30'];
const AUD = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2'];
const FOND = '0x0c0f0e'; const VERT = '0x3fd49a';
const morceaux = [];
const fondu = (d) => `fade=t=in:st=0:d=0.25,fade=t=out:st=${(d - 0.25).toFixed(3)}:d=0.25`;
const afondu = (d) => `afade=t=in:st=0:d=0.08,afade=t=out:st=${(d - 0.15).toFixed(3)}:d=0.15`;

// Zak plein cadre à gauche (1080×1080, carré) + panneau à droite (840×1080).
function zakPanneau(nom, clip, debut, fin, panneau) {
  const d = fin - debut; const out = path.join(T, `${nom}.mp4`);
  ff(['-ss', String(debut), '-t', String(d), '-i', clip, '-loop', '1', '-t', String(d), '-i', panneau,
    '-filter_complex', `[0:v]scale=1080:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1080,unsharp=5:5:0.6,setsar=1[z];[1:v]scale=840:1080,setsar=1[p];[z][p]hstack=inputs=2,${fondu(d)}[v];[0:a]${afondu(d)}[a]`,
    '-map', '[v]', '-map', '[a]', ...VID, ...AUD, '-t', String(d), out]);
  morceaux.push(out);
}
// Interface plein cadre + Zak en médaillon (bas droite, liseré émeraude). segments = [[début, fin], …] de la séquence.
function interfaceZak(nom, sequence, segments, clip, debut, fin) {
  const d = fin - debut; const out = path.join(T, `${nom}.mp4`);
  const parts = segments.map(([a, b], i) => `[0:v]trim=${a}:${b},setpts=PTS-STARTPTS[s${i}]`).join(';');
  const cat = `${segments.map((_, i) => `[s${i}]`).join('')}concat=n=${segments.length}:v=1:a=0,fps=30,scale=1920:1080,setsar=1[ui]`;
  ff(['-i', sequence, '-ss', String(debut), '-t', String(d), '-i', clip,
    '-filter_complex', `${parts};${cat};[1:v]scale=392:392:force_original_aspect_ratio=increase,crop=392:392,pad=400:400:4:4:color=${VERT}[pip];[ui][pip]overlay=W-w-56:H-h-56,${fondu(d)}[v];[1:a]${afondu(d)}[a]`,
    '-map', '[v]', '-map', '[a]', ...VID, ...AUD, '-t', String(d), out]);
  morceaux.push(out);
}

// 1. Intro : Zak se présente.
const d1 = duree(path.join(E, 'z1.mp4'));
zakPanneau('01-intro', path.join(E, 'z1.mp4'), 0, Math.min(d1, 17.9), path.join(P, 'intro.png'));
// 2. « Voici Z12 AI CFO Suite. » — la page d'accueil, brièvement, Zak en médaillon.
interfaceZak('02-voici', path.join(S, 'accueil.mp4'), [[0.4, 3.9]], path.join(E, 'z2.mp4'), 0, 3.5);
// 3. « Je vous montre. »
zakPanneau('03-montre', path.join(E, 'z2.mp4'), 19.25, Math.min(duree(path.join(E, 'z2.mp4')), 20.6), path.join(P, 'voici.png'));
// 4. Le menu de l'application, Zak en médaillon : Studio, Tableau de bord, Documents, Gouvernance, Équipe.
interfaceZak('04-menu', path.join(S, 'menu.mp4'), [[0.5, 1.9], [3.6, 6.1], [7.8, 10.13], [11.4, 14.37], [15.6, 17.67]], path.join(E, 'z3.mp4'), 0, 11.2);
// 5. Traitement en direct : l'interface seule, la voix de Zak.
{
  const seq = path.join(S, 'traitement.mp4'); const ds = duree(seq); const voix = path.join(E, 'v4.wav');
  const d = duree(voix) + 1.6; const facteur = ds / (d - 0.2); const out = path.join(T, '05-traitement.mp4');
  ff(['-i', seq, '-i', voix, '-filter_complex', `[0:v]setpts=PTS/${facteur.toFixed(4)},fps=30,scale=1920:1080,setsar=1,${fondu(d)}[v];[1:a]adelay=500|500,apad,atrim=0:${d.toFixed(3)},${afondu(d)}[a]`,
    '-map', '[v]', '-map', '[a]', ...VID, ...AUD, '-t', String(d), out]);
  morceaux.push(out);
}
// 6. Conclusion : les gains, puis l'appel à l'action.
const d5 = duree(path.join(E, 'z5.mp4'));
zakPanneau('06-gains', path.join(E, 'z5.mp4'), 0, 7.9, path.join(P, 'gains.png'));
zakPanneau('07-cta', path.join(E, 'z5.mp4'), 7.9, d5, path.join(P, 'cta.png'));
// 7. Carte de fin.
{
  const out = path.join(T, '08-fin.mp4');
  ff(['-loop', '1', '-t', '4', '-i', path.join(P, 'fin.png'), '-f', 'lavfi', '-t', '4', '-i', 'anullsrc=r=48000:cl=stereo',
    '-filter_complex', `[0:v]scale=1920:1080,setsar=1,fade=t=in:st=0:d=0.4[v]`, '-map', '[v]', '-map', '1:a', ...VID, ...AUD, '-t', '4', out]);
  morceaux.push(out);
}

// Assemblage + normalisation du son.
const liste = path.join(T, 'liste.txt');
fs.writeFileSync(liste, morceaux.map((m) => `file '${m}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', liste, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', ...VID, ...AUD, '-movflags', '+faststart', SORTIE]);
fs.rmSync(T, { recursive: true, force: true });
console.log(`Vidéo : ${SORTIE} · ${duree(SORTIE).toFixed(1)} s · ${(fs.statSync(SORTIE).size / 1048576).toFixed(1)} Mo`);
