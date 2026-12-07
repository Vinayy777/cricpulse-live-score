using System;

namespace CricketScoring.Api.Models
{
    public class LicensePayload
    {
        public string LicenseId { get; set; } = string.Empty;
        public string ClientName { get; set; } = string.Empty;
        public string ClientEmail { get; set; } = string.Empty;
        public string PlanType { get; set; } = "Commercial Turf Pro";
        public DateTime IssuedAt { get; set; }
        public DateTime ExpiresAt { get; set; }
        public int MaxMatches { get; set; } = -1; // -1 = Unlimited
        public string Issuer { get; set; } = "CricPulse Developer Licensing";
        public string Signature { get; set; } = string.Empty;
    }

    public class LicenseStatusDto
    {
        public bool IsLicensed { get; set; }
        public bool IsExpired { get; set; }
        public bool IsValid => IsLicensed && !IsExpired;
        public string Status => IsLicensed && !IsExpired ? "ACTIVE" : "EXPIRED";
        public string Message => StatusMessage;
        public string? OrganizationName => ClientName;
        public string? LicensedTo => ClientEmail;
        public string? Plan => PlanType;
        public string? ClientName { get; set; }
        public string? ClientEmail { get; set; }
        public string? LicenseId { get; set; }
        public string? PlanType { get; set; }
        public DateTime? IssuedAt { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public int DaysRemaining { get; set; }
        public string StatusMessage { get; set; } = string.Empty;
        public int MaxMatches { get; set; } = -1;
        public int MatchesPlayed { get; set; } = 0;
        public string[] Features { get; set; } = new[] { "LIVE_SCORING", "BOX_CRICKET_CUSTOM_SQUADS", "LAST_MAN_STANDING", "TOURNAMENTS", "ANALYTICS" };
    }

    public class ActivateLicenseDto
    {
        public string EncryptedLicenseKey { get; set; } = string.Empty;
        public string? LicenseKey { get; set; }
    }

    public class GenerateLicenseDto
    {
        public string DeveloperMasterKey { get; set; } = string.Empty;
        public string ClientName { get; set; } = string.Empty;
        public string? ClientEmail { get; set; }
        public string PlanType { get; set; } = "Commercial Turf Pro";
        public int DurationDays { get; set; } = 365;
        public int MaxMatches { get; set; } = -1;
    }
}
