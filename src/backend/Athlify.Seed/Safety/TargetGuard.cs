using Athlify.Seed.Core;

namespace Athlify.Seed.Safety;

/// <summary>Refuses to write to a database that does not look like a local development database unless forced.</summary>
public sealed class TargetGuard
{
    private static readonly string[] LocalHosts = ["localhost", "127.0.0.1", "::1", "[::1]"];

    /// <exception cref="SeedException">When the target is not local or the environment is Production and <paramref name="force"/> is off.</exception>
    public void EnsureWritable(DatabaseTarget target, string? environment, bool force)
    {
        if (force)
        {
            return;
        }

        if (string.Equals(environment, "Production", StringComparison.OrdinalIgnoreCase))
        {
            throw new SeedException("The environment is Production. Pass --force to write sample data anyway.");
        }

        if (!IsLocal(target.Host))
        {
            throw new SeedException(
                $"The host '{target.Host}' is not a local development host. Pass --force if you are sure this is the intended database.");
        }
    }

    private static bool IsLocal(string host) =>
        LocalHosts.Contains(host, StringComparer.OrdinalIgnoreCase)
        || host.EndsWith(".localhost", StringComparison.OrdinalIgnoreCase);
}
