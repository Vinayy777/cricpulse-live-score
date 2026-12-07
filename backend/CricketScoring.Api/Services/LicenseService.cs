using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using CricketScoring.Api.Models;

namespace CricketScoring.Api.Services
{
    public class LicenseService : ILicenseService
    {
        private readonly string _masterKey;
        private readonly string _developerPin;
        private readonly string _storagePath;
        private readonly object _lock = new();

        private LicensePayload? _activeLicense;

        public LicenseService(IConfiguration configuration)
        {
            _masterKey = configuration["Licensing:MasterSecretKey"] ?? "CRICPULSE_DEV_MASTER_SECRET_2026_@99!#TURF";
            _developerPin = configuration["Licensing:DeveloperPin"] ?? "CRIC_DEV_ADMIN_9988";
            
            var baseDir = AppContext.BaseDirectory;
            _storagePath = Path.Combine(baseDir, "license_store.json");

            LoadPersistedLicense();
        }

        private void LoadPersistedLicense()
        {
            try
            {
                if (File.Exists(_storagePath))
                {
                    var encryptedToken = File.ReadAllText(_storagePath, Encoding.UTF8).Trim();
                    if (!string.IsNullOrEmpty(encryptedToken))
                    {
                        var payload = DecryptLicenseToken(encryptedToken);
                        if (payload != null)
                        {
                            _activeLicense = payload;
                            return;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[LicenseService] Failed to load stored license: {ex.Message}");
            }

            // Seed default initial trial license if none exists so fresh install has an initial working state
            SeedDefaultTrialLicense();
        }

        private void SeedDefaultTrialLicense()
        {
            try
            {
                var defaultLicense = new LicensePayload
                {
                    LicenseId = "LIC-TRIAL-INIT-2026",
                    ClientName = "CricPulse Turf Arena (Trial Mode)",
                    ClientEmail = "admin@cricpulse.local",
                    PlanType = "Commercial Turf Pro (Active)",
                    IssuedAt = DateTime.UtcNow.AddDays(-1),
                    ExpiresAt = DateTime.UtcNow.AddDays(365), // 1 year active
                    MaxMatches = -1,
                    Issuer = "CricPulse Developer Licensing"
                };

                defaultLicense.Signature = ComputeSignature(defaultLicense);
                _activeLicense = defaultLicense;

                var token = EncryptLicensePayload(defaultLicense);
                File.WriteAllText(_storagePath, token, Encoding.UTF8);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[LicenseService] Seed fallback: {ex.Message}");
            }
        }

        public Task<LicenseStatusDto> GetLicenseStatusAsync()
        {
            lock (_lock)
            {
                if (_activeLicense == null)
                {
                    return Task.FromResult(new LicenseStatusDto
                    {
                        IsLicensed = false,
                        IsExpired = true,
                        StatusMessage = "No license found. Product activation required."
                    });
                }

                var now = DateTime.UtcNow;
                bool isExpired = now > _activeLicense.ExpiresAt;
                int daysRemaining = Math.Max(0, (int)(_activeLicense.ExpiresAt - now).TotalDays);

                return Task.FromResult(new LicenseStatusDto
                {
                    IsLicensed = !isExpired,
                    IsExpired = isExpired,
                    ClientName = _activeLicense.ClientName,
                    ClientEmail = _activeLicense.ClientEmail,
                    LicenseId = _activeLicense.LicenseId,
                    PlanType = _activeLicense.PlanType,
                    IssuedAt = _activeLicense.IssuedAt,
                    ExpiresAt = _activeLicense.ExpiresAt,
                    DaysRemaining = daysRemaining,
                    MaxMatches = _activeLicense.MaxMatches,
                    StatusMessage = isExpired 
                        ? $"License expired on {_activeLicense.ExpiresAt:dd-MMM-yyyy}. Contact developer to renew."
                        : $"Active Commercial License ({_activeLicense.PlanType}). {daysRemaining} days remaining."
                });
            }
        }

        public Task<LicenseStatusDto> ActivateLicenseAsync(string encryptedLicenseKey)
        {
            if (string.IsNullOrWhiteSpace(encryptedLicenseKey))
            {
                throw new ArgumentException("License key cannot be empty.");
            }

            // Clean input (handle URL decoding or whitespace)
            string cleanToken = encryptedLicenseKey.Trim().Trim('"', '\'');

            LicensePayload payload = DecryptLicenseToken(cleanToken);

            // Verify integrity
            string expectedSig = ComputeSignature(payload);
            if (!string.Equals(payload.Signature, expectedSig, StringComparison.Ordinal))
            {
                throw new InvalidOperationException("License validation failed: Cryptographic signature mismatch. Key may be forged or tampered.");
            }

            // Check expiry
            if (DateTime.UtcNow > payload.ExpiresAt)
            {
                throw new InvalidOperationException($"This license expired on {payload.ExpiresAt:dd-MMM-yyyy}. Please contact developer for a new license.");
            }

            lock (_lock)
            {
                _activeLicense = payload;
                try
                {
                    File.WriteAllText(_storagePath, cleanToken, Encoding.UTF8);
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[LicenseService] Failed to persist license file: {ex.Message}");
                }
            }

            int daysRemaining = Math.Max(0, (int)(payload.ExpiresAt - DateTime.UtcNow).TotalDays);
            return Task.FromResult(new LicenseStatusDto
            {
                IsLicensed = true,
                IsExpired = false,
                ClientName = payload.ClientName,
                ClientEmail = payload.ClientEmail,
                LicenseId = payload.LicenseId,
                PlanType = payload.PlanType,
                IssuedAt = payload.IssuedAt,
                ExpiresAt = payload.ExpiresAt,
                DaysRemaining = daysRemaining,
                MaxMatches = payload.MaxMatches,
                StatusMessage = $"License successfully activated for '{payload.ClientName}'! Plan: {payload.PlanType} ({daysRemaining} days remaining)."
            });
        }

        public Task<string> GenerateLicenseTokenAsync(GenerateLicenseDto dto)
        {
            // Verify developer master key
            if (!string.Equals(dto.DeveloperMasterKey, _developerPin, StringComparison.Ordinal) &&
                !string.Equals(dto.DeveloperMasterKey, _masterKey, StringComparison.Ordinal))
            {
                throw new UnauthorizedAccessException("Invalid Developer Master PIN/Key. Only the authorized software developer can issue licenses.");
            }

            if (string.IsNullOrWhiteSpace(dto.ClientName))
            {
                throw new ArgumentException("Client or Organization Name is required.");
            }

            int duration = dto.DurationDays > 0 ? dto.DurationDays : 365;
            var payload = new LicensePayload
            {
                LicenseId = $"LIC-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N").Substring(0, 8).ToUpper()}",
                ClientName = dto.ClientName.Trim(),
                ClientEmail = dto.ClientEmail?.Trim() ?? string.Empty,
                PlanType = string.IsNullOrWhiteSpace(dto.PlanType) ? "Commercial Turf Pro" : dto.PlanType.Trim(),
                IssuedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(duration),
                MaxMatches = dto.MaxMatches,
                Issuer = "CricPulse Developer Licensing"
            };

            payload.Signature = ComputeSignature(payload);
            string token = EncryptLicensePayload(payload);
            return Task.FromResult(token);
        }

        public bool IsSystemOperational()
        {
            lock (_lock)
            {
                if (_activeLicense == null) return false;
                return DateTime.UtcNow <= _activeLicense.ExpiresAt;
            }
        }

        // --- CRYPTOGRAPHIC ENGINE (AES-256-CBC + HMAC-SHA256) ---

        private byte[] DeriveKey(string secret, int length = 32)
        {
            using var sha = SHA256.Create();
            byte[] hash = sha.ComputeHash(Encoding.UTF8.GetBytes(secret));
            if (hash.Length == length) return hash;
            byte[] result = new byte[length];
            Array.Copy(hash, result, length);
            return result;
        }

        private string ComputeSignature(LicensePayload p)
        {
            string raw = $"{p.LicenseId}|{p.ClientName}|{p.ClientEmail}|{p.PlanType}|{p.IssuedAt:O}|{p.ExpiresAt:O}|{p.MaxMatches}|{p.Issuer}";
            byte[] hmacKey = DeriveKey(_masterKey + "_HMAC_SIGN");
            using var hmac = new HMACSHA256(hmacKey);
            byte[] hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(raw));
            return Convert.ToBase64String(hash);
        }

        private string EncryptLicensePayload(LicensePayload payload)
        {
            string json = JsonSerializer.Serialize(payload);
            byte[] plainBytes = Encoding.UTF8.GetBytes(json);

            byte[] aesKey = DeriveKey(_masterKey);
            byte[] iv = new byte[16];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(iv);
            }

            byte[] cipherBytes;
            using (var aes = Aes.Create())
            {
                aes.Key = aesKey;
                aes.IV = iv;
                aes.Mode = CipherMode.CBC;
                aes.Padding = PaddingMode.PKCS7;

                using var encryptor = aes.CreateEncryptor();
                cipherBytes = encryptor.TransformFinalBlock(plainBytes, 0, plainBytes.Length);
            }

            // Combine IV (16 bytes) + Ciphertext
            byte[] combined = new byte[iv.Length + cipherBytes.Length];
            Buffer.BlockCopy(iv, 0, combined, 0, iv.Length);
            Buffer.BlockCopy(cipherBytes, 0, combined, iv.Length, cipherBytes.Length);

            // Compute HMAC over combined bytes
            byte[] hmacKey = DeriveKey(_masterKey + "_TOKEN_INTEGRITY");
            byte[] tokenHmac;
            using (var hmac = new HMACSHA256(hmacKey))
            {
                tokenHmac = hmac.ComputeHash(combined);
            }

            // Final: Token HMAC (32 bytes) + Combined (IV + Ciphertext)
            byte[] finalPayload = new byte[tokenHmac.Length + combined.Length];
            Buffer.BlockCopy(tokenHmac, 0, finalPayload, 0, tokenHmac.Length);
            Buffer.BlockCopy(combined, 0, finalPayload, tokenHmac.Length, combined.Length);

            // URL-safe Base64
            string base64 = Convert.ToBase64String(finalPayload)
                .Replace('+', '-')
                .Replace('/', '_')
                .TrimEnd('=');

            return "CP-LIC-" + base64;
        }

        private LicensePayload DecryptLicenseToken(string token)
        {
            try
            {
                string raw = token;
                if (raw.StartsWith("CP-LIC-", StringComparison.OrdinalIgnoreCase))
                {
                    raw = raw.Substring(7);
                }

                // Restore standard Base64
                string base64 = raw.Replace('-', '+').Replace('_', '/');
                int padding = base64.Length % 4;
                if (padding == 2) base64 += "==";
                else if (padding == 3) base64 += "=";

                byte[] finalPayload = Convert.FromBase64String(base64);

                if (finalPayload.Length < 48) // 32 (HMAC) + 16 (IV) + at least 1 byte ciphertext
                {
                    throw new InvalidOperationException("Invalid license token format.");
                }

                byte[] tokenHmac = new byte[32];
                Buffer.BlockCopy(finalPayload, 0, tokenHmac, 0, 32);

                int combinedLength = finalPayload.Length - 32;
                byte[] combined = new byte[combinedLength];
                Buffer.BlockCopy(finalPayload, 32, combined, 0, combinedLength);

                // Verify Token HMAC
                byte[] hmacKey = DeriveKey(_masterKey + "_TOKEN_INTEGRITY");
                using (var hmac = new HMACSHA256(hmacKey))
                {
                    byte[] expectedHmac = hmac.ComputeHash(combined);
                    if (!CryptographicOperations.FixedTimeEquals(tokenHmac, expectedHmac))
                    {
                        throw new InvalidOperationException("License token integrity check failed.");
                    }
                }

                // Extract IV & Ciphertext
                byte[] iv = new byte[16];
                Buffer.BlockCopy(combined, 0, iv, 0, 16);

                int cipherLength = combined.Length - 16;
                byte[] cipherBytes = new byte[cipherLength];
                Buffer.BlockCopy(combined, 16, cipherBytes, 0, cipherLength);

                byte[] aesKey = DeriveKey(_masterKey);
                byte[] plainBytes;
                using (var aes = Aes.Create())
                {
                    aes.Key = aesKey;
                    aes.IV = iv;
                    aes.Mode = CipherMode.CBC;
                    aes.Padding = PaddingMode.PKCS7;

                    using var decryptor = aes.CreateDecryptor();
                    plainBytes = decryptor.TransformFinalBlock(cipherBytes, 0, cipherBytes.Length);
                }

                string json = Encoding.UTF8.GetString(plainBytes);
                var payload = JsonSerializer.Deserialize<LicensePayload>(json);
                if (payload == null) throw new InvalidOperationException("Failed to deserialize decrypted license.");
                return payload;
            }
            catch (Exception ex)
            {
                throw new InvalidOperationException($"Unable to decrypt license token: {ex.Message}");
            }
        }
    }
}
