# CJoli — Spécification

> Application web pour suivre un tournoi local de hockey sur glace : classements, matchs, pronostics, galerie, chat et notifications WhatsApp.
> Document généré le 2026-12-27 à partir d'une lecture du code (branche `main`, commit `91e4299`).

---

## 1. Périmètre fonctionnel

| Fonction | Description | Où dans le code |
|---|---|---|
| Liste des tournois | Choix d'un tournoi, filtrable par équipe | `SelectPage`, `GET /CJoli/Tourneys` |
| Classement | Calcul du classement par phase et par poule, selon la règle du tournoi | `CJoliService`, `Services/Rules/*` |
| Saisie des scores | Un admin saisit le score réel ; un utilisateur saisit un **pronostic** (simulation) | `POST /CJoli/{uuid}/SaveMatch`, `UpdateMatch`, `ClearMatch` |
| Feuille de match | Un admin démarre le match, note buts, passes, pénalités et notes pendant le match ; score en direct pour tous, classement mis à jour à la fin du match. Buts, passes et pénalités par joueur dans l'onglet Joueurs de la page équipe (`TeamPlayers`). Joueurs facultatifs : permanents par équipe et catégorie (`TeamPlayer`, avec date de fin), avec un numéro et une présence propres au tournoi (`TourneyPlayer`), ou déclarés pour un seul tournoi (`TeamData.Players`). Un même joueur (`Player`) peut être dans plusieurs équipes ; stats sur le tournoi, la saison ou toutes les saisons | `MatchPage`, `POST /CJoli/{uuid}/Match/{matchId}/SaveEvent`, `RemoveEvent/{eventId}`, `/CJoli/{uuid}/Team/{teamId}/SavePlayer`, `RemovePlayer/{id}`, `PlayerHistory` |
| Pronostics / paris | Points (`BetScore`) attribués selon l'écart entre pronostic et score réel ; classement des parieurs | `CalculateBetScore`, `RankPage`, `BetScoreTotal` |
| Estimations | Score « bot » estimé automatiquement à partir de l'historique | `EstimateService` |
| Fiche équipe | Historique et statistiques d'une équipe sur plusieurs tournois | `TeamPage`, `GET /CJoli/Team/{teamId}` |
| Résumé IA | Texte généré par OpenAI à partir du classement, plus un chat conversationnel | `AIService`, `ChatController` (WebSocket) |
| Galerie | Photos envoyées par upload web ou par WhatsApp (Twilio), stockées sur Azure Blob | `MessageService`, `GalleryPage` |
| Diffusion | Page d'affichage pour écran (cast) | `CastPage` |
| Temps réel | WebSocket serveur pour pousser les mises à jour aux clients | `ServerController /Server/ws`, `ServerService` |
| Administration | CRUD tournoi, phases, poules, positions, équipes, événements, rangs, messages, admins | `SettingController`, `SettingPage`, `AdminPage` |
| Import / Export | Export JSON d'un tournoi et import d'un tournoi complet | `GET /{uuid}/Export`, `POST /Import` |
| Synchro Tournify | Import automatique depuis Tournify (écoute Firestore en continu) | `SynchroService`, `SynchroHostedService` |
| Webhooks | Notification HTTP sortante à chaque score saisi | `NotifyWebhook`, `Tourney.WebhookConfig` |

### Règles de classement disponibles

`Cholet`, `Henderson`, `Hogly`, `Lyon`, `NordCup`, `Scooby`, `Simple210`, `Simple310`, `Simple310Average`, `Simple310Goal` (implémentations de `IRule`). La règle est choisie par tournoi (`Tourney.Rule`, avec une config optionnelle `RuleConfig`).

### Scores saisis par les équipes

Les liens se créent et se retirent dans les réglages du tournoi (pas pour un tournoi Tournify, dont la synchro écrase les scores). Le jeton est dans le hash de l'adresse, puis envoyé dans l'en-tête `CJoli-Links` et relu en base à chaque requête : un lien retiré s'arrête aussitôt.

- Deux scores égaux : validé tout de suite. Deux scores différents : la table de marque ou un admin tranche, ou une équipe corrige.
- Une seule équipe : validé 10 min après la fin prévue du match ou après sa dernière saisie, au plus tard des deux. Jamais dans une phase finale (`Shot`, `MatchType` ou poule `Bracket`).
- `ScoreEntry` garde qui a saisi quoi et quand.

### Rôles

| Rôle | Droits |
|---|---|
| Anonyme | Consultation (classements, équipes, galerie, export) |
| Utilisateur connecté | Pronostics, configuration perso (`SaveUserConfig`) |
| Lien d'équipe (`TEAM_{uid}_{teamId}`) | Sans compte, jusqu'au dernier jour du tournoi : propose le score de ses matchs, ajoute ses joueurs, leur numéro du tournoi et leur présence |
| Lien de la table de marque (`TABLE_{uid}`) | Sans compte, jusqu'au dernier jour du tournoi : scores, feuilles et pénalités de tous les matchs |
| `ADMIN_{uid}` | Administration d'un tournoi donné (règle `EditTourney`) |
| `ADMIN_LOCAL` | Accès aux routes `IsAdmin` |
| `ADMIN` | Super-admin (`IsRootAdmin`) : tous les tournois, gestion des admins, suppression d'un tournoi |

---

## 2. Architecture

```
cjoli.client (React/Vite) ──HTTP/WS──> cjoli.Server (ASP.NET Core 8) ──> MySQL (EF Core / Pomelo)
                                              ├──> Azure Blob Storage (images)
                                              ├──> OpenAI (résumés, chat)
                                              ├──> Twilio (WhatsApp entrant/sortant)
                                              ├──> Firestore (synchro Tournify)
                                              └──> Datadog + Application Insights (logs, métriques)
```

### Backend — `cjoli.Server`

- **.NET 8**, contrôleurs MVC, JWT Bearer, AutoMapper, Serilog (vers Datadog EU), Swagger (en dev uniquement).
- Les services sont tous des **singletons** ; le `CJoliContext` (EF) leur est passé en paramètre à chaque appel.
- Cache des classements en `IMemoryCache`, protégé par des `ReaderWriterLockSlim` (un par clé).
- Services en tâche de fond : `SynchroHostedService` (écoute Firestore en continu) et `MetricHostedService`.
- Migrations EF dans `Migrations/` (environ 90 migrations).

| Fichier | Taille | Rôle |
|---|---|---|
| `Services/CJoliService.cs` | ~1 700 lignes | Cœur métier : classement, cache, matchs, paris |
| `Services/SynchroService.cs` | ~700 | Import Tournify |
| `Services/EstimateService.cs` | ~460 | Estimations de scores |
| `Services/SettingService.cs` | ~440 | Administration, import |

### Frontend — `cjoli.client`

- React 19, TypeScript, Vite, HeroUI 3 (composants), Tailwind CSS 4 (styles), React Query, react-hook-form, react-select, i18next, Chart.js, FilePond, `react-use-websocket`.
- Pages : `Select`, `Home`, `Rank`, `Team`, `Gallery`, `Chat`, `Cast`, `Setting`, `Admin`.
- Styles : `src/index.css` contient le thème et les quelques classes partagées (`cj-*`). `useTeamTheme` place les couleurs de l'équipe favorite dans des variables CSS.
- Mobile : largeur de référence 375 px, sans défilement horizontal de la page. Sous 768 px, la navigation est en bas de l'écran (`BottomNav`).
- Les icônes viennent de `react-bootstrap-icons` : ce sont de simples SVG, sans dépendance à Bootstrap.
- Tests : Vitest et Testing Library (environ 14 fichiers de test). `npm run build` lance les tests avant le build.
- Le build est servi par le backend (`wwwroot`, fallback vers `index.html`).

### Tests et CI

- `cjoli.Server_Tests` : xUnit, environ 40 tests, dont 26 sur `CJoliService`.
- `perf/CJoli.jmx` : scénario JMeter.
- GitHub Actions (`azure-webapps-dotnet-core.yml`) : build, tests, publication et déploiement sur l'App Service Azure `cjoliServer` à chaque push sur `main`. Une PR vers `develop` ou `main` lance seulement build et tests.

### Configuration

Clés attendues dans `appsettings.json` (valeurs réelles hors dépôt) : `ConnectionStrings:DefaultConnection`, `ConnectionStrings:AzureStorage`, `ApplicationInsights:ConnectionString`, `Jwt:Issuer`, `Jwt:Audience`, `JwtKey`, `OpenAIKey`, `DatadogKey`, `Source`, `Twilio*`, `Firebase*`.
Côté front (`.env`) : `VITE_API_URL`, `VITE_API_WS`, `VITE_DATADOG_TOKEN` (client token public), `VITE_DATADOG_HOST`.

---

## 3. Points ouverts

Mis à jour le 2026-12-27. Les identifiants sont conservés ; les points corrigés sont résumés en fin de section.

### À faire

| # | Point |
|---|---|
| D1 | `CJoliService` fait environ 1 700 lignes et mélange classement, cache, matchs et paris. À découper lors d'une prochaine évolution de ce code, pas pour lui-même. |
| D2 | Dossiers `cjoli.client.bs`, `.core`, `.common` (non suivis par git : seulement `dist/` et `node_modules`), `.heroui` et `.mobile` (5 fichiers suivis chacun). À supprimer selon la réponse à F4. |
| D3 | `Azure.AI.OpenAI` est figé en `1.0.0-beta.17` et les codecs PhotoSauce sont en préversion. Le passage à `Azure.AI.OpenAI` 2.x change toute l'API : à faire avec une clé OpenAI pour vérifier. |
| D7 | Pas de test sur `AIService` (1 seul), les règles de classement et les contrôleurs. |
| D10 | Une position parente enregistrée ne peut pas être retirée dans les réglages : `SettingService` ignore une valeur vide. À corriger côté serveur. |
| D9 | `AutoMapper` 13.0.1 a des vulnérabilités connues de gravité élevée (NU1903 : GHSA-rvv3-g6hj-g44x, GHSA-6vhm-j9h7-f9gh, GHSA-gpwp-5797-mjff). |

### Questions à trancher

| # | Question |
|---|---|
| F4 | Les refontes front (`mobile`, `core`/`common`) sont-elles encore d'actualité ? HeroUI est maintenant dans `cjoli.client`, donc `cjoli.client.heroui` ne sert plus. Voir D2. |

### Décisions prises par défaut

| # | Décision |
|---|---|
| F1 | Seuls les admins du tournoi modifient une équipe ou une pénalité, comme le montrait déjà l'interface. |
| F2 | `POST /CJoli/Import` est réservé à `ADMIN`. |
| F3 | Session de 7 jours, sans refresh token : l'utilisateur se reconnecte ensuite. |
| S2 | L'envoi de photos reste ouvert aux anonymes (bouton public, photos modérées avant publication) : contenu vérifié et débit limité. |
| S9 | CORS reste ouvert : l'authentification passe par un en-tête `Authorization`, jamais par un cookie, donc un site tiers ne peut pas agir au nom d'un utilisateur. |

### Corrigés

| # | Correction |
|---|---|
| S1, S3, S6 | Import et suppression d'utilisateur réservés à `ADMIN`. `UpdateTeam`, `UpdatePosition` et `UpdateEvent` exigent `EditTourney`, et la position ou l'événement doit appartenir au tournoi. |
| S2 | Le fichier doit être une image décodable, il est toujours réencodé et le type MIME enregistré est le vrai. |
| S4 | Les JWT expirent (`ValidateLifetime = true`). |
| S5 | Signature `X-Twilio-Signature` vérifiée (`[ValidateRequest]`) ; le schéma HTTPS vient de `X-Forwarded-Proto`. |
| S7 | `[Authorize("EditTourney")]` lit l'uid dans la route et répond 403. Les messages sont aussi filtrés par tournoi. |
| S8 | Seul le login est journalisé, plus le `UserDto`. |
| S10 | `Prompt`, `Upload` et l'ouverture du chat : 30 requêtes par minute et par IP. Le nombre de messages dans un chat ouvert n'est pas limité. |
| R1, R2 | `ConcurrentDictionary` pour les verrous et les caches. `_rules` n'est écrit que dans le constructeur : pas de risque. |
| R3 | Plus de fichier temporaire. |
| R4 | La synchro Tournify n'est pas horaire : elle écoute Firestore en continu. Un verrou par tournoi empêche une synchro manuelle d'écrire en même temps. |
| D4 | `moment` et `dotenv` retirés. |
| D5 | Script `npm run dev` ajouté, utilisé par `SpaProxyLaunchCommand` et le `.esproj`. |
| D6 | README complété. |
| D8 | Clé de cache NuGet basée sur les `.csproj`. |
