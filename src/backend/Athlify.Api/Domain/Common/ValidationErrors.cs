namespace Athlify.Api.Domain.Common;

/// <summary>Collects validation messages so that a client sees every problem of an input at once.</summary>
public sealed class ValidationErrors
{
    /// <summary>Rule of a text that is longer than its limit; the limit is sent as <c>maxLength</c>.</summary>
    public const string TooLongRule = "TOO_LONG";

    private readonly List<IError> _errors = [];

    public void Add(string message)
        => _errors.Add(ErrorBuilder.New().SetMessage(message).SetCode(DomainGraphQLException.ValidationCode).Build());

    public void Add(string message, string field, string? rule = null, params (string Name, object Value)[] extensions)
    {
        var error = ErrorBuilder.New()
            .SetMessage(message)
            .SetCode(DomainGraphQLException.ValidationCode)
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
