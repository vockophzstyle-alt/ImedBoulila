# Brief : site portfolio d'Imed Amine Boulila

À lire en entier avant d'écrire du code.

## Objectif
Un portfolio en ligne **très visuel, plein d'animations, avec très peu de texte**. Il reprend le thème du portfolio PDF : fond sombre, tracés à la plume en néon, une couleur néon par projet.
Le site est **bilingue français / anglais**, avec un bouton **FR | EN** toujours visible pour que le visiteur change de langue lui-même.

## Contraintes techniques
- Site statique en HTML, CSS et JavaScript, sans étape de build. Il est déployé sur **Vercel** à partir d'un dépôt GitHub. La bibliothèque GSAP est permise par CDN.
- **Langues :** tous les textes viennent de `i18n/fr.json` et `i18n/en.json`. Les éléments portent un attribut `data-i18n="clé"`.
  - Le choix est enregistré dans `localStorage`, dans un `try/catch`.
  - La langue du navigateur sert de choix par défaut.
  - L'attribut `<html lang>` change avec la langue.
  - Le paramètre `?lang=en` fonctionne aussi, pour les liens directs.
  - Les traductions déjà validées se trouvent dans `docs/textes-fr-en.json`. **Ne pas réécrire ces textes**, les reprendre tels quels.
- **Performance :** les images sont en `loading="lazy"`, la vidéo est en `preload="metadata"`. Le site doit rester fluide sur téléphone.
- **Accessibilité :** respecter `prefers-reduced-motion` en coupant ou en réduisant les animations. Toutes les images ont un texte alternatif bilingue.
- La typographie française suit les règles du Ramat :
  - une espace fine insécable (U+202F) avant `! ? ;` et à l'intérieur de « » ;
  - une espace insécable (U+00A0) avant `:` ;
  - des apostrophes typographiques ’.
  - Exception : la marque OLLO! s'écrit toujours sans espace.

## Identité visuelle
- **Fond :** `#151413`, avec une très légère texture de grain (`assets/img/grain.jpg`, en surimpression à faible opacité). Texte en `#F2EFEA`, texte secondaire en `#CFC8BE` et `#8E877D`.
- **Polices :** Space Grotesk (400, 500 et 700 ; titres et texte courant) et Space Mono (accents secondaires, noms de projets, accroches). Les deux viennent de Google Fonts.
- **Bleu néon de la présentation :** `#2F86FF`.
- **Néon de chaque projet :**

| # | Projet | Néon |
|---|---|---|
| 01 | Onze | `#FF5A1F` |
| 02 | Éclipse | `#FFC93C` |
| 03 | Hors Cadre | `#FF6A2B`. Sur l'accueil et le contact, ce tracé est en bleu `#2F86FF`. |
| 04 | NURA | `#2BFFA0` |
| 05 | Mise en bouche | `#FFE29A` |
| 06 | OLLO! | `#FF2E5B` |
| 07 | L'Art du Café | `#FF9A4D` |
| 08 | Charlotte Macarons | `#FF7AB8` |

- **Effet néon :** un trait SVG de 2 px et un `filter: drop-shadow(0 0 6px C) drop-shadow(0 0 16px C88)`.
- **Le tracé à la plume :** des courbes de Bézier avec des points d'ancrage carrés de 10 px et des poignées (un trait fin terminé par un petit cercle).
- **Ambiance de chaque projet :** le fond est légèrement teinté par sa couleur, avec des lueurs en `radial-gradient` à environ 15 à 20 % d'opacité.

## Structure, une seule page, défilement vertical
1. **Accueil**
   - « PORTFOLIO » en très grand, en contour néon bleu (`-webkit-text-stroke`, sans remplissage).
   - **Animation :** 8 tracés aux couleurs des projets partent d'un point d'ancrage blanc à gauche et s'ouvrent en éventail vers la droite. Ils se dessinent au chargement, avec un `stroke-dashoffset` animé.
   - Ton nom, « Designer graphique / Graphic designer », et le sélecteur FR | EN.
2. **Un fil conducteur :** une ligne néon se dessine au défilement, reliant les sections, et prend la couleur du projet en cours.
3. **Les 8 projets.** Pour chacun : le numéro, le nom, une accroche courte et 3 mots-clés. Pas de paragraphe. Ensuite les visuels en grand et une animation propre au projet.

| Projet | Images (`assets/img`) | Animation |
|---|---|---|
| Onze | `onze_proc`, `om_obj`, `om_cartes` | Le tracé de la route 11 se dessine, se simplifie, se double et devient le logo. |
| Éclipse | `ecl_cans`, `ecl_labels`, `ecl_sv2` | Au défilement, un disque lunaire passe de Penumbra à Umbra puis à Zenith, et la couleur d'accent change en même temps. |
| Hors Cadre | `hc_pist`, `hc_fac`, `hc_bus`, `hc_l02.png`, et la vidéo `assets/video` | La vidéo After Effects joue en boucle sans le son, avec un bouton pour activer le son. Au survol du logo, la pièce orange sort du cadre. |
| NURA | `nura_home_mk2`, `nura_prod_mk2` | Un défilement automatique dans un cadre d'ordinateur et un cadre de téléphone. Lien vers https://nura-soins-botaniques.vercel.app |
| Mise en bouche | `meb_wrap3`, `meb_flat3`, et les pages du livre dans `assets/book` | Un livre qu'on feuillette, avec des pages qui tournent au clic ou au glissement. Lien vers https://miseenbouche-livre.vercel.app |
| OLLO! | `ollo_letters`, `ollo_board`, `ollo_bag`, `ollo_poster` | Charger `assets/fonts/OLLO-Regular.otf` avec `@font-face`. Les lettres se construisent à partir du cercle et du trait. Ajouter un petit champ de test où le visiteur tape du texte dans la police. |
| L'Art du Café | `cafe_em`, `cafe_im`, `cafe_fi` | Le dépliant se déplie en 3 volets, en 3D CSS. |
| Charlotte Macarons | `charlotte` | Les pièces de papeterie glissent et se posent une à une. |

4. **Profil**
   - Le titre « PROFIL. / PROFILE. », un texte court, Formation et Langues.
   - **Pas de CV sur le site :** aucun bouton ni lien de téléchargement. Le site ne montre que le portfolio de designer.
   - Les icônes des logiciels (`icon_*.png`) avec un halo néon de leur couleur :

     | Logiciel | Couleur |
     |---|---|
     | Illustrator | `#FF9A00` |
     | Photoshop | `#31A8FF` |
     | InDesign | `#FF3366` |
     | After Effects | `#D291FF` |
     | Figma | `#1ABCFE` |
     | Lightroom | `#4FC8FF` |

   - **Les icônes des logiciels sont animées :**
     - À l'apparition de la section, elles entrent **une par une**, en fondu avec une légère remontée et un décalage de 0,1 s entre chacune. Leur halo néon **s'allume** ensuite, comme un néon qu'on branche, avec un bref clignotement.
     - Une **pulsation lente** du halo, d'environ 3 s, garde les icônes vivantes. Les pulsations sont décalées d'une icône à l'autre.
     - **Au survol ou au toucher**, l'icône monte légèrement, son halo s'intensifie et son nom apparaît dans sa couleur.
     - **Six tracés néon** passent sous la section, un par logiciel et dans sa couleur, comme sur la page Profil du PDF. Ils se dessinent au défilement, et chacun a un point d'ancrage posé sur sa courbe.
     - Avec `prefers-reduced-motion`, les icônes s'affichent directement avec leur halo fixe, sans clignotement ni pulsation.

5. **Contact**
   - « Parlons de votre / prochain projet » ou « Let’s talk about / your next project ». La deuxième ligne est en blanc, avec un léger reflet des couleurs des tracés en bas des lettres (`background-clip: text`).
   - Les 8 tracés convergent vers un petit point d'ancrage blanc.
   - Le courriel imed.boulila@hotmail.com et la ville, Ottawa (Ontario).

## Étapes, à faire dans cet ordre en attendant la validation d'Imed entre chaque
1. L'accueil, le fil conducteur, le sélecteur de langue, **Éclipse** et **Hors Cadre**.
2. Les 6 autres projets.
3. Le profil, le contact, les tests sur téléphone et le déploiement sur Vercel.

## Règles
- **N'inventer aucun design.** On utilise seulement les images fournies. Pas de faux produits ni de faux clients.
- Les visuels de Sushi Kobo et de Numen sont **exclus** du site.
- Aucun texte long : ne pas dépasser 2 lignes par projet.
