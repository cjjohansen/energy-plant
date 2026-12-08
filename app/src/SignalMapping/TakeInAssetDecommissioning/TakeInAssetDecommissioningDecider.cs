// Created by kairos-factory from strandvig.kairos.yml (slice TakeInAssetDecommissioning). This file is yours.
//
// Rules:
//   SIG-008: Only a known asset in service is recorded as decommissioned
namespace StrandvigIntegration.SignalMapping.TakeInAssetDecommissioning;

public sealed partial class TakeInAssetDecommissioningState
{
    public Asset Asset { get; private set; } = new UnknownAsset();

    public partial void Apply(ItAssetKnown e) => Asset = new AssetInService(e.AssetId);
    public partial void Apply(ItAssetDecommissioned e) => Asset = new DecommissionedAsset();
}

/// <summary>The ERP never published this asset number.</summary>
public sealed record UnknownAsset;

/// <summary>A known asset that is in service.</summary>
public sealed record AssetInService(Guid AssetId);

/// <summary>A known asset already recorded as decommissioned.</summary>
public sealed record DecommissionedAsset;

/// <summary>An asset number is exactly one of these.</summary>
public union Asset(UnknownAsset, AssetInService, DecommissionedAsset);

public static partial class TakeInAssetDecommissioningDecider
{
    /// <summary>SIG-008: only a known asset in service is recorded; everything else is ignored.</summary>
    public static partial TakeInAssetDecommissioningOutcome Decide(RecordAssetDecommissioned command, TakeInAssetDecommissioningState state, Instant now) =>
        state.Asset switch
        {
            AssetInService a => new Accepted(new ItAssetDecommissioned(a.AssetId, command.AssetNumber, command.DecommissionedOn, now)),
            UnknownAsset or DecommissionedAsset => new Ignored(),
        };
}
