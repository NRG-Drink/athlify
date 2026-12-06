using Athlify.Seed.Core;
using Npgsql;

namespace Athlify.Seed.Safety;

/// <summary>The parts of a connection string that are safe to print: never the password.</summary>
public sealed record DatabaseTarget(string Host, int Port, string Database, string Username)
{
    public static DatabaseTarget From(string connectionString)
    {
        NpgsqlConnectionStringBuilder builder;
        try
        {
            builder = new NpgsqlConnectionStringBuilder(connectionString);
        }
        catch (ArgumentException exception)
        {
            throw new SeedException($"The connection string is not valid: {exception.Message}");
        }

        return new DatabaseTarget(builder.Host ?? string.Empty, builder.Port, builder.Database ?? string.Empty, builder.Username ?? string.Empty);
    }

    public override string ToString() => $"{Username}@{Host}:{Port}/{Database}";
}
