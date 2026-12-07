using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using CricketScoring.Api.Models;
using CricketScoring.Api.Services;

namespace CricketScoring.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class LicenseController : ControllerBase
    {
        private readonly ILicenseService _licenseService;

        public LicenseController(ILicenseService licenseService)
        {
            _licenseService = licenseService;
        }

        [HttpGet("status")]
        public async Task<ActionResult<LicenseStatusDto>> GetStatus()
        {
            var status = await _licenseService.GetLicenseStatusAsync();
            return Ok(status);
        }

        [HttpPost("activate")]
        public async Task<ActionResult<LicenseStatusDto>> Activate([FromBody] ActivateLicenseDto? dto, [FromQuery] string? license)
        {
            try
            {
                string key = dto?.EncryptedLicenseKey ?? license ?? string.Empty;
                if (string.IsNullOrWhiteSpace(key))
                {
                    return BadRequest(new { message = "License key is required in request body or query parameter '?license=...'." });
                }

                var status = await _licenseService.ActivateLicenseAsync(key);
                return Ok(status);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("developer/generate")]
        public async Task<ActionResult<object>> GenerateLicense([FromBody] GenerateLicenseDto dto)
        {
            try
            {
                string token = await _licenseService.GenerateLicenseTokenAsync(dto);
                return Ok(new
                {
                    token,
                    clientName = dto.ClientName,
                    planType = dto.PlanType,
                    durationDays = dto.DurationDays,
                    activationUrlExample = $"?license={token}"
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return StatusCode(403, new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
