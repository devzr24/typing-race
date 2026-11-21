---
name: ui-audit
description: Audit UI/UX de Keyclue sur captures réelles, lancé par l'utilisateur avec /ui-audit [pages] — rapport priorisé P1/P2/P3 selon la direction (ADR 0021, 0022) et les Vercel Web Interface Guidelines.
argument-hint: "[pages, ex. / /login]"
disable-model-invocation: true
context: fork
agent: ui-designer
---
Mode **audit**, lecture seule. Pages à auditer : $ARGUMENTS
(si vide : `/`, `/rooms`, `/login`, `/register`, `/page-inexistante`).

1. Lis ta mémoire de projet et `docs/architecture/systeme-ui.md` (points ouverts déjà connus :
   indique seulement s'ils sont toujours visibles, ne les compte pas comme nouveaux).
2. Récupère la grille à jour : WebFetch
   `https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md`.
3. Lis le code des pages visées (`src/app/…`), `src/app/globals.css` et les composants de
   `src/components/ui/` qu'elles utilisent.
4. Captures selon le skill `ui-captures` (base Docker `127.0.0.1:55432`, serveur sur un port libre,
   sortie dans le scratchpad). Pages demandées seulement ; formats `bureau-dark,bureau-light,mobile-dark`
   pleine page pour un audit général, moins si les pages sont nombreuses. N'ouvre que les images utiles.
5. **Mesures** sur les mêmes pages (serveur déjà lancé) : skill `ux-ui-audit` (contraste, cibles,
   focus, jetons, parité FR/EN), puis `accessibility-review` pour le clavier et les lecteurs d'écran.
   Garde les mesures comme faits ; toute recommandation de style qui sort de `keyclue-design`
   (ADR 0021, 0022) est écartée ou marquée « change la direction (à valider) ».
6. Évalue chaque écran avec la grille du skill `keyclue-design` puis celle de Vercel.
7. Mets ta mémoire à jour (constats nouveaux, en quelques lignes).

Rapport (seule sortie) : tableau priorisé P1 (gêne l'usage ou l'accessibilité), P2 (qualité perçue),
P3 (finition) ; colonnes : écran, constat observé, correction proposée, fichiers (`fichier:ligne`),
référence (URL), « dans la direction » ou « change la direction (à valider) ». Termine par les
3 changements au meilleur rapport effet/coût et les chemins des captures.
