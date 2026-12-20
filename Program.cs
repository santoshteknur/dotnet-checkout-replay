using System.Collections.Concurrent;
using System.Text.Json;

if (args.Contains("--test"))
{
    CheckoutTests.Run();
    return;
}

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Ledger>();
var app = builder.Build();

// A published build serves Angular from wwwroot. Local development uses ng serve.
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapPost("/api/checkout", IResult (Order request, Ledger ledger) =>
{
    if (request.Key == Guid.Empty || request.Cents is <= 0 or > 1_000_000)
        return Results.BadRequest(new { error = "Use a UUID and 1–1,000,000 cents." });

    var result = ledger.Place(request);
    if (result.Receipt.Cents != request.Cents)
        return Results.Conflict(new { error = "The original amount differs. Start a new order." });

    return Results.Ok(result);
});
app.Run();

record Order(Guid Key, int Cents);
record Receipt(Guid OrderId, Guid ChargeId, int Cents);
record Outcome(Receipt Receipt, bool Replayed);

sealed class Ledger
{
    // Only the winning Lazy is evaluated, even under concurrent requests.
    private readonly ConcurrentDictionary<Guid, Lazy<Receipt>> entries = new();

    public Outcome Place(Order request)
    {
        var candidate = new Lazy<Receipt>(() =>
            new Receipt(Guid.NewGuid(), Guid.NewGuid(), request.Cents));
        var stored = entries.GetOrAdd(request.Key, candidate);
        return new Outcome(stored.Value, !ReferenceEquals(stored, candidate));
    }
}

static class CheckoutTests
{
    public static void Run()
    {
        var ledger = new Ledger();
        var order = new Order(Guid.NewGuid(), 1250);
        var batch = Enumerable.Range(0, 100).AsParallel().Select(_ => ledger.Place(order)).ToArray();
        if (batch.Count(x => !x.Replayed) != 1 || batch.Select(x => x.Receipt).Distinct().Count() != 1)
            throw new Exception("Concurrent replay created multiple receipts");
        if (ledger.Place(order with { Cents = 1 }).Receipt.Cents != 1250)
            throw new Exception("An existing charge changed");
        if (ledger.Place(order with { Key = Guid.NewGuid() }).Replayed)
            throw new Exception("A new checkout was suppressed");

        using var data = JsonDocument.Parse(File.ReadAllText("cases.json"));
        foreach (var row in data.RootElement.EnumerateArray())
        {
            var trace = row.GetProperty("trace");
            bool One(string field)
            {
                var ids = trace.GetProperty(field).EnumerateArray().Select(x => x.GetString()).ToList();
                return ids.All(x => !string.IsNullOrWhiteSpace(x)) && ids.Distinct().Count() == 1;
            }
            if ((One("orders") && One("charges")) != row.GetProperty("expected").GetBoolean())
                throw new Exception(row.GetProperty("id").GetString());
        }
        Console.WriteLine("Concurrent checkout and fixture tests passed.");
    }
}
