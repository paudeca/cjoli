// Production values. No secret here: the App Service reads them itself in the Key Vault.
using './main.bicep'

param appServiceSku = 'B1' // the custom domains need it
param firebaseProject = 'tournamentsoftware-a1b3d'
