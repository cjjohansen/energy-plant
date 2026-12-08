// Created by kairos-factory from strandvig.kairos.yml (slice UnmapTagOfDecommissionedAsset). This file is yours.
//
// Rules:
//   SIG-011: An asset manager removes only the link to an asset the ERP took out of service
//   SIG-012: An asset manager removes only the link the tag has now
namespace StrandvigIntegration.SignalMapping.UnmapTagOfDecommissionedAsset;

public sealed partial class UnmapTagOfDecommissionedAssetState
{
    // The boundary loads the events of the command's tag and of its asset (other tags of that asset too), so the state keys them by id.
    readonly Dictionary<Guid, KnownTag> tags = new();
    readonly Dictionary<Guid, LinkedAsset> linkOfTag = new();
    readonly HashSet<Guid> decommissioned = new();

    public KnownTag? Tag(Guid tagId) => tags.GetValueOrDefault(tagId);
    /// <summary>The asset the tag is linked to now; null when it has no link.</summary>
    public LinkedAsset? LinkOf(Guid tagId) => linkOfTag.GetValueOrDefault(tagId);
    public bool IsDecommissioned(Guid assetId) => decommissioned.Contains(assetId);

    public partial void Apply(OtTagKnown e) => tags[e.TagId] = new KnownTag(e.TagName, e.PlantCode);
    public partial void Apply(ItAssetKnown e) { }
    public partial void Apply(ItAssetDecommissioned e) => decommissioned.Add(e.AssetId);
    public partial void Apply(TagMappedToAsset e) => linkOfTag[e.TagId] = new LinkedAsset(e.AssetId, e.AssetNumber);
    public partial void Apply(TagUnmapped e) => linkOfTag.Remove(e.TagId);
    public partial void Apply(TagUnmappedFromDecommissionedAsset e) => linkOfTag.Remove(e.TagId);
}

/// <summary>A tag the historian published.</summary>
public sealed record KnownTag(string TagName, string PlantCode);

/// <summary>The asset a tag is linked to now.</summary>
public sealed record LinkedAsset(Guid AssetId, string AssetNumber);

public static partial class UnmapTagOfDecommissionedAssetDecider
{
    public static partial UnmapTagOfDecommissionedAssetOutcome Decide(UnmapTagOfDecommissionedAsset command, UnmapTagOfDecommissionedAssetState state, Instant now, Guid newChangeId)
    {
        if (state.Tag(command.TagId) is not { } tag) return new Rejected(UnmapTagOfDecommissionedAssetError.TagUnknown); // SIG-010
        // SIG-012 first (decided): a link that is not the tag's link now, or an asset the ERP never published.
        if (state.LinkOf(command.TagId) is not { } link || link.AssetId != command.AssetId)
            return new Rejected(UnmapTagOfDecommissionedAssetError.TagNotMappedToThisAsset);
        if (!state.IsDecommissioned(link.AssetId)) return new Rejected(UnmapTagOfDecommissionedAssetError.AssetInService); // SIG-011
        return new Accepted(new TagUnmappedFromDecommissionedAsset(command.TagId, tag.TagName, tag.PlantCode, link.AssetId, link.AssetNumber,
            command.Reason, command.UnmappedBy, now, newChangeId));
    }
}
