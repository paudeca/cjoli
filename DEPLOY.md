# Déploiement Azure (SQL Server, coût ~0 €)

| Ressource | Offre | Coût |
|---|---|---|
| Azure SQL Database | offre gratuite serverless (100 000 vCore-s/mois, 32 Go, pause auto) | 0 € |
| App Service (API + front) | F1 Linux | 0 € (B1 ≈ 12 €/mois si besoin d'Always On / domaine perso) |
| Storage (médias + `$web`) | LRS | quelques centimes |

Limites de F1 : 60 min CPU/jour, pas d'Always On (les services en tâche de fond `SynchroHostedService` / `MetricHostedService` s'arrêtent quand l'appli dort), pas de domaine personnalisé.
L'offre SQL gratuite : une seule base par abonnement ; quand le quota mensuel est épuisé la base se met en pause jusqu'au mois suivant.

## 1. Créer les ressources (PowerShell)

```powershell
$rg="cjoli"; $loc="francecentral"; $sql="cjoli-sql"; $sqlUser="cjoliadmin"; $sqlPwd=Read-Host "Mot de passe SQL"
az group create -n $rg -l $loc

az sql server create -g $rg -n $sql -l $loc -u $sqlUser -p $sqlPwd
az sql server firewall-rule create -g $rg -s $sql -n azure --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
$myIp=(Invoke-RestMethod https://api.ipify.org)
az sql server firewall-rule create -g $rg -s $sql -n me --start-ip-address $myIp --end-ip-address $myIp
az sql db create -g $rg -s $sql -n cjoli --edition GeneralPurpose --compute-model Serverless --family Gen5 --capacity 2 --use-free-limit --free-limit-exhaustion-behavior AutoPause

az storage account create -g $rg -n cjolistorage -l $loc --sku Standard_LRS --allow-blob-public-access true
az storage account create -g $rg -n cjolifront -l $loc --sku Standard_LRS
az storage blob service-properties update --account-name cjolifront --static-website --index-document index.html --404-document index.html

az appservice plan create -g $rg -n cjoli-plan --sku F1 --is-linux
az webapp create -g $rg -p cjoli-plan -n cjoliServer --runtime "DOTNETCORE:8.0"
```

## 2. Configurer l'App Service

```powershell
$cnx="Server=tcp:$sql.database.windows.net,1433;Database=cjoli;User ID=$sqlUser;Password=$sqlPwd;Encrypt=True;Connection Timeout=60"
$storage=(az storage account show-connection-string -g $rg -n cjolistorage -o tsv)
az webapp config connection-string set -g $rg -n cjoliServer -t SQLAzure --settings DefaultConnection=$cnx
az webapp config connection-string set -g $rg -n cjoliServer -t Custom --settings AzureStorage=$storage
az webapp config appsettings set -g $rg -n cjoliServer --settings Source=prod JwtKey=... OpenAIKey=... DatadogKey=... TwilioAccountSid=... TwilioAuthToken=... TwilioNotifContentSid=... TwilioNotifWhatsapp=... FirebaseApiKey=... FirebaseProject=...
```

`Connection Timeout=60` laisse le temps à la base de sortir de pause.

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
- `AZURE_WEBAPP_PUBLISH_PROFILE` : `az webapp deployment list-publishing-profiles -g cjoli -n cjoliServer --xml`
- `AZURE_STORAGE_CNX` : `az storage account show-connection-string -g cjoli -n cjolifront -o tsv`

Puis lancer le workflow « Build and deploy CJoli to Azure » (push sur `main` ou lancement manuel).
Le déploiement par publish profile demande l'authentification basique SCM : `az resource update -g cjoli -n scm --namespace Microsoft.Web --resource-type basicPublishingCredentialsPolicies --parent sites/cjoliServer --set properties.allow=true`.
