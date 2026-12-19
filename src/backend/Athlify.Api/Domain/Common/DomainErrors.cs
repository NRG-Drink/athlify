using Athlify.Model.Common;

namespace Athlify.Api.Domain.Common;

/// <summary>Error codes returned in <c>errors[].extensions.code</c>.</summary>
public static class DomainErrors
{
    public const string ValidationCode = DomainException.ValidationCode;
    public const string NotAuthenticatedCode = DomainException.NotAuthenticatedCode;
    public const string CurrentPasswordIncorrectCode = "CURRENT_PASSWORD_INCORRECT";
    public const string ForbiddenCode = "FORBIDDEN";
    public const string UsernameTakenCode = "USERNAME_TAKEN";
    public const string LastAdminCode = "LAST_ADMIN";
    public const string CannotChangeOwnRoleCode = "CANNOT_CHANGE_OWN_ROLE";
    public const string CannotDeleteSelfCode = "CANNOT_DELETE_SELF";
    public const string WahooNotConfiguredCode = "WAHOO_NOT_CONFIGURED";
    public const string WahooNotConnectedCode = "WAHOO_NOT_CONNECTED";
    public const string WahooStateInvalidCode = "WAHOO_STATE_INVALID";
    public const string WahooScopeMissingCode = "WAHOO_SCOPE_MISSING";
    public const string WahooAccountAlreadyLinkedCode = "WAHOO_ACCOUNT_ALREADY_LINKED";
    public const string WahooCredentialsMissingCode = "WAHOO_CREDENTIALS_MISSING";
    public const string WahooCredentialsRejectedCode = "WAHOO_CREDENTIALS_REJECTED";
    public const string WahooAlreadyConnectedCode = "WAHOO_ALREADY_CONNECTED";
    public const string WahooRateLimitedCode = "WAHOO_RATE_LIMITED";
    public const string WahooUnavailableCode = "WAHOO_UNAVAILABLE";
    public const string WahooAuthorizationRevokedCode = "WAHOO_AUTHORIZATION_REVOKED";
    public const string WahooSyncConflictCode = "WAHOO_SYNC_CONFLICT";

    public static GraphQLException Validation(string message)
        => new(ErrorBuilder.New().SetMessage(message).SetCode(ValidationCode).Build());

    public static GraphQLException CurrentPasswordIncorrect()
        => WithField("The current password is incorrect.", CurrentPasswordIncorrectCode, "currentPassword");

    public static GraphQLException Forbidden()
        => new(ErrorBuilder.New().SetMessage("Only administrators may do this.").SetCode(ForbiddenCode).Build());

    public static GraphQLException UsernameTaken()
        => WithField("This username is already taken.", UsernameTakenCode, "username");

    public static GraphQLException LastAdmin()
        => WithField("At least one administrator must remain.", LastAdminCode, "role");

    public static GraphQLException CannotChangeOwnRole()
        => WithField("You cannot change your own role.", CannotChangeOwnRoleCode, "role");

    public static GraphQLException CannotDeleteSelf()
        => new(ErrorBuilder.New()
            .SetMessage("You cannot delete your own account.")
            .SetCode(CannotDeleteSelfCode)
            .Build());

    public static GraphQLException NotAuthenticated()
        => new(ErrorBuilder.New().SetMessage("No user is signed in.").SetCode(NotAuthenticatedCode).Build());

    public static GraphQLException Wahoo(string code)
        => new(ErrorBuilder.New().SetMessage("The Wahoo connection failed.").SetCode(code).Build());

    private static GraphQLException WithField(string message, string code, string field)
        => new(ErrorBuilder.New().SetMessage(message).SetCode(code).SetExtension("field", field).Build());
}

/// <summary>Collects validation messages so that a client sees every problem of an input at once.</summary>
public sealed class ValidationErrors
{
    /// <summary>Rule of a text that is longer than its limit; the limit is sent as <c>maxLength</c>.</summary>
    public const string TooLongRule = "TOO_LONG";

    private readonly List<IError> _errors = [];

    public void Add(string message)
        => _errors.Add(ErrorBuilder.New().SetMessage(message).SetCode(DomainErrors.ValidationCode).Build());

    public void Add(string message, string field, string? rule = null, params (string Name, object Value)[] extensions)
    {
        var error = ErrorBuilder.New()
            .SetMessage(message)
            .SetCode(DomainErrors.ValidationCode)
            .SetExtension("field", field);
        if (rule is not null)
        {
            error.SetExtension("rule", rule);
        }

        foreach (var (name, value) in extensions)
        {
            error.SetExtension(name, value);
        }

        _errors.Add(error.Build());
    }

    public void AddIf(bool condition, string message)
    {
        if (condition)
        {
            Add(message);
        }
    }

    public void AddIf(bool condition, string message, string field, string rule)
    {
        if (condition)
        {
            Add(message, field, rule);
        }
    }

    public void Text(string? value, string field, int maxLength, bool required)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            if (required)
            {
                Add($"{field} is required.", field);
            }
        }
        else if (value.Length > maxLength)
        {
            Add($"{field} must not be longer than {maxLength} characters.", field, TooLongRule, ("maxLength", maxLength));
        }
    }

    public GraphQLException ToException() => new(_errors);

    public void ThrowIfAny()
    {
        if (_errors.Count > 0)
        {
            throw ToException();
        }
    }
}

public static class UtcDateTime
{
    /// <summary>How many days after now (UTC) an activity date or a last service date may lie.</summary>
    public const int FutureToleranceDays = 1;

    public static DateTime Normalize(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
    };

    public static DateTime? Normalize(DateTime? value) => value is null ? null : Normalize(value.Value);
}

/// <summary>Trims optional text and maps blank input to <c>null</c>.</summary>
public static class Text
{
    public static string? OrNull(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
