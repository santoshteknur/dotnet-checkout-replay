# Checkout retries with ASP.NET Core and Angular

Run a checkout twice and compare the order and simulated charge IDs. The [Angular 20 client](main.ts) sends a UUID and integer cents to the [.NET 10 API](Program.cs). Reusing the same key with a different amount returns HTTP 409.

## Run locally

```sh
# Terminal 1 • .NET 10 SDK
dotnet run -- --test
dotnet run -- --urls http://127.0.0.1:5080

# Terminal 2 • Node.js 22.12+ within 22.x
npm install
npm run build
npm start
```

Open http://localhost:4200. Send 1250 cents, replay, then change the amount to 1500 and replay again. Start a new order to generate a fresh key.

The test command checks 100 concurrent placements, key reuse and all five fixtures. A concurrent dictionary stores a lazy receipt per key. The state disappears on restart and is local to one process. A distributed deployment would need durable storage and provider-side idempotency. No payment provider is called.

## Scenario

```mermaid
flowchart TD
  A[Checkout attempt] --> B{Response received?}
  B -->|Yes| C[Check order and charge]
  B -->|Timeout| D[Retry same request]
  D --> C
  C --> E{Exactly one of each?}
  E -->|Yes| G[Complete]
  E -->|No| H[Reconcile]
```

## Test data and credits

The examples in [cases.json](cases.json) include both accepted and rejected outcomes. The original jq check is optional. The application runs independently.

The [upstream project](https://github.com/dotnet/eShop) retains its own license and notices. The implementation here is a separate demonstration using synthetic data. No production service or real transaction is involved.
