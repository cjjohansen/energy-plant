// Created by kairos-factory from strandvig.kairos.yml (slice TagTrends). This file is yours: the factory
// creates it once and never overwrites it. Set the computed fields until the generated scenarios
// (tests/Measurements/TagTrendsScenarios.cs) pass; the declarations are in TagTrends.cs.
namespace StrandvigIntegration.Measurements.TagTrends;

//   TagSeries.latestValue (decimal): Computed by hand: the value (TagValueReceived.value) of the TagValueReceived with the newest sampledAt of the series; a value with an older sampledAt than latestSampledAt leaves it. Empty until the first value comes.
//   TagSeries.latestSampledAt (datetime): Computed by hand: the newest TagValueReceived.sampledAt of the series; empty until the first value comes.
public partial class TagSeriesProjection
{
    public partial void Created(TagSeriesStarted e, TagSeriesRow row) { }
    public partial void Updated(TagValueReceived e, TagSeriesRow row)
    {
        // N20: the latest value is the value with the newest sample time; an older, late value leaves it.
        if (row.LatestSampledAt is { } latest && e.SampledAt < latest) return;
        row.LatestValue = e.Value;
        row.LatestSampledAt = e.SampledAt;
    }
}

//   TagSeriesDetail.latestValue (decimal): Computed by hand, as TagSeries.latestValue does - the value with the newest sampledAt.
//   TagSeriesDetail.latestSampledAt (datetime): Computed by hand, as TagSeries.latestSampledAt does - the newest sampledAt.
public partial class TagSeriesDetailProjection
{
    public partial void Created(TagSeriesStarted e, TagSeriesDetailRow row) { }
    public partial void Updated(TagValueReceived e, TagSeriesDetailRow row)
    {
        if (row.LatestSampledAt is { } latest && e.SampledAt < latest) return;
        row.LatestValue = e.Value;
        row.LatestSampledAt = e.SampledAt;
    }
}
