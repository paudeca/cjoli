// Production values. The secrets are in the Key Vault created by bootstrap.bicep.
using './main.bicep'

param appServiceSku = 'B1' // the custom domains need it

param sqlAdminPassword = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'sqlAdminPassword')
param jwtKey = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'jwtKey')
param openAIKey = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'openAIKey')
param datadogKey = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'datadogKey')
param twilioAccountSid = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'twilioAccountSid')
param twilioAuthToken = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'twilioAuthToken')
param firebaseApiKey = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'firebaseApiKey')
param firebaseProject = az.getSecret('a862ca75-f903-4fdb-ac01-48bb4e1d2651', 'rg-cjoli', 'cjoli-kv', 'firebaseProject')
