using Athlify.Api.Domain.Common;
using Athlify.Model.Users;

namespace Athlify.Api.Tests.Common;

[Category("#Unit")]
[Category("Domain")]
public class EnumExtensionsTests
{
    [Test]
    public async Task ToStringReturnsEnumName()
    {
        await Assert.That(UserRole.User.ToName()).IsEqualTo("User");
        await Assert.That(UserRole.Admin.ToName()).IsEqualTo("Admin");
    }

    [Test]
    public async Task ParseAcceptsEnumNamesCaseInsensitively()
    {
        await Assert.That("User".ToEnum<UserRole>()).IsEqualTo(UserRole.User);
        await Assert.That("admin".ToEnum<UserRole>()).IsEqualTo(UserRole.Admin);
    }

    [Test]
    public async Task ParseRejectsUnknownValues()
    {
        var exception = await CaptureExceptionAsync(() => "Owner".ToEnum<UserRole>());

        await Assert.That(exception).IsTypeOf<ArgumentException>();
        await Assert.That(exception.Message).Contains("Unknown UserRole value");
    }

    [Test]
    public async Task TryParseReturnsParsedValue()
    {
        var success = "ADMIN".TryParseEnum<UserRole>(out var role);

        await Assert.That(success).IsTrue();
        await Assert.That(role).IsEqualTo(UserRole.Admin);
    }

    [Test]
    public async Task TryParseRejectsUnknownOrNullValues()
    {
        var unknown = "Owner".TryParseEnum<UserRole>(out var unknownRole);
        var nullValue = ((string?)null).TryParseEnum<UserRole>(out var nullRole);

        await Assert.That(unknown).IsFalse();
        await Assert.That(unknownRole).IsEqualTo(default);
        await Assert.That(nullValue).IsFalse();
        await Assert.That(nullRole).IsEqualTo(default);
    }

    private static async Task<Exception> CaptureExceptionAsync(Action action)
    {
        try
        {
            action();
        }
        catch (Exception exception)
        {
            return exception;
        }

        throw new InvalidOperationException("Expected an exception.");
    }
}
