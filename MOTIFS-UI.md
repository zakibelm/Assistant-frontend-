# Motifs UI — vocabulaire de finition

Référence pour l'agent `expert-frontend`. Claude Code sait déjà coder ces motifs : il suffit de les **demander par leur nom**.
Règle d'usage : choisir 1 à 3 motifs par écran, jamais plus d'une « brique waow » par page. Vérifier ensuite avec les outils de contrôle (captures, Lighthouse, accessibilité, motion-lint) et respecter `prefers-reduced-motion`.

Source : synthèse et document consolidé de Lili (Meta AI), 8 décembre 2026, à partir des séries StefBuilds et Cenit Officiel. (n° X) = rang donné par le créateur dans sa liste.

## 1. Catalogue StefBuilds — 130 motifs

### Menus
Hamburger Morph · Fullscreen Overlay · Side Drawer · Circle Expand (n° 4, « so smooth ») · Bottom Sheet · Tab Bar Pill · Dropdown Stagger · Radial Menu · Mega Menu · Command Palette

### Défilement (scroll)
Parallax · Fade Up · Sticky Zoom (n° 3, effet Apple) · Horizontal Scroll · Text Fill · Progress Bar · Card Stack · Reveal Mask · Number Scroll · Pin & Swap

### Carrousels d'images
Fade · Swipe Cards · Ken Burns · Thumbnail Strip · Netflix Row (n° 5) · Before & After · Stacked Deck · Infinite Marquee · Zoom Gallery · Polaroids

### Curseurs (ordinateur seulement)
Trail · Spotlight · Magnetic · Blob Follow · Sparkles (n° 5) · Emoji Rain · Ring Follow · Text Cursor · Paint Brush · Gravity Dots
Note : surtout décoratifs, sauf Spotlight et Text Cursor. Désactiver sur écran tactile.

### Graphiques animés
Bar Grow · Line Draw · Donut Fill · Bar Race (n° 4) · Area Wave · Radial Bars · Live Ticker · Heatmap · Funnel · Sparkline Cards

### Notifications (toasts)
Slide In · Stacked · Progress Toast · Confetti Success (n° 4) · Dynamic Island · Undo Toast · Error Shake · Bubble Pop · Ticker · Achievement Unlock

### Paiement (checkout, Claude + Stripe)
One-Page Classic · Progress Steps · One-Tap Pay · Live Card · Urgency · One-Click Upsell (n° 6, « makes more money ») · Dark Premium · Promo Code · Plan Toggle · Thank You Page

### Sections de prix
Classic Three · Yearly Toggle · Popular Glow (n° 3) · Price Slider · Comparison Table · Dark Premium · Single Plan · Pay What You Want · Credits Calculator · Lifetime Deal

### Pages « bientôt disponible »
Flip Countdown · Waitlist Count · Blurred Peek · Rocket Fuel · Typewriter · Glitch Reveal · Referral Ladder (n° 7, « grows itself ») · Gradient Orb · Daily Teasers · Early Price
Note : seuls Waitlist Count, Referral Ladder et Early Price font un vrai travail marketing ; les autres sont surtout des habillages du même formulaire de courriel.

### Cartes au survol
Lift Shadow · 3D Tilt (n° 2, « feels expensive ») · Glow Border · Image Zoom · Flip Card · Spotlight Card · Reveal Info · Gradient Shift · Stack Fan · Magnetic Card

### Écrans de connexion
Split Image · Glass Card · Magic Link · Passkey · Watching Eyes (n° 5, « watches you type ») · Social Buttons · Code Input · Dark Neon · Minimal · Illustrated

### Barres de recherche
Expanding Icon · Spotlight Glow · Rotating Hint · Live Results · Voice Search · Filter Chips · Gradient Border (n° 7) · Recent + Trending · Image Results · Ask AI

### Pages 404
Lost Astronaut · Unplugged · Glitch · Brick Breaker (n° 4, jeu jouable) · Melting · Flashlight · Falling Letters · No Signal · Paper Plane · Treasure Map
Note : Brick Breaker et Treasure Map remplissent le mieux le rôle d'une 404 : ramener le visiteur vers une page qui fonctionne.

## 2. Cenit Officiel — 10 animations qui « déplatissent » un site
Magnetic Button · Cursor Spotlight · Tilt Card · Scroll Reveal · Sticky Nav · Hover Feedback · Dropdown Menu · Custom Cursor · Smooth Scrolling · Back-to-Top Button
Implémentation conseillée : Lenis pour Smooth Scrolling, GSAP + ScrollTrigger pour Scroll Reveal.

## 3. Sélection par projet de Zaki
| Projet | Motifs retenus |
|---|---|
| App CO-OP / tableaux de bord | Tab Bar Pill, Command Palette, Bottom Sheet ; Bar Grow, Donut Fill, Sparkline Cards en animation d'entrée |
| ZonePredict | Bar Grow, Donut Fill, Sparkline Cards en animation d'entrée |
| Landings Coop Taxi et Z12-Media | Fade Up, Number Scroll, Sticky Zoom, Progress Bar au défilement ; trio Cenit Sticky Nav + Scroll Reveal + Magnetic Button sur le bouton d'action principal de la landing Z12-Media (finition manquante) |
| Offre réception vocale | Classic Three (Essentiel 499 $ / Professionnel 699–899 $), Comparison Table pour les périmètres, Price Slider basé sur les minutes d'appels par mois ; paiement : One-Page Classic, Promo Code, Plan Toggle ; One-Click Upsell seulement pour un vrai module complémentaire |
| Pré-lancement Z12 Voice | Referral Ladder sur la page de liste d'attente du pilote plomberie-chauffage |
| DrivePilot | Watching Eyes en ajout possible au Flip Login du 30 novembre |
| Toutes les apps | 404 Brick Breaker ou Treasure Map, qui retiennent le visiteur au lieu de le perdre |

## 4. Couche qualité (pour que ça ne « sente pas l'IA »)
Déjà dans l'assistant : unslop, impeccable, hallmark, frontend-design, web-design-guidelines, motion-design, motion-site, outils de contrôle.
Pistes à évaluer avant ajout (en partie redondantes) :
- `/interface-design` (janm_ux) : tableaux de bord et SaaS au niveau Linear, Vercel, Stripe. Pas pour les landing pages.
- UI State Expander (Figma) : déplier un écran en tous ses états (chargement, vide, erreur, désactivé, données partielles, récupération).
- `/anatomy` : expliquer un concept en figures SVG.
- `/figma-generate-design` : skill officiel Figma (exige figma-use et le serveur MCP Figma).
- Taste Skill, puis DESIGN.md avant de construire.

Chaîne de travail de Zaki : Taste Skill → DESIGN.md → construire → contrôle visuel (Playwright ou captures) → Web Interface Guidelines → unslop.

Autres ressources sauvegardées (à consulter au besoin) : Modern Web Guidance, Image to Code, img2threejs, React Bits, 21st.dev, Animation Handbook, screenshot-to-code, HorizonX ; GSAP et Lenis pour l'animation.
Note : les créateurs gardent leurs prompts derrière « DM me PROMPT » ; ce qui est utilisable, ce sont les noms et les démos. D'où la règle : demander chaque motif par son nom.
