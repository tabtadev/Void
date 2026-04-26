# Void

> **Un projet développé par l'IA, pour l'IA - preuve de concept.**
>
> Void n'est pas seulement un jeu - c'est un laboratoire et une **preuve de concept**. L'objectif à terme est de construire un **game engine léger et data-driven** où l'IA peut participer directement au développement : générer des entités, créer des vagues, équilibrer le gameplay, étendre les systèmes. Chaque décision d'architecture (ECS pur, config data-driven, outils visuels intégrés) a été pensée pour que l'IA comprenne et modifie le projet avec un minimum de friction.
>
> Le point de départ est un bullet-hell top-down (style Vampire Survivors), mais ce n'est qu'un prototype initial. La vision à long terme est un **game engine généraliste pour jeux légers** - RPG, platformer, roguelite, ou tout autre genre - avec une IA capable de comprendre la structure et de contribuer activement au développement. 

![demo](/demo.gif)

Actuellement implémenté comme un jeu bullet-hell top-down à auto-attaque, construit avec **Phaser 4 + TypeScript + bitECS + Vite**.

---

## Lancement rapide

```bash
npm install
npm run dev
```

Le jeu est accessible sur **http://localhost:8080**

---

## Outils de développement

Tous les outils sont regroupés sur la page Dev Menu :

### 🛠 http://localhost:8080/dev.html

| Outil | URL | Description |
|-------|-----|-------------|
| **Entity Editor** | `/entity-editor.html` | Éditeur visuel d'entités (échelle, hitbox, animations, conditions) |
| **Level Editor** | `/level-editor.html` | Éditeur de niveaux et de vagues d'ennemis |
| **Map Editor** | `/map-editor.html` | Éditeur de cartes tuilées |

---

## Raccourcis en jeu

| Touche | Action |
|--------|--------|
| **F1** | Mode debug (infos ECS) |
| **F2** | Afficher les hitboxes (cercles verts) |
| **G** | Gagner de l'XP instantanément |
| **L** | Passer au niveau suivant |
| **K** | Tuer tous les ennemis |
| **H** | Remettre les HP à max |
| **X** | Spawn d'ennemis |
| **P** | Pause |

---

## Architecture

### Stack technique
- **Phaser 4.0.0** — moteur de rendu 2D
- **bitECS 0.4** — Entity Component System (ECS) haute performance
- **TypeScript strict** — pas de `any`, tout typé
- **Vite** — bundler et serveur de dev

### Philosophie ECS
- Toute la logique de jeu passe par des **systèmes** (fonctions pures) et des **composants** (données).
- Pas d'héritage OOP pour les entités de jeu.
- Les ennemis, armes, vagues et animations sont définis dans des **fichiers de config** (pas de code hardcodé dans les systèmes).

### Ordre d'exécution des systèmes
```
InputRead → Movement → Animation → Weapon → WaveSpawn → Collision → Experience → Cleanup → Render → HUD
```

### Structure des fichiers
```
src/
  main.ts                    — Point d'entrée Phaser
  config/
    enemies.ts               — Définitions des ennemis
    entities.ts              — Types EntityBlueprint, AnimationDef, AnimCondition
    levels.ts                — Définitions des niveaux
    skins.ts                 — Lecteur legacy skin-config.json
    waves.ts                 — Configuration des vagues
    weapons.ts               — Définitions des armes
  ecs/
    components.ts            — Tous les composants ECS (dont DeathTimer)
    state.ts                 — État global du jeu (singleton)
    world.ts                 — Création du monde + factories d'entités
    systems/
      AnimationSystem.ts     — Machine à états d'animation data-driven
      CleanupSystem.ts       — Suppression différée des entités mortes
      ...                    — Autres systèmes
  rendering/
    SpriteRenderer.ts        — Synchronisation ECS → Phaser + hitboxes debug
    HUD.ts                   — Interface utilisateur en jeu
    DebugOverlay.ts          — Informations de debug
  scenes/
    BootScene.ts             — Chargement des assets + enregistrement des animations
    MenuScene.ts             — Menu principal
    GameScene.ts             — Scène de jeu principale
    LevelSelectScene.ts      — Sélection de niveau
    GameOverScene.ts         — Écran de fin
  utils/
    math.ts                  — Fonctions mathématiques
    SpatialHash.ts           — Hash spatial pour la détection de collisions
public/
  entities.json              — Source de vérité pour tous les blueprints d'entités
  entity-editor.html         — Éditeur visuel d'entités
  skin-config.json           — Config visuelle legacy (fallback uniquement)
  dev.html                   — Hub des outils de dev
```

---

## Entités (entities.json)

Toutes les entités du jeu sont définies dans `public/entities.json` et éditables via l'**Entity Editor**.

### Format d'un blueprint

```json
{
  "id": "bat",
  "name": "Bat",
  "category": 1,
  "scale": 0.5,
  "hitboxRadius": 12,
  "stats": { "health": 20, "speed": 70, "contactDamage": 5, "xpReward": 5 },
  "animations": [
    { "key": "bat_fly", "skinKey": "bat_fly", "frameRate": 10 },
    {
      "key": "bat_die",
      "frames": ["Assets/Player/Enemy/Bat/die/bat_die_00.png", "..."],
      "frameRate": 12,
      "priority": 2
    }
  ],
  "ai": { "type": 3 },
  "loot": [{ "blueprintId": "xp_gem", "chance": 1 }]
}
```

### Catégories
- `0` = Player
- `1` = Enemy
- `2` = Projectile
- `3` = XP Gem

---

## Animations — Système de conditions

Le système d'animations est **data-driven** : les conditions sont définies dans `entities.json` et évaluées chaque frame par `AnimationSystem`.

### Champs disponibles

| Champ | Description |
|-------|-------------|
| `speed` | Vitesse de déplacement |
| `vx` / `vy` | Vélocité horizontale / verticale |
| `health` | HP actuels |
| `healthPct` | HP en fraction (0.0 à 1.0) |
| `isDead` | 1 si HP ≤ 0, sinon 0 |

### Opérateurs : `>`, `<`, `>=`, `<=`, `==`, `!=`

### Priorité : 0–99 (plus haut = évalué en premier)

### Règle spéciale — Animations de mort
Toute animation dont la clé est `die` ou se termine par `_die` est **automatiquement déclenchée** quand les HP ≤ 0.  
**Aucune condition n'est nécessaire.**

```json
{ "key": "bat_die", "frames": ["..."], "frameRate": 12 }
// ↑ se déclenche automatiquement à la mort, sans condition
```

---

## Système de mort

### Ennemis
1. HP ≤ 0 → `DeathTimer` ajouté (durée = frames ÷ fps de l'anim `*_die`, défaut 0.6s)
2. Gem XP droppée **immédiatement**
3. Hitbox = 0 (l'entité ne blesse plus)
4. Animation de mort jouée
5. Entité supprimée après le timer

### Joueur
- Délai de 2.0s après la mort (`PLAYER_DEATH_DELAY` dans `GameScene.ts`)
- Input / armes / spawn bloqués pendant le délai
- Animation `player_die` jouée automatiquement
- Transition vers `GameOverScene` après le délai

---

## Système de collision
- **SpatialHash** avec grille de 64px — performant jusqu'à 300+ ennemis à l'écran
- Trois paires : Projectile→Ennemi, Ennemi→Joueur, Gem→Joueur
- Rayon de hitbox lu depuis `bp.hitboxRadius` (entities.json en priorité, skin-config.json en fallback)

---

## Ajouter un nouvel ennemi

1. Ouvrir `http://localhost:8080/entity-editor.html`
2. Cliquer **+ Nouvelle entité** → catégorie **Enemy**
3. Remplir le nom, les stats (HP, vitesse, dégâts)
4. Ajuster l'échelle et le rayon hitbox avec les sliders
5. Ajouter les animations :
   - Vol/idle : format `skinKey` si déjà chargé dans BootScene, sinon format `frames[]`
   - Mort : format `frames[]` avec clé se terminant par `_die`
6. Ajouter les conditions si nécessaire (attaque à faibles HP, etc.)
7. Sauvegarder → recharger le jeu

Pour l'apparition en jeu, référencer l'ID de l'entité dans `src/config/waves.ts`.

---

## Performance

- Cible : **60 FPS avec 300+ ennemis** à l'écran
- Les ennemis au-delà de **1200px** du joueur sont détruits (sauf ceux en animation de mort)
- Pool d'entités : `removeEntity` + `addEntity` pour projectiles, gems, ennemis
- Ne jamais créer d'objet Phaser sans entité ECS correspondante

---

## Scripts disponibles

| Commande | Description |
|----------|-------------|
| `npm run dev` | Lance le serveur de dev (hot reload) |
| `npm run build` | Build de production (TypeScript + Vite) |
| `npm run preview` | Prévisualise le build de production |
