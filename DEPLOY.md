# Déploiement Azure (SQL Server)

| Ressource | Offre | Coût |
|---|---|---|
| Azure SQL Database | offre gratuite serverless (100 000 vCore-s/mois, 32 Go, pause auto) | 0 € |
| App Service (API + front) | B1 Linux | ≈ 12 €/mois (F1 : 0 €, sans Always On ni domaine perso) |
| Key Vault (secrets) | Standard | moins d'un centime |
| Storage (médias + `$web`) | LRS | quelques centimes |

Limites de F1 : 60 min CPU/jour, pas d'Always On (les services en tâche de fond `SynchroHostedService` / `MetricHostedService` s'arrêtent quand l'appli dort), pas de domaine personnalisé.
L'offre SQL gratuite : une seule base par abonnement ; quand le quota mensuel est épuisé la base se met en pause jusqu'au mois suivant.

## 1. Créer les ressources (Bicep)

Tout est dans le resource group `rg-cjoli` :
- [infra/bootstrap.bicep](infra/bootstrap.bicep) : le Key Vault des secrets, l'identité de l'App Service (`cjoli-app`, lecture des secrets) et celle du workflow GitHub. Lancé **une seule fois, à la main**.
- [infra/main.bicep](infra/main.bicep) : le reste. Rejoué par le workflow **à chaque livraison**, avec les valeurs de [infra/main.bicepparam](infra/main.bicepparam).

Un réglage de l'App Service changé dans le portail est donc écrasé à la livraison suivante : le changer dans le bicep.

### Key Vault et identités

```powershell
$rg="rg-cjoli"
az group create -n $rg -l francecentral
$clientId = az deployment group create -g $rg -f infra/bootstrap.bicep --query properties.outputs.githubClientId.value -o tsv
gh variable set AZURE_CLIENT_ID -b $clientId
gh variable set AZURE_TENANT_ID -b (az account show --query tenantId -o tsv)
gh variable set AZURE_SUBSCRIPTION_ID -b (az account show --query id -o tsv)
```

### Secrets

L'App Service lit lui-même les secrets dans le Key Vault : ses réglages ne contiennent que des références `@Microsoft.KeyVault(...)`, et la livraison ne voit aucune valeur du Key Vault. Il faut 7 secrets : `sqlConnectionString`, `jwtKey`, `openAIKey`, `datadogKey`, `twilioAccountSid`, `twilioAuthToken`, `firebaseApiKey`. Sans `jwtKey` lisible, l'appli refuse de démarrer.

Créer ou changer une valeur (après la création du Key Vault, attendre une à deux minutes que le droit soit actif) :

```powershell
az keyvault secret set --vault-name cjoli-kv -n <nom> --file <fichier> --encoding utf-8 -o none
```

L'App Service relit les secrets sous 24 h. Pour l'appliquer tout de suite :

```powershell
az rest --method post --url "$(az webapp show -g rg-cjoli -n cjoliServer --query id -o tsv)/config/configreferences/appsettings/refresh?api-version=2022-03-01"
```

`sqlConnectionString` (le timeout de 60 s laisse à la base serverless le temps de sortir de pause) :
`Server=tcp:cjoli-sql.database.windows.net,1433;Database=cjoli;User ID=cjoliadmin;Password=<mot de passe>;Encrypt=True;Connection Timeout=60`

### Le reste

Voir ce qui changerait, puis déployer (le workflow fait la même chose, sans `clientIp`). À la toute première création du serveur SQL, ajouter `-p sqlAdminPassword=<mot de passe>` ; ensuite, le serveur garde le sien :

```powershell
$myIp=(Invoke-RestMethod https://api.ipify.org)
az deployment group what-if -g rg-cjoli -p infra/main.bicepparam -p clientIp=$myIp
az deployment group create -g rg-cjoli -p infra/main.bicepparam -p clientIp=$myIp
az storage blob service-properties update --account-name cjolifront --static-website --index-document index.html --404-document index.html
```

`appServiceSku=B1` active Always On et permet les domaines personnalisés ; F1 est gratuit, sans les deux. Les noms (`cjoliServer`, `cjoli-sql`, `cjolistorage`, `cjolifront`, `cjoli-kv`) sont globaux : s'ils sont déjà pris, les changer dans les fichiers bicep et le workflow.
Les médias sont envoyés dans un conteneur nommé d'après l'uid du tournoi, que l'appli crée au premier envoi, avec accès public blob.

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
sqlcmd -S "$sql.database.windows.net" -d cjoli -U $sqlUser -P $sqlPwd -I -b -f 65001 -i ..\tools\fix_team_flags.sql
```

Le backup a été exporté en `utf8` (3 octets), qui remplace les emojis par des `?` : `fix_team_flags.sql` remet les drapeaux des équipes. Pour un nouvel export MySQL, passer `--default-character-set=utf8mb4` à `mysqldump`.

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
