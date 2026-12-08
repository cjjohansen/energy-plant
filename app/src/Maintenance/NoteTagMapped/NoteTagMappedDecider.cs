// Created by kairos-factory from strandvig.kairos.yml (slice NoteTagMapped). This file is yours.
//
// Rules:
//   MNT-001: Maintenance notes a tag's asset only when it changes
namespace StrandvigIntegration.Maintenance.NoteTagMapped;

public sealed partial class NoteTagMappedState
{
    /// <summary>The asset noted last for the tag, or null.</summary>
    public Guid? NotedAssetId { get; private set; }

    public partial void Apply(AssetForTagNoted e) => NotedAssetId = e.AssetId;
}

public static partial class NoteTagMappedDecider
{
    /// <summary>MNT-001: a re-delivered TagMapped for the same asset records nothing.</summary>
    public static partial NoteTagMappedOutcome Decide(NoteAssetForTag command, NoteTagMappedState state, Instant now) =>
        state.NotedAssetId == command.AssetId
            ? new Ignored()
            : new Accepted(new AssetForTagNoted(command.TagId, command.TagName, command.AssetId, command.AssetNumber,
                command.FunctionalLocation, command.PlantCode, command.AreaLocation, command.AssetName, command.Latitude, command.Longitude, now));
}
