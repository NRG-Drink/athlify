namespace Athlify.Api.Domain.Images;

/// <summary>One bicycle or gadget by its database id.</summary>
public sealed record ImageOwner(ImageOwnerKind Kind, int Id);
