namespace Athlify.Seed.Seeders.Help;

/// <summary>One planned ride of the season.</summary>
/// <param name="Day">The day of the ride.</param>
/// <param name="Kind">Decides name, type, bicycle, speed and effort.</param>
/// <param name="Tss">The planned TSS; a fixed number, because the help quotes the values that follow from it.</param>
public sealed record HelpRide(DateOnly Day, HelpRideKind Kind, double Tss);
