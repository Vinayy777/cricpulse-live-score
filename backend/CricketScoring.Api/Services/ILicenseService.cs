using System.Threading.Tasks;
using CricketScoring.Api.Models;

namespace CricketScoring.Api.Services
{
    public interface ILicenseService
    {
        Task<LicenseStatusDto> GetLicenseStatusAsync();
        Task<LicenseStatusDto> ActivateLicenseAsync(string encryptedLicenseKey);
        Task<string> GenerateLicenseTokenAsync(GenerateLicenseDto dto);
        bool IsSystemOperational();
    }
}
