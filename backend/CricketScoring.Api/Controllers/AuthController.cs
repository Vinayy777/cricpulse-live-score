using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Net.Http;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using CricketScoring.Api.Models;
using CricketScoring.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace CricketScoring.Api.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IConfiguration _config;
        private readonly SqlDataRepository _repo;
        private readonly IHttpClientFactory _httpClientFactory;

        public AuthController(IConfiguration config, IHttpClientFactory httpClientFactory)
        {
            _config = config;
            _repo = new SqlDataRepository(config);
            _httpClientFactory = httpClientFactory;
        }

        // ── POST /api/auth/google ─────────────────────────────────────────────
        /// <summary>
        /// Verifies a Google id_token from the frontend, upserts the user
        /// into dbo.AppUsers, and returns a signed JWT.
        /// </summary>
        [HttpPost("google")]
        public async Task<IActionResult> GoogleSignIn([FromBody] GoogleSignInDto dto)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(dto?.IdToken))
                {
                    FileLogger.LogWarn("[AuthController.GoogleSignIn] Empty id_token received.");
                    return BadRequest(new { error = "id_token is required" });
                }

                // Verify the Google token with Google's tokeninfo endpoint
                GoogleTokenPayload? payload = await VerifyGoogleTokenAsync(dto.IdToken);
                if (payload == null)
                {
                    FileLogger.LogWarn("[AuthController.GoogleSignIn] Google token verification failed.");
                    return Unauthorized(new { error = "Invalid or expired Google token." });
                }

                // Check if the Google client ID matches what we configured
                string configuredClientId = _config["Google:ClientId"] ?? "";
                if (!string.IsNullOrEmpty(configuredClientId) && payload.Aud != configuredClientId)
                {
                    FileLogger.LogWarn($"[AuthController.GoogleSignIn] Audience mismatch: got={payload.Aud}, expected={configuredClientId}");
                    return Unauthorized(new { error = "Token audience mismatch." });
                }

                string seedSuperAdminEmail = _config["SuperAdmin:SeedEmail"] ?? "";
                bool isSeedSuperAdmin = !string.IsNullOrEmpty(seedSuperAdminEmail) &&
                    string.Equals(payload.Email.Trim(), seedSuperAdminEmail.Trim(), StringComparison.OrdinalIgnoreCase);

                // Upsert into dbo.AppUsers
                var user = await _repo.UpsertAppUserAsync(new AppUser
                {
                    GoogleId = payload.Sub,
                    Email = payload.Email,
                    Name = payload.Name,
                    AvatarUrl = payload.Picture,
                    Role = isSeedSuperAdmin ? "SuperAdmin" : "Fan"
                });

                if (user == null)
                {
                    FileLogger.LogWarn("[AuthController.GoogleSignIn] UpsertAppUser returned null.");
                    return StatusCode(500, new { error = "Failed to register user." });
                }

                if (isSeedSuperAdmin && user.Role != "SuperAdmin")
                {
                    await _repo.UpdateAppUserRoleAsync(user.UserId, "SuperAdmin");
                    user.Role = "SuperAdmin";
                }

                string token = GenerateJwt(user);
                FileLogger.Log($"[AuthController.GoogleSignIn] User logged in via Google: {user.Email} Role={user.Role}");

                return Ok(new AuthResponseDto { Token = token, User = user });
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[AuthController.GoogleSignIn]", ex);
                return StatusCode(500, new { error = "Internal error during Google sign-in." });
            }
        }

        // ── POST /api/auth/register ───────────────────────────────────────────
        /// <summary>Register with email + password. Role defaults to 'Fan'.</summary>
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] EmailRegisterDto dto)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(dto?.Email) || string.IsNullOrWhiteSpace(dto?.Password) || string.IsNullOrWhiteSpace(dto?.Name))
                    return BadRequest(new { error = "Name, email and password are required." });

                if (dto.Password.Length < 8)
                    return BadRequest(new { error = "Password must be at least 8 characters." });

                if (!dto.Email.Contains('@'))
                    return BadRequest(new { error = "Invalid email format." });

                // Check if email already exists
                var existing = await _repo.GetAppUserByEmailAsync(dto.Email.Trim().ToLower());
                if (existing != null)
                    return Conflict(new { error = "An account with this email already exists." });

                string passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
                string seedSuperAdminEmail = _config["SuperAdmin:SeedEmail"] ?? "";

                var user = await _repo.UpsertAppUserAsync(new AppUser
                {
                    Email = dto.Email.Trim().ToLower(),
                    Name = dto.Name.Trim(),
                    PasswordHash = passwordHash,
                    // First registered user matching seed email becomes SuperAdmin
                    Role = dto.Email.Trim().ToLower() == seedSuperAdminEmail.ToLower() ? "SuperAdmin" : "Fan"
                });

                if (user == null)
                    return StatusCode(500, new { error = "Failed to register user." });

                string token = GenerateJwt(user);
                FileLogger.Log($"[AuthController.Register] New user registered: {user.Email} Role={user.Role}");
                return Ok(new AuthResponseDto { Token = token, User = user });
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[AuthController.Register]", ex);
                return StatusCode(500, new { error = "Internal error during registration." });
            }
        }

        // ── POST /api/auth/login ──────────────────────────────────────────────
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] EmailLoginDto dto)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(dto?.Email) || string.IsNullOrWhiteSpace(dto?.Password))
                    return BadRequest(new { error = "Email and password are required." });

                var user = await _repo.GetAppUserByEmailAsync(dto.Email.Trim().ToLower());
                if (user == null || string.IsNullOrEmpty(user.PasswordHash))
                    return Unauthorized(new { error = "Invalid email or password." });

                bool valid = BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash);
                if (!valid)
                {
                    FileLogger.LogWarn($"[AuthController.Login] Failed password attempt for {dto.Email}");
                    return Unauthorized(new { error = "Invalid email or password." });
                }

                // Update last login
                await _repo.UpdateAppUserLastLoginAsync(user.UserId);

                string token = GenerateJwt(user);
                FileLogger.Log($"[AuthController.Login] User logged in: {user.Email} Role={user.Role}");
                return Ok(new AuthResponseDto { Token = token, User = user });
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[AuthController.Login]", ex);
                return StatusCode(500, new { error = "Internal error during login." });
            }
        }

        // ── GET /api/auth/me ──────────────────────────────────────────────────
        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> Me()
        {
            try
            {
                int userId = GetUserIdFromClaims();
                if (userId <= 0) return Unauthorized(new { error = "Invalid token." });

                var user = await _repo.GetAppUserByIdAsync(userId);
                if (user == null) return NotFound(new { error = "User not found." });

                return Ok(user);
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[AuthController.Me]", ex);
                return StatusCode(500, new { error = "Internal error." });
            }
        }

        // ── GET /api/auth/users  (SuperAdmin only) ────────────────────────────
        [HttpGet("users")]
        [Authorize]
        public async Task<IActionResult> GetAllUsers()
        {
            try
            {
                if (!IsSuperAdmin()) return Forbid();
                var users = await _repo.GetAllAppUsersAsync();
                return Ok(users);
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[AuthController.GetAllUsers]", ex);
                return StatusCode(500, new { error = "Internal error." });
            }
        }

        // ── PATCH /api/auth/users/{userId}/role  (SuperAdmin only) ───────────
        [HttpPatch("users/{userId}/role")]
        [Authorize]
        public async Task<IActionResult> AssignRole(int userId, [FromBody] AssignRoleDto dto)
        {
            try
            {
                if (!IsSuperAdmin()) return Forbid();

                var validRoles = new[] { "Fan", "Scorer", "Umpire", "Admin", "SuperAdmin" };
                if (!validRoles.Contains(dto.NewRole))
                    return BadRequest(new { error = $"Invalid role. Valid roles: {string.Join(", ", validRoles)}" });

                bool ok = await _repo.UpdateAppUserRoleAsync(userId, dto.NewRole);
                if (!ok) return NotFound(new { error = "User not found." });

                int myId = GetUserIdFromClaims();
                FileLogger.Log($"[AuthController.AssignRole] SuperAdmin UserId={myId} set UserId={userId} role to '{dto.NewRole}'");
                return Ok(new { success = true, userId, newRole = dto.NewRole });
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[AuthController.AssignRole]", ex);
                return StatusCode(500, new { error = "Internal error." });
            }
        }

        // ── Helpers ───────────────────────────────────────────────────────────

        private string GenerateJwt(AppUser user)
        {
            string secret = _config["Jwt:Secret"] ?? "CricPulse_DefaultSecret_ChangeInProd_2026";
            string issuer = _config["Jwt:Issuer"] ?? "CricPulseApi";
            int expiryDays = int.TryParse(_config["Jwt:ExpiryDays"], out int d) ? d : 30;

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new(JwtRegisteredClaimNames.Sub, user.UserId.ToString()),
                new(JwtRegisteredClaimNames.Email, user.Email),
                new("name", user.Name),
                new("role", user.Role),
                new("avatar", user.AvatarUrl ?? ""),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: issuer,
                claims: claims,
                expires: DateTime.UtcNow.AddDays(expiryDays),
                signingCredentials: creds);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private int GetUserIdFromClaims()
        {
            var sub = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                   ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(sub, out int id) ? id : 0;
        }

        private bool IsSuperAdmin()
        {
            string? role = User.FindFirst("role")?.Value ?? User.FindFirst(ClaimTypes.Role)?.Value;
            return role == "SuperAdmin";
        }

        private async Task<GoogleTokenPayload?> VerifyGoogleTokenAsync(string idToken)
        {
            try
            {
                // Use Google's tokeninfo endpoint to validate
                var client = _httpClientFactory.CreateClient();
                var response = await client.GetAsync($"https://oauth2.googleapis.com/tokeninfo?id_token={idToken}");
                if (!response.IsSuccessStatusCode) return null;

                var json = await response.Content.ReadAsStringAsync();
                var payload = JsonSerializer.Deserialize<GoogleTokenPayload>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                return payload;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[AuthController.VerifyGoogleTokenAsync]", ex);
                return null;
            }
        }
    }

    // ─── DTOs ─────────────────────────────────────────────────────────────────

    public class GoogleSignInDto
    {
        public string IdToken { get; set; } = string.Empty;
    }

    public class EmailRegisterDto
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class EmailLoginDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class GoogleTokenPayload
    {
        public string Sub { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Picture { get; set; } = string.Empty;
        public string Aud { get; set; } = string.Empty;
        public string Iss { get; set; } = string.Empty;
    }
}

