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
| Pronostics / paris | Points (`BetScore`) attribués selon l'écart entre pronostic et score réel ; classement des parieurs | `CalculateBetScore`, `RankPage`, `BetScoreTotal` |
| Estimations | Score « bot » estimé automatiquement à partir de l'historique | `EstimateService` |
| Fiche équipe | Historique et statistiques d'une équipe sur plusieurs tournois | `TeamPage`, `GET /CJoli/Team/{teamId}` |
| Résumé IA | Texte généré par OpenAI à partir du classement, plus un chat conversationnel | `AIService`, `ChatController` (WebSocket) |
| Galerie | Photos envoyées par upload web ou par WhatsApp (Twilio), stockées sur Azure Blob | `MessageService`, `GalleryPage` |
| Diffusion | Page d'affichage pour écran (cast) | `CastPage` |
| Temps réel | WebSocket serveur pour pousser les mises à jour aux clients | `ServerController /Server/ws`, `ServerService` |
| Administration | CRUD tournoi, phases, poules, positions, équipes, événements, rangs, messages, admins | `SettingController`, `SettingPage`, `AdminPage` |
| Import / Export | Export JSON d'un tournoi et import d'un tournoi complet | `GET /{uuid}/Export`, `POST /Import` |
| Synchro Tournify | Import automatique depuis Tournify (via Firestore), toutes les heures | `SynchroService`, `SynchroHostedService` |
| Webhooks | Notification HTTP sortante à chaque score saisi | `NotifyWebhook`, `Tourney.WebhookConfig` |

### Règles de classement disponibles

`Cholet`, `Henderson`, `Hogly`, `Lyon`, `NordCup`, `Scooby`, `Simple210`, `Simple310`, `Simple310Average`, `Simple310Goal` (implémentations de `IRule`). La règle est choisie par tournoi (`Tourney.Rule`, avec une config optionnelle `RuleConfig`).

### Rôles

| Rôle | Droits |
|---|---|
| Anonyme | Consultation (classements, équipes, galerie, export) |
| Utilisateur connecté | Pronostics, configuration perso (`SaveUserConfig`) |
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
- Services en tâche de fond : `SynchroHostedService` (toutes les heures) et `MetricHostedService`.
- Migrations EF dans `Migrations/` (environ 90 migrations).

| Fichier | Taille | Rôle |
|---|---|---|
| `Services/CJoliService.cs` | ~1 700 lignes | Cœur métier : classement, cache, matchs, paris |
| `Services/SynchroService.cs` | ~700 | Import Tournify |
| `Services/EstimateService.cs` | ~460 | Estimations de scores |
| `Services/SettingService.cs` | ~440 | Administration, import |

### Frontend — `cjoli.client`

- React 18, TypeScript, Vite, React Query, react-bootstrap, react-hook-form, i18next, Chart.js, FilePond, `react-use-websocket`.
- Pages : `Select`, `Home`, `Rank`, `Team`, `Gallery`, `Chat`, `Cast`, `Setting`, `Admin`.
- Tests : Vitest et Testing Library (environ 12 fichiers de test). `npm run build` lance les tests avant le build.
- Le build est servi par le backend (`wwwroot`, fallback vers `index.html`).

### Tests et CI

- `cjoli.Server_Tests` : xUnit, environ 40 tests, dont 26 sur `CJoliService`.
- `perf/CJoli.jmx` : scénario JMeter.
- GitHub Actions (`azure-webapps-dotnet-core.yml`) : build, tests, publication et déploiement sur l'App Service Azure `cjoliServer` à chaque push sur `main`. Une PR vers `develop` lance seulement build et tests.

### Configuration

Clés attendues dans `appsettings.json` (valeurs réelles hors dépôt) : `ConnectionStrings:DefaultConnection`, `ConnectionStrings:AzureStorage`, `ApplicationInsights:ConnectionString`, `Jwt:Issuer`, `Jwt:Audience`, `JwtKey`, `OpenAIKey`, `DatadogKey`, `Source`, `Twilio*`, `Firebase*`.
Côté front (`.env`) : `VITE_API_URL`, `VITE_API_WS`, `VITE_DATADOG_TOKEN` (client token public), `VITE_DATADOG_HOST`.

---

## 3. Points ouverts

Classés par gravité. ✅ = constaté dans le code, ❓ = à vérifier.

### Sécurité

| # | Gravité | Point | Emplacement |
|---|---|---|---|
| S1 | 🔴 Haute | ✅ `POST /CJoli/Import` ne demande aucune authentification : n'importe qui peut créer un tournoi. | `CJoliController.Import` |
| S2 | 🔴 Haute | ✅ `POST /CJoli/{uuid}/Upload` ne demande aucune authentification : n'importe qui peut envoyer des fichiers (jusqu'à 10 Mo) sur le Blob Azure. Le type MIME est forcé à `image/png` sans contrôle du contenu. | `CJoliController.OnPostUploadAsync` |
| S3 | 🔴 Haute | ✅ `UpdateTeam` et `UpdatePosition` n'exigent qu'un utilisateur connecté, sans la règle `EditTourney`. `UpdatePosition` ne vérifie même pas que la position appartient au tournoi `uuid`. | `CJoliController`, `CJoliService.UpdatePosition` |
| S4 | 🟠 Moyenne | ✅ Les JWT n'expirent jamais (`ValidateLifetime = false`). Un jeton volé reste valable indéfiniment. | `Program.cs` |
| S5 | 🟠 Moyenne | ✅ Le webhook Twilio `POST /Whatsapp/{uid}/Inbound` ne vérifie pas la signature `X-Twilio-Signature` : il est possible d'injecter de faux messages ou de fausses images. | `WhatsappController` |
| S6 | 🟠 Moyenne | ✅ `DELETE /Setting/users/{userId}` n'est protégé que par `IsAdmin` : un `ADMIN_LOCAL` peut supprimer n'importe quel utilisateur. | `SettingController.RemoveUser` |
| S7 | 🟡 Faible | ✅ Dans `SettingController`, le résultat de `AuthorizeAsync(..., "EditTourney")` est ignoré. La protection ne tient que parce que le handler lève une exception. Fragile. | `SettingController`, `AdminTourneyAuthorizationHandler` |
| S8 | 🟡 Faible | ❓ `UserController.Update` journalise le `UserDto` en entier, mot de passe compris (`{@data}`). Il faut vérifier que le masquage Serilog `Password` s'applique bien aux objets déstructurés. | `UserController.Update` |
| S9 | 🟡 Faible | ✅ CORS `AllowAnyOrigin` / `AllowAnyMethod` / `AllowAnyHeader`. | `Program.cs` |
| S10 | 🟡 Faible | ❓ L'endpoint `Prompt` (OpenAI) est appelable sans authentification : risque de coût et d'abus sans limitation de débit. | `CJoliController.Prompt` |

### Robustesse et concurrence

| # | Point | Emplacement |
|---|---|---|
| R1 | ✅ `locks` est un `Dictionary` (non thread-safe) dans un singleton. Sous charge, on peut créer deux verrous pour une même clé, voire corrompre le dictionnaire. Remplacer par `ConcurrentDictionary.GetOrAdd`. | `CJoliService.cs:26`, `:325` |
| R2 | ✅ Même risque pour `_rules` (`Dictionary`) et pour les dictionnaires stockés dans `IMemoryCache` (`GetOrCreate(..., new Dictionary<>)`). | `CJoliService.cs:29`, `:118`, `:258` |
| R3 | ✅ L'upload écrit dans `Path.GetTempFileName()` sans jamais supprimer le fichier : les fichiers temporaires s'accumulent. | `CJoliController.OnPostUploadAsync` |
| R4 | ❓ La synchro Tournify tourne toutes les heures sans verrou visible : il faut vérifier ce qui se passe si une synchro manuelle (`/Setting/Tourney/{uid}/Synchro`) se lance en parallèle. | `SynchroHostedService` |

### Dette technique et maintenance

| # | Point |
|---|---|
| D1 | `CJoliService` fait environ 1 700 lignes et mélange classement, cache, matchs et paris. Candidat au découpage. |
| D2 | Dossiers abandonnés ou vides : `cjoli.client.bs` (vide), `cjoli.client.core` et `cjoli.client.common` (seulement `dist/` et `node_modules`), `cjoli.client.heroui` et `cjoli.client.mobile` (quelques fichiers). À supprimer ou documenter. |
| D3 | `Azure.AI.OpenAI` est figé en `1.0.0-beta.17` (pré-version). Les codecs PhotoSauce sont aussi en préversion. |
| D4 | Le front utilise à la fois `moment` et `dayjs` : en garder un. `dotenv` est inutile avec Vite. |
| D5 | `SpaProxyLaunchCommand` vaut `npm run devv`, un script qui n'existe pas dans `package.json` (où il s'appelle `start`). |
| D6 | Le README se limite aux commandes de migration : il manque l'installation, le lancement local et la configuration. |
| D7 | Couverture de tests faible sur `SettingService` (2 tests), `AIService` (1 test), les règles de classement et les contrôleurs (aucun test). |
| D8 | La clé de cache NuGet de la CI dépend de `packages.lock.json`, qui n'est pas généré : le cache ne sert jamais. |

### Questions fonctionnelles à trancher

| # | Question |
|---|---|
| F1 | Un utilisateur connecté non admin doit-il pouvoir modifier une équipe (nom, logo…) ? Si non, voir S3. |
| F2 | L'import de tournoi doit-il être réservé à `ADMIN` ? Voir S1. |
| F3 | Quelle durée de session souhaitée pour les JWT, et faut-il un refresh token ? Voir S4. |
| F4 | Les refontes front (`heroui`, `mobile`, `core`/`common`) sont-elles encore d'actualité ? Voir D2. |
