using System;
using System.IO;
using System.Text;

namespace CricketScoring.Api.Services
{
    /// <summary>
    /// Thread-safe structured file logger.
    /// Writes to daily rotating log files: api_logs_yyyy-MM-dd.txt
    /// Keeps last 30 days of logs.
    /// Endpoints can read logs via /api/logs?date=yyyy-MM-dd
    /// </summary>
    public static class FileLogger
    {
        private static readonly object _fileLock = new();
        private static readonly string _logDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "logs");

        // Legacy single-file path for backward compat
        public static string LogFilePath => GetDailyLogPath(DateTime.UtcNow);

        // ─── Core Logging ─────────────────────────────────────────────────────

        public static void Log(string message, string level = "INFO")
        {
            try
            {
                lock (_fileLock)
                {
                    EnsureLogDir();
                    string logEntry = FormatEntry(level, message);
                    File.AppendAllText(GetDailyLogPath(DateTime.UtcNow), logEntry, Encoding.UTF8);
                }
            }
            catch
            {
                // Never crash the application on logger failure
            }
        }

        public static void LogWarn(string message) => Log(message, "WARN");

        public static void LogError(string context, Exception ex)
        {
            try
            {
                var sb = new StringBuilder();
                sb.AppendLine($"{context}");
                sb.AppendLine($"  Exception : {ex.GetType().FullName}: {ex.Message}");
                if (ex.InnerException != null)
                    sb.AppendLine($"  Inner     : {ex.InnerException.GetType().FullName}: {ex.InnerException.Message}");
                sb.AppendLine($"  StackTrace: {ex.StackTrace}");
                Log(sb.ToString().TrimEnd(), "ERROR");
            }
            catch
            {
                // Fallback — never crash
            }
        }

        // ─── Read Logs ────────────────────────────────────────────────────────

        /// <summary>Read recent log lines from today's log file (or a specific date).</summary>
        public static string ReadRecentLogs(int maxLines = 200, DateTime? date = null)
        {
            try
            {
                lock (_fileLock)
                {
                    string path = GetDailyLogPath(date ?? DateTime.UtcNow);
                    if (!File.Exists(path)) return $"No logs for {(date ?? DateTime.UtcNow):yyyy-MM-dd} yet.";
                    var lines = File.ReadAllLines(path, Encoding.UTF8);
                    int start = Math.Max(0, lines.Length - maxLines);
                    return string.Join(Environment.NewLine, lines[start..]);
                }
            }
            catch (Exception ex)
            {
                return $"Error reading log file: {ex.Message}";
            }
        }

        /// <summary>Returns list of available log dates (last 30 days that have log files).</summary>
        public static string[] GetAvailableLogDates()
        {
            try
            {
                EnsureLogDir();
                var files = Directory.GetFiles(_logDir, "api_logs_*.txt");
                var dates = new System.Collections.Generic.List<string>();
                foreach (var f in files)
                {
                    var name = Path.GetFileNameWithoutExtension(f); // api_logs_2026-11-05
                    if (name.Length >= 19) dates.Add(name.Substring(9)); // 2026-11-05
                }
                dates.Sort();
                dates.Reverse();
                return dates.ToArray();
            }
            catch
            {
                return Array.Empty<string>();
            }
        }

        // ─── Cleanup ──────────────────────────────────────────────────────────

        /// <summary>Delete log files older than 30 days. Call once on startup.</summary>
        public static void PurgeOldLogs(int keepDays = 30)
        {
            try
            {
                EnsureLogDir();
                var cutoff = DateTime.UtcNow.AddDays(-keepDays);
                foreach (var file in Directory.GetFiles(_logDir, "api_logs_*.txt"))
                {
                    if (File.GetCreationTimeUtc(file) < cutoff)
                        File.Delete(file);
                }
            }
            catch (Exception ex)
            {
                Log($"[FileLogger.PurgeOldLogs] Failed: {ex.Message}", "WARN");
            }
        }

        // ─── Helpers ──────────────────────────────────────────────────────────

        private static string GetDailyLogPath(DateTime date)
            => Path.Combine(_logDir, $"api_logs_{date:yyyy-MM-dd}.txt");

        private static string FormatEntry(string level, string message)
            => $"[{DateTime.UtcNow:yyyy-MM-dd HH:mm:ss.fff} UTC] [{level,-5}] {message}{Environment.NewLine}";

        private static void EnsureLogDir()
        {
            if (!Directory.Exists(_logDir))
                Directory.CreateDirectory(_logDir);
        }
    }
}
