# Anti-motifs déjà rencontrés (audit UI de novembre 2026)

Chacun a été constaté dans Keyclue. Ne jamais les reproduire ; les signaler en relecture.

| Anti-motif | Pourquoi c'est faux | Faire plutôt |
|---|---|---|
| **Papier emboîté** (fiche dans une fiche, papier sur papier) | brouille la hiérarchie, l'ombre double | un seul niveau de papier, posé sur la nuit |
| **Formulaire posé sur le papier** | le papier sert à lire ; bordures `mist` ≈ 2:1 sur `paper` (< 3:1) ; focus `cyan` peu visible | `Panel` (`bg-card`) pour tout formulaire |
| **Survol invisible** (variation de 2-3 % ou aucune) | aucun retour au pointeur | `color-mix` net sur les jetons (voir `.button-primary:hover`) |
| **Graisse non chargée** (`font-bold`, `font-black` sur `font-display` ; `font-bold` sur `font-sans`) | gras synthétisé, flou et irrégulier | `font-semibold` / `font-extrabold` (display), `font-normal`/`medium`/`semibold` (sans) |
| **Onglets utilisés comme filtres** (`dossier-tab`, `role="tab"` pour filtrer une liste) | sémantique ARIA fausse, l'onglet promet une autre vue | pastilles `aria-pressed` ou `<select>`, légende visible, état dans l'URL |
| **Doublons de liens** (deux « Connexion » sur un écran) | bruit, deux points focaux | une seule occurrence par destination |
| **Cible < 44 px** (icône seule, lien court) | difficile au doigt | `min-h-11`, `icon-frame`, zone de clic élargie |
| **Classe maison hors `@layer`** | écrase les utilitaires (`md:hidden` sans effet → Menu visible en bureau) | `@layer components` ; exception commentée seulement |
| **Focus `cyan` sur papier** | contraste insuffisant | `outline-color: var(--color-paper-ink)` (déjà dans `globals.css`) |
| **Plusieurs boutons principaux** | pas de point focal | un `primary`/`hero`, le reste `secondary`/`discreet` |
| **Couleur seule pour un état** | invisible aux daltoniens et lecteurs d'écran | icône + texte |
| **Personnage affiché en double** (Kei dans l'en-tête et le contenu sur la 404) | répétition sans information | une seule apparition par écran |
| **Effets coupés brutalement** (`animation: none` sur tout) | ADR 0022 prévoit des fondus de 120 ms | remplacer par un fondu court, garder l'information |
| **Lien souligné isolé** (« Créer un compte » soulignés) | daté, se lit comme du texte | `TextLink` |
| **Action destructrice sans confirmation** (« Fermer la salle » renvoie tout le monde) | clic accidentel irréversible | `ConfirmDialog` |
| **Bouton `danger` qui ressemble à une erreur** (icône `CircleAlert`, pas de survol) | ne se lit pas comme un bouton | contour incliné, survol, appui, pas d'icône d'erreur |
| **Double contour au focus d'un champ** (bordure `mist` + anneau décalé) | liseré clair autour de l'anneau | bordure `cyan`, `outline-offset: 0` |
| **Couleur, durée ou police en dur** | contourne les thèmes et les ADR | jetons de `globals.css` uniquement |
| **Texte en dur dans un composant** | casse l'anglais | `src/i18n/messages/` (FR et EN) |
