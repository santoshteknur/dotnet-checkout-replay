# Checkout replay · ASP.NET Core and Angular

[![Build and browser tests](https://github.com/santoshteknur/dotnet-checkout-replay/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/santoshteknur/dotnet-checkout-replay/actions/workflows/verify.yml)

A shopper taps **Pay** twice. Should the second request create a new order? Try this with a simulated checkout and watch the IDs returned by the API. No payment provider or cloud account is involved.

[Angular client](main.ts) · [C# API](Program.cs) · [Browser tests](checkout.browser.mts) · [Build results](https://github.com/santoshteknur/dotnet-checkout-replay/actions)

## Run locally

With Docker running, paste this into a terminal.

```sh
git clone https://github.com/santoshteknur/dotnet-checkout-replay.git
cd dotnet-checkout-replay
docker build -t checkout-replay . && docker run --rm -p 127.0.0.1:8080:8080 checkout-replay
```

Open [the checkout](http://127.0.0.1:8080) on the same computer. Stop it with Ctrl+C. The container serves the compiled Angular 20 client and the .NET 10 API together.

### Try these four actions

| Action | Expected result |
| --- | --- |
| Send 1250 cents | HTTP 200 and a new simulated receipt |
| Replay the same amount | HTTP 200 with the original order and charge IDs |
| Change to 1500 cents and replay | HTTP 409, with no extra receipt |
| Select **New order**, then send 1500 cents | A new request key and new IDs |

## How retries work

```mermaid
sequenceDiagram
    participant UI as Angular client
    participant API as Checkout API
    participant L as In-memory ledger
    UI->>API: Key A, 1250 cents
    API->>L: Get or add receipt for A
    L-->>API: New receipt
    API-->>UI: 200 Created receipt
    UI->>API: Key A, 1250 cents
    API->>L: Get or add receipt for A
    L-->>API: Original receipt
    API-->>UI: 200 Same IDs
    UI->>API: Key A, 1500 cents
    API-->>UI: 409 Amount conflict
```

A concurrent dictionary holds a lazy receipt for each request key. Competing requests share the winning value. The API compares the incoming amount to that receipt before responding.

**Scope.** The ledger lives in one process and resets on restart. A payment service running on several instances would also need durable uniqueness constraints, provider-side idempotency and reconciliation after a timeout.

## Test evidence

- **C#** checks 100 concurrent placements, changed amounts, distinct keys and five example traces.
- **HTTP** checks replayed receipt equality and a 409 response for a changed amount.
- **Playwright** drives the real client in Chromium at 1366 × 900 and 390 × 844. It checks the four actions above, horizontal overflow and page errors.

For screenshots, open a successful [Verify run](https://github.com/santoshteknur/dotnet-checkout-replay/actions/workflows/verify.yml) and download **checkout-screenshots** under **Artifacts**. GitHub requires sign-in for the download. Each run keeps its four PNGs for 30 days.

## Develop without Docker

```sh
# Terminal 1 • .NET 10 SDK
dotnet run -- --test
dotnet run -- --urls http://127.0.0.1:5080

# Terminal 2 • Node.js 22.12+ within 22.x
npm install
npm run build
npm start
```

Open [the development client](http://localhost:4200). The Angular development server forwards API calls to port 5080.

## Test data and credits

The examples in [cases.json](cases.json) include both accepted and rejected outcomes. The original jq check is optional. The application runs independently.

The [upstream project](https://github.com/dotnet/eShop) retains its own license and notices. The implementation here is a separate demonstration using synthetic data. No production service or real transaction is involved.
