namespace Athlify.Api.Domain.Equipment;

public static class EquipmentServiceExtensions
{
    public static IServiceCollection AddEquipment(this IServiceCollection services)
        => services
            .AddSingleton<EquipmentValidation>()
            .AddSingleton<EquipmentUsageQuery>();
}
