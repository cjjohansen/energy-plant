// Created by kairos-factory from strandvig.kairos.yml (slice TakeInPlant). This file is yours: the factory
// creates it once and never overwrites it. Implement the state and the decision until the generated
// scenarios (tests/SignalMapping/TakeInPlantScenarios.cs) pass; the declarations are in TakeInPlant.cs.
//
// Rules:
//   SIG-013: A plant code is known once
namespace StrandvigIntegration.SignalMapping.TakeInPlant;

public sealed partial class TakeInPlantState
{
    /// <summary>SIG-013: the ERP's plant code is already known (the boundary holds the PlantKnown of this code).</summary>
    public bool Known { get; private set; }

    public partial void Apply(PlantKnown e) => Known = true;
}

public static partial class TakeInPlantDecider
{
    /// <summary>SIG-013: a re-published plant records nothing, coordinates included.</summary>
    public static partial TakeInPlantOutcome Decide(RecordPlant command, TakeInPlantState state, Instant now, Guid newPlantId) =>
        state.Known
            ? new Ignored()
            : new Accepted(new PlantKnown(newPlantId, command.PlantCode, command.PlantName, command.PlantKind, command.Latitude, command.Longitude, now));
}
