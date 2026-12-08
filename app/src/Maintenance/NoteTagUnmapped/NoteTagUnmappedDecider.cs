// Created by kairos-factory from strandvig.kairos.yml (slice NoteTagUnmapped). This file is yours.
//
// Rules:
//   MNT-002: Maintenance withdraws a tag's asset only while it has one
namespace StrandvigIntegration.Maintenance.NoteTagUnmapped;

public sealed partial class NoteTagUnmappedState
{
    /// <summary>MNT-002: the tag has an asset noted now.</summary>
    public bool HasAsset { get; private set; }

    public partial void Apply(AssetForTagNoted e) => HasAsset = true;
    public partial void Apply(AssetForTagWithdrawn e) => HasAsset = false;
}

public static partial class NoteTagUnmappedDecider
{
    /// <summary>MNT-002: no asset noted now (never, or already withdrawn) records nothing.</summary>
    public static partial NoteTagUnmappedOutcome Decide(WithdrawAssetForTag command, NoteTagUnmappedState state, Instant now) =>
        state.HasAsset
            ? new Accepted(new AssetForTagWithdrawn(command.TagId, command.TagName, command.AssetId, now))
            : new Ignored();
}
