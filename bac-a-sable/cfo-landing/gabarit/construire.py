#!/usr/bin/env python3
"""Construit bac-a-sable/cfo-landing/{a,b}/index.html à partir de entrees/cfo-landing/index.html.
Usage : python3 bac-a-sable/cfo-landing/gabarit/construire.py
Les médias ne sont pas copiés : chaque variante reçoit des liens symboliques vers entrees/cfo-landing/
(vidéo, photos, logo d'origine) et vers bac-a-sable/cfo-landing/medias/ (poster et logo recadré, dérivés légers).
"""
import os, re, sys

ICI = os.path.dirname(os.path.abspath(__file__))
BAC = os.path.dirname(ICI)
RACINE = os.path.dirname(os.path.dirname(BAC))
ENTREE = os.path.join(RACINE, 'entrees', 'cfo-landing')
SOURCE = open(os.path.join(ENTREE, 'index.html'), encoding='utf-8').read()


def remplacer(texte, ancien, nouveau, compte=1):
    n = texte.count(ancien)
    if n != compte:
        sys.exit(f'motif trouvé {n} fois au lieu de {compte} : {ancien[:70]!r}')
    return texte.replace(ancien, nouveau)


def entre(texte, debut, fin, nouveau):
    i = texte.index(debut)
    j = texte.index(fin, i) + len(fin)
    return texte[:i] + nouveau + texte[j:]


POLICES = {
    'a': '<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">',
    'b': '<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@400;500&family=Instrument+Serif&display=swap" rel="stylesheet">',
}

FLECHE = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>'

HERO = {
    'a': f'''<section class="hero" id="hero">
  <video class="hero-video" autoplay muted playsinline preload="auto" poster="hero-poster.jpg" id="heroVideo" aria-hidden="true">
    <source src="hero-video.mp4" type="video/mp4" />
  </video>
  <div class="hero-video-overlay"></div>
  <div class="hero-inner">
    <div class="hero-texte">
      <p class="hero-meta entree">Anticipez. Analysez. Décidez. Performez.</p>
      <h1 class="hero-title entree">Le bureau CPA virtuel des PME québécoises</h1>
      <p class="hero-sub entree">Un orchestrateur multi-agents mobilise 9 spécialistes virtuels (fiscalité, audit, trésorerie, M&amp;A) et livre des décisions financières en secondes, pas en semaines.</p>
      <div class="hero-cta-row entree">
        <a class="cta-primary" id="ctaMag" href="/register"><span>Démarrer une analyse</span>{FLECHE}</a>
        <a class="cta-secondary" href="#orchestration">Voir l'orchestrateur en action</a>
      </div>
      <p class="hero-pied entree">
        <a class="lien-discret" href="#pledge">Loi 25 / C-27 · notre engagement</a>
        <span class="lien-muet mono">v3.3 · hébergé au Québec</span>
      </p>
    </div>
  </div>
</section>''',
    'b': f'''<section class="hero" id="hero">
  <video class="hero-video" autoplay muted playsinline preload="auto" poster="hero-poster.jpg" id="heroVideo" aria-hidden="true">
    <source src="hero-video.mp4" type="video/mp4" />
  </video>
  <div class="hero-video-overlay"></div>
  <div class="hero-inner">
    <div class="hero-texte">
      <p class="hero-meta entree">v3.3 · 9 spécialistes virtuels · Hébergé au Québec</p>
      <h1 class="hero-title entree">
        <span class="title-line">L'intelligence</span>
        <span class="title-line accent">artificielle</span>
        <span class="title-line">au service du CFO.</span>
      </h1>
      <p class="hero-sub entree">Un orchestrateur multi-agents qui mobilise 9 spécialistes virtuels — fiscalité, audit, trésorerie, M&amp;A — pour livrer des décisions financières en secondes, pas en semaines.</p>
      <p class="hero-rotate entree">Anticipez · Analysez · Décidez · Performez · Triomphez</p>
      <div class="hero-cta-row entree">
        <a class="cta-primary" id="ctaMag" href="/register"><span>Démarrer une analyse</span>{FLECHE}</a>
        <a class="cta-secondary" href="#orchestration">Voir l'orchestrateur en action</a>
      </div>
      <p class="hero-pied entree"><a class="lien-discret" href="#pledge">Loi 25 / C-27 · notre engagement</a></p>
    </div>
  </div>
</section>''',
}

NAV = '''<nav class="nav" aria-label="Navigation principale">
  <div class="nav-inner">
    <a class="nav-brand" href="#hero">
      <img class="nav-logo" src="z12-marque.png" width="98" height="72" alt="Z12 AI CFO Suite" />
    </a>
    <div class="nav-links">
      <a href="#agents">Équipe</a>
      <a href="#orchestration">Orchestration</a>
      <a href="#difference">Différence</a>
      <a href="#pledge">Loi 25 / C-27</a>
      <a href="#pricing">Tarifs</a>
    </div>
    <a class="nav-login" href="/login" id="navLogin">Se connecter</a>
    <a class="nav-cta" href="/register" id="navCtaApp">S'inscrire</a>
  </div>
</nav>'''

DEMARRAGE = r'''/* ========================================================
   DÉMARRAGE — sans écran de chargement
   Le contenu est visible sans JavaScript ; GSAP n'ajoute que l'entrée
   du hero et l'effet fort (le schéma d'orchestration).
======================================================== */
const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const avecGsap = !!(window.gsap && window.ScrollTrigger);
if (avecGsap && !mouvementReduit) document.documentElement.classList.add('anime');
if (avecGsap) gsap.registerPlugin(ScrollTrigger);
'''

INTRO = r'''function introAnim(){
  startHeroVideoFreeze();
  if (avecGsap && !mouvementReduit) {
    gsap.from('.hero .entree', { y: 12, opacity: 0, duration: 0.5, stagger: 0.06, ease: 'expo.out', clearProps: 'all' });
    startShowcase();
  } else {
    showcaseStatique();
  }
  if (avecGsap) wowEffects();
}

/* Schéma d'orchestration sans animation : état final affiché d'emblée */
function showcaseStatique(){
  document.querySelectorAll('.wf-node').forEach(n => n.classList.add('active'));
  document.querySelectorAll('.wf-path').forEach(p => p.classList.add('lit'));
  const t = document.getElementById('wfTimer');
  if (t) t.textContent = '38.0s';
}
introAnim();'''

WOW = r'''function wowEffects(){
  /* Indicateur de section : état actif */
  const dots = document.querySelectorAll('.sec-dot');
  ['hero','stats','agents','orchestration','difference','pledge','pricing','cta'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el, start: 'top 50%', end: 'bottom 50%',
      onToggle: self => {
        if (self.isActive) dots.forEach(d => d.classList.toggle('on', d.dataset.sec === id));
      }
    });
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());
}'''

AJOUTS_JS = r'''
/* ========================================================
   ACCESSIBILITÉ — ajouts sans changer le comportement
======================================================== */
// FAQ : l'état ouvert/fermé est aussi annoncé (aria-expanded), synchronisé après le gestionnaire d'origine.
document.querySelectorAll('#faqGrid button').forEach(btn => {
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', () => {
    document.querySelectorAll('#faqGrid button').forEach(b =>
      b.setAttribute('aria-expanded', String(b.parentElement.classList.contains('open'))));
  });
});
// Vidéo du hero : pas de lecture automatique si l'utilisateur limite le mouvement.
if (mouvementReduit) { const v = document.getElementById('heroVideo'); if (v) { v.removeAttribute('autoplay'); v.pause(); } }
'''


def construire(v):
    h = SOURCE
    h = remplacer(h, h[h.index('<link href="https://fonts.googleapis.com/css2'):h.index('display=swap" rel="stylesheet">') + len('display=swap" rel="stylesheet">')], POLICES[v])
    css = open(os.path.join(ICI, 'base.css'), encoding='utf-8').read() + '\n' + open(os.path.join(ICI, f'{v}.css'), encoding='utf-8').read()
    h = entre(h, '<style>', '</style>', '<style>\n' + css + '</style>')
    h = remplacer(h, '<meta name="description"', '<meta name="theme-color" content="%s" />\n<meta name="description"' % ('#111210' if v == 'a' else '#f6f3ec'))

    # Décor retiré : barre de progression, écran de chargement, canevas, curseur, défilant
    h = remplacer(h, '<div class="scroll-progress"><div class="scroll-progress-bar" id="scrollBar"></div></div>\n', '')
    h = remplacer(h, '<nav class="section-indicator" id="secInd">', '<nav class="section-indicator" id="secInd" aria-label="Sections de la page">')
    h = entre(h, '<!-- ===== LOADER ===== -->', '</div>\n</div>', '')
    h = remplacer(h, '<!-- ===== BACKGROUND CANVAS ===== -->\n<canvas id="bgCanvas"></canvas>\n', '')
    h = remplacer(h, '<!-- ===== CURSOR ===== -->\n<div class="cursor" id="cursor"></div>\n', '')
    h = entre(h, '<!-- ===== MARQUEE ===== -->', '</section>', '')
    h = remplacer(h, '  <div class="cta-glow"></div>\n', '')

    h = entre(h, '<nav class="nav">', '</nav>', NAV)
    h = entre(h, '<section class="hero" id="hero">', '</section>', HERO[v])

    # Chiffres : valeur finale dans le HTML (lisible sans script), data-to conservé
    for a, b in [('data-to="9">0<', 'data-to="9">9<'), ('data-to="38">0<', 'data-to="38">38<'),
                 ('data-to="27">0<', 'data-to="27">27<'), ('data-to="99.8" data-decimals="1">0<', 'data-to="99.8" data-decimals="1">99.8<')]:
        h = remplacer(h, a, b)
    # Bandeau de confiance : le faux « logo » (le nom du produit lui-même) est retiré
    h = remplacer(h, '<span class="trust-logo">Z12 AI CFO Suite</span>', '')

    # Orchestration : styles en ligne remplacés par des classes
    h = entre(h, '''<div style="position:absolute;top:14px;left:18px''', '''<span id="wfTimer">00.0s</span>
        </div>''', '''<div class="wf-entete" aria-hidden="true"><span class="wf-entete-titre">Workflow live · #4521</span><span id="wfTimer">00.0s</span></div>''')
    h = remplacer(h, '<svg class="workflow-svg" viewBox="0 0 600 520" preserveAspectRatio="xMidYMid meet">',
                  '<svg class="workflow-svg" viewBox="0 0 600 520" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Schéma : la question passe par l\'orchestrateur, quatre spécialistes travaillent en parallèle, puis une synthèse exécutive">')
    h = remplacer(h, 'style="font-size:7px">plan', 'style="font-size:10px">plan')
    h = remplacer(h, 'style="font-size:8px">EV', 'style="font-size:10px">EV')

    # Titres dans l'ordre (h4 → h3), prix « sur mesure » sans style en ligne
    h = h.replace('<h4>', '<h3>').replace('</h4>', '</h3>')
    h = remplacer(h, '<div class="price-amt" style="font-size:38px;margin-top:18px">Sur mesure</div>', '<div class="price-amt sur-mesure">Sur mesure</div>')
    h = remplacer(h, '<div class="price-amt"><span class="cur">$</span>349', '<div class="price-amt"><span class="total"><span class="cur">$</span>349</span>')

    # Pied : logo allégé, ancres mal formées neutralisées
    h = remplacer(h, '''<div class="foot-brand"><img src="/z12-logo.png" alt="Z12 AI CFO Suite" style="width:220px;height:auto;margin-bottom:6px;filter:brightness(1.45) contrast(1.3) saturate(1.3) drop-shadow(0 0 20px rgba(120,220,160,.35))"/></div>''',
                  '<img class="foot-logo" src="z12-marque.png" width="87" height="64" alt="Z12 AI CFO Suite" loading="lazy" />')
    h = remplacer(h, '<a <!-- Cas clients à venir -->', '<!-- Cas clients à venir -->')
    h = remplacer(h, '<a <!-- CGU à venir -->', '<!-- CGU à venir -->')
    h = remplacer(h, '<a <!-- Statut à venir -->', '<!-- Statut à venir -->')

    if v == 'a':
        for ancien, nouveau in [('01 · RAG bilingue', 'RAG bilingue'), ('02 · Orchestration adaptative', 'Orchestration adaptative'), ('03 · Conformité Loi 25', 'Conformité Loi 25')]:
            h = remplacer(h, ancien, nouveau)
        h = remplacer(h, '<div class="foot-bot">\n    <span>© 2026 Z12 AI CFO Suite · </span>', '<div class="foot-bot">\n    <span>© 2026 Z12 AI CFO Suite</span>')

    # Médias en chemins relatifs (servis par liens symboliques)
    h = h.replace('src="/', 'src="').replace('`/team-member-', '`team-member-')

    # Script : démarrage, entrée, effet fort, accessibilité
    h = remplacer(h, '<script>\n/* ========================================================\n   AGENT DATA', '<script>\n' + DEMARRAGE + '\n/* ========================================================\n   AGENT DATA')
    h = entre(h, '/* ========================================================\n   LOADER', 'introAnim, \'-=0.5\');\n}', '')
    h = remplacer(h, 'splitWords();\n', '')
    h = entre(h, 'function introAnim(){', '  wowEffects();\n}', INTRO)
    h = entre(h, 'function wowEffects(){', '  window.addEventListener(\'load\', () => ScrollTrigger.refresh());\n}', WOW)
    # Carrousel : pause pendant le focus clavier, pas de défilement automatique en mouvement réduit
    h = remplacer(h, '''function resetCarTimer() {
  clearInterval(carTimer);
  carTimer = setInterval(carNext, 3200);
}''', '''let carPause = mouvementReduit;
function resetCarTimer() {
  clearInterval(carTimer);
  if (carPause) return;
  carTimer = setInterval(carNext, 3200);
}''')
    h = remplacer(h, "document.getElementById('carousel').addEventListener('mouseleave', resetCarTimer);",
                  "document.getElementById('carousel').addEventListener('mouseleave', resetCarTimer);\n"
                  "['carousel', 'carDots'].forEach(id => {\n"
                  "  const el = document.getElementById(id);\n"
                  "  el.addEventListener('focusin', () => { carPause = true; clearInterval(carTimer); });\n"
                  "  el.addEventListener('focusout', () => { carPause = mouvementReduit; resetCarTimer(); });\n"
                  "});")
    h = remplacer(h, '\n</script>\n</body>', AJOUTS_JS + '</script>\n</body>')

    dossier = os.path.join(BAC, v)
    os.makedirs(dossier, exist_ok=True)
    open(os.path.join(dossier, 'index.html'), 'w', encoding='utf-8').write(h)
    liens = {f: os.path.join(ENTREE, f) for f in os.listdir(ENTREE) if f.endswith(('.mp4', '.jpg', '.png'))}
    liens.update({f: os.path.join(BAC, 'medias', f) for f in ('hero-poster.jpg', 'z12-marque.png')})
    for nom, cible in liens.items():
        chemin = os.path.join(dossier, nom)
        if os.path.lexists(chemin):
            os.remove(chemin)
        os.symlink(os.path.relpath(cible, dossier), chemin)
    print(f'{v} : {len(h)} octets, {len(liens)} liens symboliques')


for v in ('a', 'b'):
    construire(v)
