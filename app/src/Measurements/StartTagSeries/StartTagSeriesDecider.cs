// Created by kairos-factory from strandvig.kairos.yml (slice StartTagSeries). This file is yours: the factory
// creates it once and never overwrites it. Implement the state and the decision until the generated
// scenarios (tests/Measurements/StartTagSeriesScenarios.cs) pass; the declarations are in StartTagSeries.cs.
//
// Rules:
//   MSR-001: A tag has one series
namespace StrandvigIntegration.Measurements.StartTagSeries;

public sealed partial class StartTagSeriesState
{
    /// <summary>MSR-001: the tag already has a series (the boundary holds the TagSeriesStarted of this tag name).</summary>
    public bool Started { get; private set; }

    public partial void Apply(TagSeriesStarted e) => Started = true;
}

public static partial class StartTagSeriesDecider
{
    /// <summary>MSR-001: one series per tag; a re-published tag records nothing, alarm limits included.</summary>
    public static partial StartTagSeriesOutcome Decide(StartSeries command, StartTagSeriesState state, Instant now, Guid newSeriesId) =>
        state.Started
            ? new Ignored()
            : new Accepted(new TagSeriesStarted(newSeriesId, command.TagName, command.TagDescription, command.EngineeringUnit,
                command.PlantCode, command.HiLimit, command.HiHiLimit, command.LoLimit, command.LoLoLimit, command.ConfiguredAt, now));
}
