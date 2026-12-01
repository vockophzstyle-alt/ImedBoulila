# Corrections et nouvelles demandes : version 2

À lire en entier. **Ne pas tout faire d'un coup :** suivre les lots dans l'ordre, et montrer le résultat à Imed après chaque lot.
Les règles de `BRIEF.md` s'appliquent toujours : n'inventer aucun design, textes en français et en anglais, respecter `prefers-reduced-motion`.

Les nouveaux fichiers sont dans **`assets/3d/`** :

| Fichiers | Contenu |
|---|---|
| `label_penumbra.jpg`, `label_umbra.jpg`, `label_zenith.jpg` | Les 3 étiquettes de canette à plat, haute définition, pour envelopper les canettes en 3D |
| `moon_penumbra.png`, `moon_umbra.png`, `moon_zenith.png` | Les 3 lunes **exactes** tirées des étiquettes, sur fond transparent |
| `coaster_recto.jpg`, `coaster_verso.jpg` | Le sous-verre, recto et verso |
| `onze_map.jpg` | La carte de la route 11, de North Bay à Hearst |
| `onze_step1.jpg`, `onze_step2.jpg`, `onze_step3.jpg` | Le tracé réel, puis simplifié, puis doublé en symbole |
| `onze_logo.png`, `onze_symbol.png` | Le logo complet et le symbole seul, sur fond transparent |

On trouve aussi `assets/img/cafe_fe.jpg`, l'extérieur du dépliant à plat.

---

## Lot 1 : corrections générales
1. **Supprimer « 2026 » partout** : l'accueil, les mots-clés des projets et le pied de page.
2. **Le Profil devient la 2ᵉ section**, juste après l'accueil et avant Onze. Mettre à jour l'ordre de la navigation et du fil conducteur.
3. **Les tracés néon sont animés en permanence** sur toutes les sections, pas seulement à l'accueil et au contact :
   - une lueur qui avance le long du trait, un léger mouvement des courbes, ou les deux ;
   - **ils ne passent jamais sur du texte**. Calculer les zones occupées par le texte (avec `getBoundingClientRect`) et faire passer les courbes dans les espaces vides, ou derrière les images ;
   - la couleur du tracé change avec le projet.
4. Appliquer aussi les corrections de la version précédente :
   - pas de contenu caché sous l'en-tête fixe (`scroll-margin-top` et un espace en haut de chaque section) ;
   - à l'accueil, les tracés passent sous « PORTFOLIO » et non à travers ;
   - au contact, les tracés convergent sous le titre, et « prochain projet » a un reflet coloré en bas des lettres ;
   - la page totale fait environ 12 000 px. Les sections animées ne dépassent pas 1,5 écran.

## Lot 2 : Éclipse
1. **Les lunes doivent être identiques au design des canettes.** Utiliser `moon_*.png`, pas un dessin refait.
2. **Effet de particules :** chaque lune est reconstruite en particules en échantillonnant les pixels de son image, dans un canvas ou WebGL. Les particules gardent l'effet éparpillé du design.
   - **Au survol de la souris**, les particules proches s'écartent du curseur, puis reviennent doucement à leur place.
   - Le passage d'une phase à l'autre se fait au défilement : Penumbra, puis Umbra, puis Zenith.
   - Sur téléphone, prévoir moins de particules, et un effet au toucher plutôt qu'au survol.
3. **Des canettes en 3D** avec three.js, par CDN :
   - un cylindre aux proportions d'une canette de 473 ml, avec un couvercle et un fond métalliques ;
   - l'étiquette `label_*.jpg` enroulée sur tout le tour ;
   - les canettes tournent lentement, et le visiteur peut les faire pivoter avec la souris ou le doigt pour voir le design complet ;
   - les 3 canettes sont posées sur les **sous-verres en 3D** (`coaster_recto` et `coaster_verso`) ;
   - un éclairage doux, avec des reflets métalliques.
4. **Supprimer les mockups photos de canettes.** La 3D les remplace.

## Lot 3 : Onze
1. **L'animation du logo commence par la carte.** `onze_map.jpg` apparaît, puis le tracé de la route 11 s'illumine dessus. Ensuite la carte s'efface, le tracé se simplifie (`onze_step2`), se double (`onze_step3`) et devient le logo final (`onze_logo.png`).
   L'animation est pilotée par le défilement et dure environ 1,5 écran.
2. **La carte de visite en 3D :** une seule carte qui tourne et montre son recto et son verso. Le visiteur peut la faire pivoter.
   ⚠️ **Il faut les visuels à plat de la carte** (recto et verso) : à demander à Imed. Ne pas les recréer.
3. **Les objets en 3D :** le pull, le sac, la bouteille et le bonnet, avec `onze_symbol.png` ou `onze_logo.png` appliqué dessus comme dans le *brandbook*. **Supprimer les photos de mockups.**
   Pour avoir des objets réalistes, il faut des **modèles 3D (.glb)**. Indiquer à Imed où en télécharger gratuitement sous licence libre (CC0 ou CC-BY), par exemple Poly Pizza ou Sketchfab avec le filtre « téléchargeable ». **Attendre ses fichiers** plutôt qu'improviser des formes peu crédibles.

## Lot 4 : Hors Cadre
1. **Une intro dans l'esprit de l'Éclipse :** le logo se construit par étapes. La pièce orange apparaît, puis les cadres se tracent, puis le nom. On utilise les éléments du logo (`assets/img/hc_l02.png`). Si des calques séparés sont nécessaires, les demander à Imed.
2. **La vidéo After Effects juste en dessous**, avec un bouton pour activer le son.
3. **Supprimer** les autres mockups (façade, abribus) et l'image du processus.

## Lot 5 : NURA
- Garder le design actuel.
- **Ajouter le défilement automatique de la page des produits** (`nura_prod_mk2.jpg`), comme pour la page d'accueil, sur l'ordinateur et sur le téléphone.

## Lot 6 : Mise en bouche
Une animation en une seule séquence, pilotée par le défilement :
1. Le livre fermé apparaît vu de loin, avec la couverture `assets/book/front.jpg`.
2. La caméra **zoome** sur la couverture.
3. La couverture s'ouvre et les pages **se feuillettent une par une**, de `p-01` à `p-17`, avec un vrai effet de page qui tourne.
4. On termine sur la **4ᵉ de couverture** (`back.jpg`).
5. La caméra **dézoome** et le livre revient à sa place.

Garder les flèches et le glissement du doigt pour feuilleter à la main. Une fois l'animation réussie, **supprimer** les mockups « Couverture complète » et « Double page ».

## Lot 7 : OLLO!
1. **Animer le mot « OLLO! » au milieu de la section**, avec la police OLLO. Par exemple, les lettres se construisent à partir du cercle et du trait, puis respirent en néon.
2. **Le champ de test est vide au départ**, avec le texte indicatif « Type here » ou « Tapez ici » selon la langue. On le fait avec l'attribut `placeholder`, comme un vrai champ de formulaire.
3. **Les mockups en 3D**, chacun avec une animation qui correspond au design :
   - un **tableau-menu** posé, avec le texte qui s'écrit ;
   - un **sac de café** qui tourne ;
   - une **affiche-spécimen** qui se déroule ou flotte.

   **Supprimer les photos de mockups.**
   ⚠️ **Il faut les visuels à plat** du menu, du sac de café et de l'affiche : à demander à Imed.

## Lot 8 : L'Art du Café
1. **Le dépliant en 3D, recto et verso :** `cafe_fe.jpg` à l'extérieur et `cafe_fi.jpg` à l'intérieur. On a trois volets égaux, avec les plis aux tiers. Le dépliant s'ouvre et se referme, et on peut le retourner.
2. **Supprimer les photos de mockups.** Le dépliant 3D suffit.

## Lot 9 : Charlotte Macarons
En 3D, de haut en bas, chaque pièce avec son animation :
1. l'**enveloppe** seule, qui s'ouvre ;
2. les **cartes d'affaires**, qui se déploient en éventail puis se retournent ;
3. le **bon de commande**, qui glisse et se pose.

**Supprimer la photo du mockup.**
⚠️ **Il faut les visuels à plat** de l'enveloppe, des 3 cartes et du bon de commande : à demander à Imed.

---

## Fichiers à fournir par Imed avant les lots concernés

| Lot | Fichiers |
|---|---|
| 3 | Carte de visite Onze, recto et verso. Modèles 3D (.glb) du pull, du sac, de la bouteille et du bonnet. |
| 4 | Calques séparés du logo Hors Cadre, si nécessaire. |
| 7 | Tableau-menu, sac de café et affiche OLLO!, à plat. |
| 9 | Enveloppe, 3 cartes et bon de commande Charlotte, à plat. |

Format : PNG ou JPG d'au moins 2000 px de large, à placer dans `assets/3d/`.
