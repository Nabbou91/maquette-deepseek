# Takō — maquette de la fiche de cours

Maquette autonome de refonte pour l’écran de consultation d’une fiche (`Kuzushi/etude.js`).
Aucun fichier de l’application n’a été modifié : c’est une proposition à valider avant intégration.

## Direction

**Sumi / Tatami** — le carnet de dojo. La vidéo se regarde comme une projection (nuit, encre, vermillon), la fiche se lit comme du papier washi (clair, aéré, éditorial). L’or sert aux annotations, le vert tatami à la maîtrise.

- Display : **Bricolage Grotesque**, condensé, pour les titres et les chiffres.
- Interface : **Inter**, pour les libellés, les temps et les formulaires.
- Éditorial : serif italique pour les citations de l’instructeur et les nuances.
- Thèmes clair et sombre complets, tokens CSS, contraste AA sur les textes courants.

## Ouvrir

Depuis `C:\Users\nassi\Desktop\Tako` :

```powershell
python -m http.server 8793 --bind 127.0.0.1
```

Puis :

- clair : <http://127.0.0.1:8793/maquette-tako-fiche/?theme=light>
- sombre : <http://127.0.0.1:8793/maquette-tako-fiche/?theme=dark>
- sans paramètre, le thème suit le système.

La maquette est pensée pour 390 × 844. Sur grand écran, elle s’affiche en colonne centrée.

## Ce qui est démontré

- Hero cinéma : poster réel du cours, play/pause, ±5 s, scrub, plein écran.
- Deck d’extrait : boucle, vitesse, miroir, vidéo entière, petite fenêtre, ajustement.
- Feuille « Ajuster l’extrait » : bornes, pas de 1/5 s, retour aux temps d’origine.
- Cartouche éditorial : sceau, titre, chapô, durée, nombre de gestes et de clés.
- Sommaire sticky avec suivi de lecture.
- Séquence en trois gestes : temps cliquables, distinction « vu à l’image / déduit », prises et appuis, citation source.
- Pièges, sparring, pratique : statut en quatre états, connaissance, mémorisation, pratique, note auto-enregistrée, historique.
- Mini-lecteur au scroll et dock d’étude bas (précédent / suivant / statut).
- Feuilles « La source » et « Réviser », toasts, favoris, thème.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Structure et contenu de démonstration |
| `maquette.css` | Tokens, hero, deck, cartouche, sommaire |
| `fiche.css` | Sections de contenu, pratique, notes, pied de fiche |
| `ui.css` | Mini-lecteur, dock, feuilles, scrim, responsive |
| `maquette.js` | Interactions de démonstration |
| `assets/poster.jpg` | Image extraite de la vidéo fournie |
| `shots/` | Captures 390 × 844, clair et sombre |
| `capture.js` | Régénération Playwright des captures |

## Captures

| Clair | Sombre |
| --- | --- |
| `shots/01-clair-haut.png` | `shots/05-sombre-haut.png` |
| `shots/02-clair-sequence.png` | `shots/06-sombre-sequence.png` |
| `shots/03-clair-pratique.png` | `shots/07-sombre-pratique.png` |
| `shots/04-clair-feuille.png` | `shots/08-sombre-feuille.png` |

Pour les régénérer, Playwright doit être disponible (il l’est dans `Kuzushi/node_modules`) et le serveur doit tourner :

```powershell
node capture.js
```
