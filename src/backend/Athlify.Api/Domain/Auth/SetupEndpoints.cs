using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Mvc;

namespace Athlify.Api.Domain.Auth;

/// <summary>The anonymous first-run setup endpoints.</summary>
public sealed class SetupEndpoints
{
    public const string AlreadyCompleteCode = "SETUP_ALREADY_COMPLETE";
    public const string TokenInvalidCode = "SETUP_TOKEN_INVALID";
    public const string TooManyAttemptsCode = "TOO_MANY_ATTEMPTS";

    public async Task<IResult> GetStatusAsync(
        HttpContext httpContext,
        [FromServices] SetupState setupState,
        [FromServices] AthlifyDbContext db)
    {
        httpContext.Response.Headers.CacheControl = "no-store";
        var initialized = await setupState.IsInitializedAsync(db, httpContext.RequestAborted);
        return Results.Ok(new SetupStatusResponse(initialized));
    }

    public async Task<IResult> SetupAsync(
        [FromBody] SetupInput input,
        HttpContext httpContext,
        [FromServices] SetupState setupState,
        [FromServices] UserAdminValidation validation,
        [FromServices] FirstAdminCreator creator,
        [FromServices] IpService ipService,
        [FromServices] SignInLimiter limiter,
        [FromServices] AthlifyDbContext db)
    {
        var cancellationToken = httpContext.RequestAborted;
        if (await setupState.IsInitializedAsync(db, cancellationToken))
        {
            return Failure(StatusCodes.Status409Conflict, AlreadyCompleteCode);
        }

        var rateLimitKey = ipService.ToRateLimitKey(httpContext);
        var attempt = limiter.ReserveAttempt(rateLimitKey, username: null);
        if (!attempt.IsAllowed)
        {
            httpContext.Response.Headers.RetryAfter = attempt.RetryAfterHeader;
            return Failure(StatusCodes.Status429TooManyRequests, TooManyAttemptsCode);
        }

        if (!setupState.MatchesToken(input.Token))
        {
            return Failure(StatusCodes.Status403Forbidden, TokenInvalidCode);
        }

        attempt.Succeed();

        if (!TryParseLanguage(input.Language, out var language))
        {
            return Failure(StatusCodes.Status400BadRequest, DomainGraphQLException.ValidationCode, "language");
        }

        var createInput = new CreateUserInput(
            input.Username ?? string.Empty,
            input.FirstName ?? string.Empty,
            input.LastName ?? string.Empty,
            language,
            UserRole.Admin,
            input.Password ?? string.Empty);
        try
        {
            validation.ThrowIfInvalid(createInput);
        }
        catch (GraphQLException exception)
        {
            return Results.Json(
                new SetupErrorResponse(exception.Errors.Select(ToSetupError).ToList()),
                statusCode: StatusCodes.Status400BadRequest);
        }

        var result = await creator.CreateAsync(db, createInput, cancellationToken);
        switch (result)
        {
            case FirstAdminResult.Created:
                setupState.MarkInitialized();
                return Results.StatusCode(StatusCodes.Status201Created);
            case FirstAdminResult.UsernameTaken:
                return Failure(StatusCodes.Status409Conflict, DomainGraphQLException.UsernameTakenCode, "username");
            default:
                setupState.MarkInitialized();
                return Failure(StatusCodes.Status409Conflict, AlreadyCompleteCode);
        }
    }

    private static bool TryParseLanguage(string? value, out Language? language)
    {
        language = null;
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

        var parsed = Enum.TryParse<Language>(value.Trim(), ignoreCase: true, out var result);
        language = parsed ? result : null;
        return parsed;
    }

    private static IResult Failure(int statusCode, string code, string? field = null)
        => Results.Json(new SetupErrorResponse([new SetupError(code, field)]), statusCode: statusCode);

    private static SetupError ToSetupError(IError error)
    {
        var extensions = error.Extensions ?? new Dictionary<string, object?>();
        var field = extensions.TryGetValue("field", out var fieldValue) ? fieldValue as string : null;
        var rule = extensions.TryGetValue("rule", out var ruleValue) ? ruleValue as string : null;
        var values = extensions
            .Where(pair => pair.Key is not ("field" or "rule" or "code"))
            .ToDictionary(pair => pair.Key, pair => pair.Value);
        return new SetupError(rule ?? error.Code ?? DomainGraphQLException.ValidationCode, field, values.Count > 0 ? values : null);
    }
}
