// CJoli infra: Azure SQL free offer + App Service + storage.
// Deployed by the GitHub workflow with main.bicepparam, see DEPLOY.md.

param location string = resourceGroup().location
param webAppName string = 'cjoliServer'
param sqlServerName string = 'cjoli-sql'
param sqlAdminLogin string = 'cjoliadmin'
@description('Only to create the SQL server. Empty: the existing server keeps its password.')
@secure()
param sqlAdminPassword string = ''
@description('Public IP allowed on the SQL server (to run migrations and import). Empty: none.')
param clientIp string = ''
param mediaStorageName string = 'cjolistorage'
param frontStorageName string = 'cjolifront'
@allowed(['F1', 'B1'])
param appServiceSku string = 'F1'

param source string = 'prod'
param vaultName string = 'cjoli-kv'
param firebaseProject string = ''

resource sqlServer 'Microsoft.Sql/servers@2023-08-01-preview' = {
  name: sqlServerName
  location: location
  properties: {
    administratorLogin: sqlAdminLogin
    administratorLoginPassword: empty(sqlAdminPassword) ? null : sqlAdminPassword
    minimalTlsVersion: '1.2'
  }
}

resource allowAzure 'Microsoft.Sql/servers/firewallRules@2023-08-01-preview' = {
  parent: sqlServer
  name: 'AllowAzureServices'
  properties: { startIpAddress: '0.0.0.0', endIpAddress: '0.0.0.0' }
}

resource allowClient 'Microsoft.Sql/servers/firewallRules@2023-08-01-preview' = if (!empty(clientIp)) {
  parent: sqlServer
  name: 'client'
  properties: { startIpAddress: clientIp, endIpAddress: clientIp }
}

// Free offer: one per subscription, billed once the free quota of the month is used. Azure does not allow going back to AutoPause
resource sqlDb 'Microsoft.Sql/servers/databases@2023-08-01-preview' = {
  parent: sqlServer
  name: 'cjoli'
  location: location
  sku: { name: 'GP_S_Gen5', tier: 'GeneralPurpose', family: 'Gen5', capacity: 2 }
  properties: {
    useFreeLimit: true
    freeLimitExhaustionBehavior: 'BillOverUsage'
    autoPauseDelay: 60
    minCapacity: json('0.5')
    maxSizeBytes: 34359738368
  }
}

resource mediaStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: mediaStorageName
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: true // media URLs are served straight from blob storage
    minimumTlsVersion: 'TLS1_2'
  }
}

// Static website ($web) is a data-plane setting: enabled with az CLI (DEPLOY.md)
resource frontStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: frontStorageName
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: { minimumTlsVersion: 'TLS1_2' }
}

resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: '${webAppName}-plan'
  location: location
  kind: 'linux'
  sku: { name: appServiceSku }
  properties: { reserved: true }
}

// created by bootstrap.bicep, with the right to read the vault
resource appIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' existing = {
  name: 'cjoli-app'
}

// The App Service reads the secret itself: its value never goes through the deployment
func secretRef(vault string, name string) string => '@Microsoft.KeyVault(VaultName=${vault};SecretName=${name})'

resource webApp 'Microsoft.Web/sites@2023-12-01' = {
  name: webAppName
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${appIdentity.id}': {} }
  }
  properties: {
    serverFarmId: plan.id
    keyVaultReferenceIdentity: appIdentity.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNETCORE|10.0'
      appCommandLine: 'dotnet cjoli.Server.dll' // the workflow publishes the whole solution: Oryx can't pick the entry dll
      alwaysOn: appServiceSku != 'F1' // not available on F1
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      connectionStrings: [
        {
          name: 'DefaultConnection'
          type: 'SQLAzure'
          connectionString: secretRef(vaultName, 'sqlConnectionString')
        }
        {
          name: 'AzureStorage'
          type: 'Custom'
          connectionString: 'DefaultEndpointsProtocol=https;AccountName=${mediaStorage.name};AccountKey=${mediaStorage.listKeys().keys[0].value};EndpointSuffix=${environment().suffixes.storage}'
        }
      ]
      appSettings: [
        { name: 'Source', value: source }
        { name: 'JwtKey', value: secretRef(vaultName, 'jwtKey') }
        { name: 'OpenAIKey', value: secretRef(vaultName, 'openAIKey') }
        { name: 'DatadogKey', value: secretRef(vaultName, 'datadogKey') }
        { name: 'TwilioAccountSid', value: secretRef(vaultName, 'twilioAccountSid') }
        { name: 'TwilioAuthToken', value: secretRef(vaultName, 'twilioAuthToken') }
        { name: 'FirebaseApiKey', value: secretRef(vaultName, 'firebaseApiKey') }
        { name: 'FirebasePushKey', value: secretRef(vaultName, 'firebasePushKey') }
        { name: 'FirebaseProject', value: firebaseProject }
      ]
    }
  }
}

// The GitHub workflow deploys with a publish profile, which needs SCM basic auth
resource scmBasicAuth 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2023-12-01' = {
  parent: webApp
  name: 'scm'
  properties: { allow: true }
}

output webAppUrl string = 'https://${webApp.properties.defaultHostName}'
output sqlServerFqdn string = sqlServer.properties.fullyQualifiedDomainName
