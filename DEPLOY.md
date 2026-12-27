# Déploiement Azure (SQL Server, coût ~0 €)

| Ressource | Offre | Coût |
|---|---|---|
| Azure SQL Database | offre gratuite serverless (100 000 vCore-s/mois, 32 Go, pause auto) | 0 € |
| App Service (API + front) | F1 Linux | 0 € (B1 ≈ 12 €/mois si besoin d'Always On / domaine perso) |
| Storage (médias + `$web`) | LRS | quelques centimes |

Limites de F1 : 60 min CPU/jour, pas d'Always On (les services en tâche de fond `SynchroHostedService` / `MetricHostedService` s'arrêtent quand l'appli dort), pas de domaine personnalisé.
L'offre SQL gratuite : une seule base par abonnement ; quand le quota mensuel est épuisé la base se met en pause jusqu'au mois suivant.

## 1. Créer les ressources (Bicep)

Toute l'infra est dans [infra/main.bicep](infra/main.bicep). Les paramètres secrets (mot de passe SQL, `jwtKey`, clés OpenAI/Datadog/Twilio/Firebase) sont demandés au lancement ; laisser vide ceux qui ne servent pas. Tout est créé dans le resource group dédié `rg-cjoli` (le template déploie dans le groupe passé à `-g`).

```powershell
$rg="rg-cjoli"; $loc="francecentral"
az group create -n $rg -l $loc
$myIp=(Invoke-RestMethod https://api.ipify.org)
az deployment group what-if -g $rg -f infra/main.bicep -p clientIp=$myIp
az deployment group create -g $rg -f infra/main.bicep -p clientIp=$myIp
az storage blob service-properties update --account-name cjolifront --static-website --index-document index.html --404-document index.html
```

`appServiceSku=B1` (≈ 12 €/mois) active Always On et le domaine personnalisé. Les noms (`cjoliServer`, `cjoli-sql`, `cjolistorage`, `cjolifront`) sont globaux : en changer via `-p` s'ils sont déjà pris, et reporter `cjolifront` / `cjoliServer` dans le workflow GitHub.
Les médias sont envoyés dans un conteneur nommé d'après l'uid du tournoi, que l'appli ne crée pas : le créer avec accès public blob quand un tournoi utilise les messages (`az storage container create --account-name cjolistorage -n <uid> --public-access blob`).

## 2. Chaîne de connexion pour les étapes suivantes

```powershell
$sqlUser="cjoliadmin"; $sqlPwd=Read-Host "Mot de passe SQL"
$sql="cjoli-sql"
$cnx="Server=tcp:$sql.database.windows.net,1433;Database=cjoli;User ID=$sqlUser;Password=$sqlPwd;Encrypt=True;Connection Timeout=60"
```

## 3. Créer le schéma et importer le backup

Depuis `cjoli.Server` :

```powershell
dotnet tool restore
dotnet ef database update --connection $cnx
python ..\tools\mysql_dump_to_sqlserver.py ..\backup\export-cjoli-20260518.sql (Get-Item Migrations\*_InitSqlServer.cs).FullName $env:TEMP\cjoli-import.sql
sqlcmd -S "$sql.database.windows.net" -d cjoli -U $sqlUser -P $sqlPwd -I -b -f 65001 -i $env:TEMP\cjoli-import.sql
```

Le script ignore les tables/colonnes absentes de `main` (`player`, `playerteam`, `tourneyteamplayer`, `matchevent`, `tourneys.Logo`).

### Mots de passe des utilisateurs

Les mots de passe sont chiffrés avec les clés Data Protection de l'ancien App Service, supprimées avec lui : ils ne sont plus lisibles, et tout écran qui charge ces utilisateurs plante tant qu'ils ne sont pas remplacés.
Après le premier déploiement, créer un compte temporaire `tmp` via l'appli (inscription) avec le nouveau mot de passe voulu, puis :

```sql
UPDATE Users SET Password = (SELECT Password FROM Users WHERE Login = 'tmp') WHERE Login <> 'tmp';
DELETE FROM Users WHERE Login = 'tmp';
```

Tous les comptes ont alors ce mot de passe ; chacun le change ensuite depuis l'appli.

## 4. Déployer

Mettre à jour les secrets GitHub du dépôt :
- `AZURE_WEBAPP_PUBLISH_PROFILE` : `az webapp deployment list-publishing-profiles -g rg-cjoli -n cjoliServer --xml`
- `AZURE_STORAGE_CNX` : `az storage account show-connection-string -g rg-cjoli -n cjolifront -o tsv`

Puis lancer le workflow « Build and deploy CJoli to Azure » (push sur `main` ou lancement manuel).
