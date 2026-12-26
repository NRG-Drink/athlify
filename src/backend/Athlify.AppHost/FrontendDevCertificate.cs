using System.Diagnostics;

namespace Athlify.AppHost;

/// <summary>Exports and trusts the ASP.NET dev certificate for Vite.</summary>
public sealed class FrontendDevCertificate(string directory)
{
    public string CertificatePath { get; } = Path.Combine(directory, "dev.pem");

    public string KeyPath { get; } = Path.Combine(directory, "dev.key");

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
