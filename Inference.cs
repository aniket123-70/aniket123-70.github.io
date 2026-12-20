using Microsoft.ML.OnnxRuntime;
using Microsoft.ML.OnnxRuntime.Tensors;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(opt => opt.Limits.MaxRequestBodySize = 64000);
builder.Services.AddSingleton(_ => new InferenceSession("sketch.onnx"));
var app = builder.Build();
var classes = JsonDocument.Parse(File.ReadAllText("vision.json")).RootElement
    .GetProperty("classes").Deserialize<string[]>()!;
app.MapPost("/api/sketch", (float[] pixels, InferenceSession session) =>
{
    if (pixels.Length != 784 || pixels.Any(x => !float.IsFinite(x) || x < 0 || x > 1))
        return Results.BadRequest("Send 784 normalized grayscale values from 0 to 1.");
    var tensor = new DenseTensor<float>(pixels, new[] {1, 1, 28, 28});
    using var output = session.Run(new[] {NamedOnnxValue.CreateFromTensor("image", tensor)});
    var logits = output.First().AsEnumerable<float>().ToArray();
    var best = logits.Max();
    var exp = logits.Select(x => Math.Exp(x-best)).ToArray();
    var sum = exp.Sum();
    return Results.Ok(classes.Select((name,i) => new {name, probability = exp[i]/sum})
        .OrderByDescending(x => x.probability));
});
app.Run();
