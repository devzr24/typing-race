---
name: captures-pieges
description: Pièges de capture Playwright sur le serveur dev (hydratation, chemins Windows, focus clavier) vus lors du lot actions sensibles
metadata:
  type: reference
---

- Serveur `next dev` : ouvrir via `http://localhost:PORT`, pas `127.0.0.1` (la page ne s'hydrate pas, les clics ne font rien : boîte de dialogue jamais ouverte). `/dev/ui` renvoie 404 en production.
- Un seul `next dev` par dossier (verrou) : réutiliser celui du port déjà ouvert.
- Scripts avec await top-level : extension `.mts`. Un chemin `/c/...` écrit dans un script Node (hors argv) crée `C:\c\...` ; utiliser `C:/...`.
- Thème sombre : cookie `theme=dark`. Focus clavier : Tab réel, vérifier par `getComputedStyle`, pas `.focus()` seul.
- `/dev/ui` contient 6 exemplaires de chaque échantillon : prendre `.first()`.
