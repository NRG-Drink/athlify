using System.Diagnostics;

namespace Athlify.AppHost;

/// <summary>
/// Makes the ASP.NET dev certificate available to the Vite dev server as PEM files and trusts it on this machine.
/// </summary>
public sealed class FrontendDevCertificate(string directory)
{
    public string CertificatePath { get; } = Path.Combine(directory, "dev.pem");

    public string KeyPath { get; } = Path.Combine(directory, "dev.key");

    /// <summary>True when both PEM files exist after the export; false when the dotnet CLI could not create them.</summary>
    public bool EnsureExported()
    {
        if (File.Exists(CertificatePath) && File.Exists(KeyPath))
        {
            return true;
        }

        Directory.CreateDirectory(directory);
        if (RunDevCerts("https", "--check", "--trust") != 0)
        {
            RunDevCerts("https", "--trust");
        }

        RunDevCerts("https", "--export-path", CertificatePath, "--format", "Pem", "--no-password");
        return File.Exists(CertificatePath) && File.Exists(KeyPath);
    }

    private static int RunDevCerts(params string[] arguments)
    {
        var startInfo = new ProcessStartInfo("dotnet") { UseShellExecute = false };
        startInfo.ArgumentList.Add("dev-certs");
        arguments.ToList().ForEach(startInfo.ArgumentList.Add);
        using var process = Process.Start(startInfo);
        process?.WaitForExit();
        return process?.ExitCode ?? -1;
    }
}
