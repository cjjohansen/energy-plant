// Created by kairos-factory from strandvig.kairos.yml (slice TakeInOtTag). This file is yours.
//
// Rules:
//   SIG-001: A tag name is known once
namespace StrandvigIntegration.SignalMapping.TakeInOtTag;

public sealed partial class TakeInOtTagState
{
    /// <summary>SIG-001: the historian's tag name is already known.</summary>
    public bool Known { get; private set; }

    public partial void Apply(OtTagKnown e) => Known = true;
}

public static partial class TakeInOtTagDecider
{
    /// <summary>SIG-001: a re-delivered TagConfigured records nothing.</summary>
    public static partial TakeInOtTagOutcome Decide(RecordOtTag command, TakeInOtTagState state, Instant now, Guid newTagId) =>
        state.Known
            ? new Ignored()
            : new Accepted(new OtTagKnown(newTagId, command.TagName, command.TagDescription, command.EngineeringUnit,
                command.PlantCode, command.ConfiguredAt, now));
}
