// CJoli infra at ~0 €: Azure SQL free offer + App Service F1 + storage.
// Deploy: see DEPLOY.md. Secure parameters are prompted by `az deployment group create`.

param location string = resourceGroup().location
param webAppName string = 'cjoliServer'
param sqlServerName string = 'cjoli-sql'
param sqlAdminLogin string = 'cjoliadmin'
@secure()
param sqlAdminPassword string
@description('Public IP allowed on the SQL server (to run migrations and import). Empty: none.')
param clientIp string = ''
param mediaStorageName string = 'cjolistorage'
param frontStorageName string = 'cjolifront'
@allowed(['F1', 'B1'])
param appServiceSku string = 'F1'

param source string = 'prod'
@secure()
param jwtKey string
@secure()
param openAIKey string = ''
@secure()
param datadogKey string = ''
@secure()
param twilioAccountSid string = ''
@secure()
param twilioAuthToken string = ''
param twilioNotifContentSid string = ''
param twilioNotifWhatsapp string = ''
@secure()
param firebaseApiKey string = ''
param firebaseProject string = ''

resource sqlServer 'Microsoft.Sql/servers@2023-08-01-preview' = {
  name: sqlServerName
  location: location
  properties: {
    administratorLogin: sqlAdminLogin
    administratorLoginPassword: sqlAdminPassword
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

// Free offer: one per subscription, pauses until next month once the free quota is used
resource sqlDb 'Microsoft.Sql/servers/databases@2023-08-01-preview' = {
  parent: sqlServer
  name: 'cjoli'
  location: location
  sku: { name: 'GP_S_Gen5', tier: 'GeneralPurpose', family: 'Gen5', capacity: 2 }
  properties: {
    useFreeLimit: true
    freeLimitExhaustionBehavior: 'AutoPause'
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

resource webApp 'Microsoft.Web/sites@2023-12-01' = {
  name: webAppName
  location: location
  properties: {
    serverFarmId: plan.id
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
          // timeout 60: the serverless database may be resuming from pause
          connectionString: 'Server=tcp:${sqlServer.properties.fullyQualifiedDomainName},1433;Database=${sqlDb.name};User ID=${sqlAdminLogin};Password=${sqlAdminPassword};Encrypt=True;Connection Timeout=60'
        }
        {
          name: 'AzureStorage'
          type: 'Custom'
          connectionString: 'DefaultEndpointsProtocol=https;AccountName=${mediaStorage.name};AccountKey=${mediaStorage.listKeys().keys[0].value};EndpointSuffix=${environment().suffixes.storage}'
        }
      ]
      appSettings: [
        { name: 'Source', value: source }
        { name: 'JwtKey', value: jwtKey }
        { name: 'OpenAIKey', value: openAIKey }
        { name: 'DatadogKey', value: datadogKey }
        { name: 'TwilioAccountSid', value: twilioAccountSid }
        { name: 'TwilioAuthToken', value: twilioAuthToken }
        { name: 'TwilioNotifContentSid', value: twilioNotifContentSid }
        { name: 'TwilioNotifWhatsapp', value: twilioNotifWhatsapp }
        { name: 'FirebaseApiKey', value: firebaseApiKey }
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
