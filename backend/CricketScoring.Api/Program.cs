using System.Text;
using CricketScoring.Api.Hubs;
using CricketScoring.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ── Services ──────────────────────────────────────────────────────────────────
builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddHttpClient();  // For Google token verification

// Cricket business logic and data store
builder.Services.AddSingleton<ICricketService, CricketService>();
builder.Services.AddSingleton<ILicenseService, LicenseService>();

// ── JWT Authentication ────────────────────────────────────────────────────────
string jwtSecret = builder.Configuration["Jwt:Secret"] ?? "CricPulse_DefaultSecret_ChangeInProd_2026";
string jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "CricPulseApi";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtIssuer,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ClockSkew = TimeSpan.FromMinutes(5)
        };
    });

builder.Services.AddAuthorization();

// ── CORS ──────────────────────────────────────────────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// ── App Pipeline ──────────────────────────────────────────────────────────────
var app = builder.Build();

app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<ScoringHub>("/hubs/scoring");

// ── Health endpoints ──────────────────────────────────────────────────────────
app.MapGet("/api/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }));

// Database health diagnostic (open to admin/debug)
app.MapGet("/api/health/db", async (IConfiguration config) =>
{
    var connStr = config.GetConnectionString("DefaultConnection");
    var sw = System.Diagnostics.Stopwatch.StartNew();
    try
    {
        using var conn = new Microsoft.Data.SqlClient.SqlConnection(connStr);
        await conn.OpenAsync();
        sw.Stop();
        return Results.Ok(new
        {
            success = true,
            serverVersion = conn.ServerVersion,
            database = conn.Database,
            dataSource = conn.DataSource,
            timeElapsedMs = sw.ElapsedMilliseconds
        });
    }
    catch (Exception ex)
    {
        sw.Stop();
        FileLogger.LogError("[/api/health/db]", ex);
        return Results.Json(new
        {
            success = false,
            error = ex.Message,
            errorType = ex.GetType().Name,
            connectionString = connStr,
            timeElapsedMs = sw.ElapsedMilliseconds
        }, statusCode: 500);
    }
});

// ── Log viewer endpoints (admin use — no auth guard so it works without login) ─
// View today's logs
app.MapGet("/api/logs", (int? lines) =>
    Results.Content(FileLogger.ReadRecentLogs(lines ?? 200), "text/plain; charset=utf-8"));

// View logs for a specific date: /api/logs/2026-11-05
app.MapGet("/api/logs/{date}", (string date) =>
{
    if (DateTime.TryParse(date, out DateTime parsed))
        return Results.Content(FileLogger.ReadRecentLogs(500, parsed), "text/plain; charset=utf-8");
    return Results.BadRequest("Invalid date format. Use yyyy-MM-dd.");
});

// List available log dates
app.MapGet("/api/logs/dates", () =>
    Results.Ok(FileLogger.GetAvailableLogDates()));

// ── Startup ───────────────────────────────────────────────────────────────────
FileLogger.PurgeOldLogs(30);
FileLogger.Log($"[Startup] CricPulse API v2 started. JWT Issuer={jwtIssuer}. Log dir: {FileLogger.LogFilePath}");

app.Run();
