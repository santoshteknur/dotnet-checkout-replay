# One checkout, one order

**What happens when a shopper clicks Pay again after a timeout?**

A .NET eShop exercise on retries, duplicate orders and payment reconciliation.

## Scope

This is a companion lab for [dotnet/eShop](https://github.com/dotnet/eShop). The application and its history belong to the upstream contributors. The lab adds synthetic examples, a decision rule and a procedure for evaluating observations. The examples are test inputs, not measured results from a running application. The upstream project does not promise this lab's proposed behavior.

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

## Try the rule offline

With jq 1.6 or newer, run the following in this directory.

```sh
jq -e -f check.jq cases.json
```

All 5 cases should match their expected verdicts. A mismatch exits with an error. To evaluate your own observations, copy the JSON, keep each case ID unique and set `expected` to `true` for every outcome that must satisfy the rule. Keep test data fictional.

Each trace represents a completed checkout. The arrays contain observed order and charge IDs, including repeats. The rule checks cardinality only. It cannot establish that the amount or recipient was correct.

## Collect observations

1. Start eShop locally with its documented Aspire setup. Use only a test checkout and simulated payment.
2. Record a normal checkout. In a separate test, repeat the same checkout after a simulated lost response. Correlate attempts using one logical checkout ID.
3. Collect distinct persisted order IDs and successful charge IDs for each checkout after processing settles. A repeated log line is not a second charge.
4. Compare with a control where the shopper intentionally places a second order under a new checkout ID. Evaluate each checkout separately.


Record the upstream revision, runtime, input, observed outcome and any limitations in a separate results file. Never commit credentials, real customer records or raw private traces. If the sample lacks a required observation, record that gap instead of treating it as a pass.

## Attribution

The [upstream project](https://github.com/dotnet/eShop) retains its own license and notices. Follow the linked project README for setup instructions. The offline check needs no cloud services.
