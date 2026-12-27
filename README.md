# CJoli
Web application to follow a local Ice Hockey Tournament

Features, architecture and open points: [SPEC.md](SPEC.md). Azure setup: [DEPLOY.md](DEPLOY.md).

## Run locally

Requires the .NET 8 SDK, Node.js and a SQL Server database (LocalDB is enough).

1. Create `cjoli.Server/appsettings.Development.json` (git-ignored) with the keys of `cjoli.Server/appsettings.json` you need: at least `ConnectionStrings:DefaultConnection`, `ConnectionStrings:AzureStorage` and `JwtKey` (64 characters or more).
2. Create `cjoli.client/.env.local` with `VITE_API_URL` and `VITE_API_WS` (URLs of the server, `https://` and `wss://`).
3. Create the schema: `dotnet tool restore` then `dotnet ef database update`, from `cjoli.Server`.
4. Start the server: `dotnet run --project cjoli.Server`
5. Start the client: `npm install` then `npm run dev`, from `cjoli.client`.

## Tests

```sh
dotnet test cjoli.Server_Tests
npm test        # from cjoli.client
```

## Migrations

To create a new Migration file
```sh
Add-Migration <NameMigration>
```

To execute update database
```sh
Update-Database <NameMigration>
```
