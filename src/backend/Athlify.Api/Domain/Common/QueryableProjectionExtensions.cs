using Athlify.Model.Common;
using GreenDonut.Data;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Common;

public static class QueryableProjectionExtensions
{
    public static Task<T?> FirstProjectedOrDefaultAsync<T>(
        this IQueryable<T> source,
        int id,
        QueryContext<T> query,
        CancellationToken cancellationToken)
        where T : Entity
        => source
            .Where(e => e.Id == id)
            .With(query, sort => sort)
            .FirstOrDefaultAsync(cancellationToken);
}
