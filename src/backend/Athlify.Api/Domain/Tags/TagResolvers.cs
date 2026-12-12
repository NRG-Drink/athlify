using Athlify.Api.Domain.Common;
using GreenDonut.Data;
using HotChocolate.Types.Pagination;
using HotChocolate.Types.Relay;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;
using Athlify.Model.Tags;

namespace Athlify.Api.Domain.Tags;

[QueryType]
public sealed partial class TagQuery
{
    private static readonly Func<SortDefinition<Tag>, SortDefinition<Tag>> DefaultOrder =
        sort => sort.AddAscending(t => t.NormalizedName).AddAscending(t => t.Id);

    [UseFiltering]
    [UseSorting]
    public async Task<PageConnection<Tag>> GetTags(
        PagingArguments pagingArgs,
        QueryContext<Tag> query,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.Tags
            .With(query.Include(t => t.Id), DefaultOrder)
            .ToPageAsync(pagingArgs, cancellationToken);
        return new PageConnection<Tag>(page);
    }
}

[MutationType]
public sealed partial class TagMutation(TagValidation tagValidation, UserLists userLists)
{
    public async Task<Tag> CreateTag(
        TagInput tag,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        tagValidation.ThrowIfInvalid(tag);
        await userLists.ThrowIfNameTakenAsync(db.Tags, tag.Name, null, cancellationToken);

        var created = new Tag { Color = tag.Color };
        created.Rename(tag.Name);
        db.Tags.Add(created);
        await userLists.SaveAsync(db, cancellationToken);
        return created;
    }

    public async Task<Tag?> UpdateTag(
        [ID<Tag>] int id,
        TagInput tag,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.Tags.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        tagValidation.ThrowIfInvalid(tag);
        await userLists.ThrowIfNameTakenAsync(db.Tags, tag.Name, id, cancellationToken);
        existing.Rename(tag.Name);
        existing.Color = tag.Color;
        await userLists.SaveAsync(db, cancellationToken);
        return existing;
    }

    [ID<Tag>]
    public async Task<int?> DeleteTag(
        [ID<Tag>] int id,
        AthlifyDbContext db,
        CancellationToken cancellationToken)
    {
        var existing = await db.Tags
            .IgnoreQueryFilters([AthlifyDbContext.NotDeletedFilter, AthlifyDbContext.NotMergeMemberFilter])
            .Include(t => t.Activities)
            .Include(t => t.Bikes)
            .Include(t => t.Gadgets)
            .Include(t => t.Events)
            .FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
        if (existing is null)
        {
            return null;
        }

        existing.Activities.Clear();
        existing.Bikes.Clear();
        existing.Gadgets.Clear();
        existing.Events.Clear();
        db.Tags.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return id;
    }

}

public sealed class TagNode
{
    public async Task<Tag?> GetAsync([ID<Tag>] int id, AthlifyDbContext db, CancellationToken cancellationToken) =>
        await db.Tags.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
}
