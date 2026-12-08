// Created by kairos-factory from strandvig.kairos.yml (slice TakeInItAsset). This file is yours.
//
// Rules:
//   SIG-002: An asset number is known once
namespace StrandvigIntegration.SignalMapping.TakeInItAsset;

public sealed partial class TakeInItAssetState
{
    /// <summary>SIG-002: the ERP's asset number is already known.</summary>
    public bool Known { get; private set; }

    public partial void Apply(ItAssetKnown e) => Known = true;
}

public static partial class TakeInItAssetDecider
{
    /// <summary>SIG-002: a re-delivered AssetRegistered records nothing.</summary>
    public static partial TakeInItAssetOutcome Decide(RecordItAsset command, TakeInItAssetState state, Instant now, Guid newAssetId) =>
        state.Known
            ? new Ignored()
            : new Accepted(new ItAssetKnown(newAssetId, command.AssetNumber, command.AssetName, command.FunctionalLocation,
                command.AssetClass, command.PlantCode, command.RegisteredOn, command.AreaLocation,
                command.ParentFunctionalLocation, command.Latitude, command.Longitude, now));
}
