namespace Athlify.Api.Domain.Wahoo;

public sealed class WahooApiException(WahooFailure failure, Exception? inner = null)
    : Exception($"The Wahoo request failed: {failure}.", inner)
{
    public WahooFailure Failure { get; } = failure;
}
