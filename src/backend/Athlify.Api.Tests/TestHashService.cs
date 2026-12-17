using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Athlify.Model.Users;

namespace Athlify.Api.Tests;

/// <summary>The production hash service with its work factor, for tests that have no service provider.</summary>
public sealed class TestHashService() : HashService(new PasswordHasher<User>(
    Options.Create(new PasswordHasherOptions { IterationCount = PasswordIterationCount })));
