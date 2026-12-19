using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Domain.Activities;

/// <summary>Client input for an <see cref="Activity"/>; gadget and tag ids are complete sets.</summary>
public sealed record ActivityInput
{
    public DateTime Date { get; set; }

    [ID<ActivityType>]
    public int? TypeId { get; set; }

    public int Time { get; set; }
    public int? ElapsedTime { get; set; }
    public double Distance { get; set; }
    public double? ElevationGain { get; set; }
    public double? Tss { get; set; }
    public string? Name { get; set; }
    public string? Description { get; set; }
    public int? HeartRateMin { get; set; }
    public int? HeartRateMax { get; set; }
    public int? HeartRateAverage { get; set; }
    public int? Mood { get; set; }
    public int? Effort { get; set; }
    public int? Wind { get; set; }

    [ID<Bike>]
    public int? BikeId { get; set; }

    [ID<Gadget>]
    public IReadOnlyList<int> GadgetIds { get; set; } = [];

    [ID<Tag>]
    public IReadOnlyList<int> TagIds { get; set; } = [];
}
