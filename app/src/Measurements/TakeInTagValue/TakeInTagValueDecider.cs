// Created by kairos-factory from strandvig.kairos.yml (slice TakeInTagValue). This file is yours: the factory
// creates it once and never overwrites it. Implement the state and the decision until the generated
// scenarios (tests/Measurements/TakeInTagValueScenarios.cs) pass; the declarations are in TakeInTagValue.cs.
//
// Rules:
//   MSR-002: A tag value is kept only for a tag that has a series
//   (MSR-003, a value kept once, is retired: emf-bmh2k.7. The boundary holds the tag's TagSeriesStarted only.)
namespace StrandvigIntegration.Measurements.TakeInTagValue;

public sealed partial class TakeInTagValueState
{
    /// <summary>MSR-002: the series of the tag (the boundary holds one tag name), or null when it has none.</summary>
    public Guid? SeriesId { get; private set; }

    public partial void Apply(TagSeriesStarted e) => SeriesId ??= e.SeriesId;
}

public static partial class TakeInTagValueDecider
{
    /// <summary>MSR-002: only a tag with a series keeps values. A re-delivered value is kept again (MSR-003 retired).</summary>
    public static partial TakeInTagValueOutcome Decide(RecordTagValue command, TakeInTagValueState state, Instant now, Guid newSampleId)
    {
        if (state.SeriesId is not { } seriesId) return new Ignored();   // MSR-002
        return new Accepted(new TagValueReceived(newSampleId, seriesId, command.TagName, command.Value, command.EngineeringUnit,
            command.SampledAt, now));
    }
}
