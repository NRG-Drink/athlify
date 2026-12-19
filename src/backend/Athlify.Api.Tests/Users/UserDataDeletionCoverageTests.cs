using Athlify.Api.Domain.Users;
using Athlify.Model.Common;

namespace Athlify.Api.Tests.Users;

[Category("#Unit")]
[Category("Auth")]
public class UserDataDeletionCoverageTests
{
    [Test]
    public async Task EveryOwnedEntityIsRemovedWithItsUser()
    {
        var modelOwned = typeof(IOwned).Assembly.GetTypes()
            .Where(t => !t.IsAbstract && typeof(IOwned).IsAssignableFrom(t))
            .ToHashSet();
        var listed = UserDataDeletion.OwnedEntityTypes.ToHashSet();

        await Assert.That(listed).IsEquivalentTo(modelOwned);
    }
}
