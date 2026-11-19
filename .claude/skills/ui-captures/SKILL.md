---
name: ui-captures
description: Pour prendre des captures d'écran de Keyclue avant/après un changement d'interface, ou pour un audit — procédure sûre (base Docker de test, jamais la production) et économe en tokens avec .claude/scripts/ui-captures.ts.
argument-hint: "[chemins] [--formats …]"
---
# Captures d'écran avant/après

Une image coûte cher en tokens. **Capturer le minimum** : seulement les pages touchées, seulement
les formats où le changement se voit, `--viewport` si le haut de page suffit. La série complète
(5 pages × 3 formats) n'est justifiée que pour un audit général demandé par l'utilisateur.

## 1. Base de test (jamais la production)

Le `.env` local pointe sur la **base de production**. Avant tout serveur :

```bash
docker start typing-race-qa-pg
export DATABASE_URL='postgresql://qa:qa@127.0.0.1:55432/typing_race?schema=public'
npx prisma migrate deploy && npx prisma db seed   # seulement si la base n'est pas à jour
```

Toujours `127.0.0.1`, jamais `localhost` : en IPv6 la connexion Docker se coupe. Vérifier que
Prisma affiche « Datasource … at 127.0.0.1:55432 » avant de continuer.

## 2. Serveur sur un port libre

3000 et 3100 peuvent être occupés par d'autres sessions, dont un serveur branché sur la
production : là-bas, **seulement des GET de pages publiques**. Choisir un port libre (ex. 3200) :

```bash
npm run build                         # si le code a changé depuis le dernier build
PORT=3200 npm start                   # en arrière-plan ; DATABASE_URL de l'étape 1 exportée
```

Vérifier `curl -s http://127.0.0.1:3200/api/health` (accès base, migrations) avant de capturer.

## 3. Captures

Dans le **scratchpad** de la session, jamais dans le dépôt. Sous Git Bash, `MSYS_NO_PATHCONV=1`
(sinon `/login` devient un chemin Windows).

```bash
MSYS_NO_PATHCONV=1 npx tsx .claude/scripts/ui-captures.ts <scratchpad>/avant http://127.0.0.1:3200 /login --formats bureau-dark,mobile-dark --viewport
```

- Formats : `bureau-dark`, `bureau-light`, `mobile-dark`, `mobile-light` (défaut : les trois
  premiers). Choisir selon le changement : thème clair seulement si les couleurs changent,
  mobile seulement si la mise en page change.
- Pages publiques en GET seulement : le script ne se connecte pas et n'envoie aucun formulaire.

## 4. Avant/après

1. **Avant** : sur le commit de départ (avant le changement), dossier `<scratchpad>/avant`.
2. Appliquer le changement, rebuild, relancer le serveur.
3. **Après** : mêmes chemins, mêmes formats, dossier `<scratchpad>/apres` (mêmes noms de fichiers).
4. Transmettre à `ui-designer` les deux dossiers, l'objectif et le commit de départ — pas les
   images elles-mêmes dans le brief.

## 5. Fin

Arrêter le serveur lancé (pas ceux des autres sessions). Laisser le conteneur Docker tourner
s'il sert encore, sinon `docker stop typing-race-qa-pg`.
