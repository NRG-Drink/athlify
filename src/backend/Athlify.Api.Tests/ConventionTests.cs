using Athlify.Model.Common;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text.RegularExpressions;

namespace Athlify.Api.Tests;

/// <summary>The code conventions of AGENTS.md and CODE-STRUCTURE.md, checked on the compiled types and the source files.</summary>
[Category("#Internal")]
[Category("Platform")]
public sealed partial class ConventionTests
{
    /// <summary>The projects whose source files follow the conventions.</summary>
    private static readonly string[] SourceProjects =
        ["Athlify.Api", "Athlify.Model", "Athlify.Seed", "Athlify.AppHost", "Athlify.Api.Tests", "Athlify.Seed.Tests"];

    /// <summary>EF Core generates the migrations.</summary>
    private const string MigrationsNamespace = "Athlify.Model.Database.Migrations";

    private static readonly Assembly[] Assemblies = [typeof(Program).Assembly, typeof(Entity).Assembly];

    private static readonly string[] TestProjects = ["Athlify.Api.Tests", "Athlify.Seed.Tests"];

    /// <summary>What a test needs: all in memory, machine resources, or containers and outside services. The <c>#</c> marks them as tags next to the area.</summary>
    private static readonly string[] ResourceCategories = ["#Unit", "#Internal", "#External"];

    /// <summary>Area category of the test folders and root test classes that are not <c>Domain</c>.</summary>
    private static readonly Dictionary<string, string> SpecialAreas = new()
    {
        ["Athlify.Seed.Tests"] = "Seed",
        ["Athlify.Api.Tests/Auth"] = "Auth",
        ["Athlify.Api.Tests/Users"] = "Auth",
        ["Athlify.Api.Tests/OwnershipTests.cs"] = "Auth",
        ["Athlify.Api.Tests/DomainOwnershipTests.cs"] = "Auth",
        ["Athlify.Api.Tests/NodeLookupTests.cs"] = "Auth",
        ["Athlify.Api.Tests/Wahoo"] = "Wahoo",
        ["Athlify.Api.Tests/Hosting"] = "Platform",
        ["Athlify.Api.Tests/Database"] = "Platform",
        ["Athlify.Api.Tests/Infrastructure"] = "Platform",
        ["Athlify.Api.Tests/ConventionTests.cs"] = "Platform",
        ["Athlify.Api.Tests/ArchitectureTests.cs"] = "Platform",
    };

    [Test]
    public async Task ConcreteClassesAreSealed()
    {
        var offenders = OwnTypes()
            .Where(type => type.IsClass && !type.IsAbstract && !type.IsSealed && !HasSubclass(type) && type != typeof(Program))
            .Select(Name);

        await Assert.That(offenders).IsEmpty();
    }

    [Test]
    public async Task StaticClassesOnlyHoldExtensionsOrHotChocolateTypes()
    {
        var offenders = OwnTypes()
            .Where(type => type.IsAbstract && type.IsSealed && !type.IsInterface)
            .Where(type => !type.IsDefined(typeof(ExtensionAttribute), false) && !IsHotChocolateType(type))
            .Select(Name);

        await Assert.That(offenders).IsEmpty();
    }

    [Test]
    public async Task AsyncMethodsEndWithAsync()
    {
        var offenders = OwnTypes()
            .Where(type => !IsGraphQLResolverClass(type))
            .SelectMany(type => type.GetMethods(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly))
            .Where(method => IsAwaitable(method.ReturnType) && !method.IsSpecialName && !IsGenerated(method))
            .Where(method => !method.Name.EndsWith("Async", StringComparison.Ordinal))
            .Select(method => $"{Name(method.DeclaringType!)}.{method.Name}");

        await Assert.That(offenders).IsEmpty();
    }

    [Test]
    public async Task EachFileHoldsOneTypeNamedLikeTheFile()
    {
        var offenders = new List<string>();
        foreach (var file in SourceFiles())
        {
            var names = TypeDeclaration().Matches(File.ReadAllText(file)).Select(match => match.Groups[1].Value).Distinct().ToList();
            var fileName = Path.GetFileNameWithoutExtension(file).Split('.')[0];
            if (names.Count > 1 || (names.Count == 1 && names[0] != fileName && names[0] != nameof(Program)))
            {
                offenders.Add($"{Relative(file)}: {string.Join(", ", names)}");
            }
        }

        await Assert.That(offenders).IsEmpty();
    }

    [Test]
    public async Task NamespacesFollowTheFolders()
    {
        var offenders = new List<string>();
        foreach (var file in SourceFiles())
        {
            var match = FileScopedNamespace().Match(File.ReadAllText(file));
            var expected = Path.GetDirectoryName(Relative(file))!.Replace(Path.DirectorySeparatorChar, '.');
            if (match.Success && match.Groups[1].Value != expected)
            {
                offenders.Add($"{Relative(file)}: {match.Groups[1].Value}");
            }
        }

        await Assert.That(offenders).IsEmpty();
    }

    [Test]
    public async Task EachTestClassHasOneResourceAndOneAreaCategory()
    {
        var offenders = SourceFiles()
            .Select(file => (Path: Relative(file).Replace(Path.DirectorySeparatorChar, '/'), Text: File.ReadAllText(file)))
            .Where(file => TestProjects.Any(project => file.Path.StartsWith(project + "/", StringComparison.Ordinal))
                && file.Text.Contains("[Test]", StringComparison.Ordinal))
            .Select(file => (file.Path, Categories: CategoryAttribute().Matches(file.Text).Select(match => match.Groups[1].Value).ToList()))
            .Where(file => file.Categories.Count != 2
                || file.Categories.Count(ResourceCategories.Contains) != 1
                || !file.Categories.Contains(ExpectedArea(file.Path)))
            .Select(file => $"{file.Path}: [{string.Join(", ", file.Categories)}], area {ExpectedArea(file.Path)}");

        await Assert.That(offenders).IsEmpty();
    }

    [Test]
    public async Task TheSourceFilesAreFound() => await Assert.That(SourceFiles().Count).IsGreaterThan(300);

    private static IEnumerable<Type> OwnTypes()
        => Assemblies
            .SelectMany(assembly => assembly.GetTypes())
            .Where(type => type.Namespace?.StartsWith("Athlify.", StringComparison.Ordinal) == true)
            .Where(type => !IsGenerated(type) && !type.Name.StartsWith('<'))
            .Where(type => type.Namespace != MigrationsNamespace);

    private static bool IsGenerated(MemberInfo member)
        => member.IsDefined(typeof(CompilerGeneratedAttribute), false)
            || member.IsDefined(typeof(System.CodeDom.Compiler.GeneratedCodeAttribute), false)
            || member.Name.Contains('<');

    private static bool HasSubclass(Type type)
        => Assemblies.SelectMany(assembly => assembly.GetTypes()).Any(other => other.BaseType == type);

    private static bool IsHotChocolateType(Type type)
        => type.GetCustomAttributes(false).Any(attribute => attribute.GetType().Namespace?.StartsWith("HotChocolate", StringComparison.Ordinal) == true);

    /// <summary>Resolvers are named after their GraphQL field; Hot Chocolate generates their nested <c>__Resolvers</c> class.</summary>
    private static bool IsGraphQLResolverClass(Type type)
        => IsHotChocolateType(type) || (type.DeclaringType is { } owner && IsHotChocolateType(owner));

    private static bool IsAwaitable(Type type)
        => type == typeof(Task) || type == typeof(ValueTask)
            || (type.IsGenericType && (type.GetGenericTypeDefinition() == typeof(Task<>) || type.GetGenericTypeDefinition() == typeof(ValueTask<>)));

    private static string Name(Type type) => type.FullName ?? type.Name;

    private static string ExpectedArea(string path)
        => SpecialAreas.FirstOrDefault(area => path == area.Key || path.StartsWith(area.Key + "/", StringComparison.Ordinal)).Value
            ?? (path.Count(character => character == '/') == 1 ? "missing from SpecialAreas" : "Domain");

    private static List<string> SourceFiles()
        => [.. SourceProjects
            .SelectMany(project => Directory.EnumerateFiles(Path.Combine(BackendRoot, project), "*.cs", SearchOption.AllDirectories))
            .Where(file => !Relative(file).Split(Path.DirectorySeparatorChar).Any(part => part is "bin" or "obj" or "Migrations"))];

    private static string Relative(string file) => Path.GetRelativePath(BackendRoot, file);

    private static readonly string BackendRoot = FindBackendRoot();

    private static string FindBackendRoot()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "Athlify.slnx")))
        {
            directory = directory.Parent;
        }

        return directory?.FullName ?? throw new InvalidOperationException("Athlify.slnx was not found above the test output.");
    }

    /// <summary>A type declared at the start of a line, so at the top level of a file-scoped namespace.</summary>
    [GeneratedRegex(@"^(?:\[[^\]]*\]\s*)*(?:(?:public|internal|file|sealed|static|abstract|partial|readonly|ref|unsafe|new)\s+)*(?:record\s+(?:class|struct)\s+|class\s+|record\s+|struct\s+|interface\s+|enum\s+)(\w+)", RegexOptions.Multiline)]
    private static partial Regex TypeDeclaration();

    [GeneratedRegex(@"^namespace ([\w.]+);", RegexOptions.Multiline)]
    private static partial Regex FileScopedNamespace();

    [GeneratedRegex(@"^\[Category\(""(#?\w+)""\)\]", RegexOptions.Multiline)]
    private static partial Regex CategoryAttribute();
}
