using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

/// <summary>Changes to the signed-in user; omitted fields stay unchanged.</summary>
public sealed record UpdateMeInput(
    string? FirstName,
    string? LastName,
    Language? Language,
    List<string>? BodyStatsChartMetrics,
    PasswordChangeInput? PasswordChange);
