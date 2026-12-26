namespace Athlify.Api.Domain.Images;

/// <summary>One bicycle, gadget or user by its database id.</summary>
public sealed record ImageOwner(ImageOwnerKind Kind, int Id);
