namespace Athlify.Api.Domain.Users;

public sealed record PasswordChangeInput(string CurrentPassword, string NewPassword);
