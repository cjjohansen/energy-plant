// Created by kairos-factory from strandvig.kairos.yml (slice MapTagToAsset). This file is yours.
//
// Rules:
//   SIG-003: Only a tag the historian published can be mapped
//   SIG-004: Only an asset the ERP published can be mapped to
//   SIG-005: A tag is never mapped to a decommissioned asset
//   SIG-006: A tag belongs to one asset at a time
//   SIG-009: A tag is mapped only to an asset of its own plant
namespace StrandvigIntegration.SignalMapping.MapTagToAsset;

public sealed partial class MapTagToAssetState
{
    // The boundary loads the events of the command's tag and of its asset, so the state keys them by id.
    readonly Dictionary<Guid, KnownTag> tags = new();
    readonly Dictionary<Guid, KnownAsset> assets = new();
    readonly HashSet<Guid> decommissioned = new();
    readonly Dictionary<Guid, Guid> assetOfTag = new();

    public KnownTag? Tag(Guid tagId) => tags.GetValueOrDefault(tagId);
    public KnownAsset? Asset(Guid assetId) => assets.GetValueOrDefault(assetId);
    public bool IsDecommissioned(Guid assetId) => decommissioned.Contains(assetId);
    public Guid? AssetOfTag(Guid tagId) => assetOfTag.TryGetValue(tagId, out var a) ? a : null;

    public partial void Apply(OtTagKnown e) => tags[e.TagId] = new KnownTag(e.TagId, e.TagName, e.PlantCode);
    public partial void Apply(ItAssetKnown e) =>
        assets[e.AssetId] = new KnownAsset(e.AssetId, e.AssetNumber, e.AssetName, e.FunctionalLocation, e.AreaLocation, e.Latitude, e.Longitude, e.PlantCode);
    public partial void Apply(ItAssetDecommissioned e) => decommissioned.Add(e.AssetId);
    public partial void Apply(TagMappedToAsset e) => assetOfTag[e.TagId] = e.AssetId;

    // emf-4217f: an unmap ends the tag's link, so a later map to the same asset is a new mapping.
    public partial void Apply(TagUnmapped e) => Unlink(e.TagId, e.AssetId);
    public partial void Apply(TagUnmappedFromDecommissionedAsset e) => Unlink(e.TagId, e.AssetId);

    void Unlink(Guid tagId, Guid assetId)
    {
        if (assetOfTag.TryGetValue(tagId, out var current) && current == assetId) assetOfTag.Remove(tagId);
    }
}

/// <summary>A tag the historian published.</summary>
public sealed record KnownTag(Guid TagId, string TagName, string PlantCode);

/// <summary>An asset the ERP published.</summary>
public sealed record KnownAsset(Guid AssetId, string AssetNumber, string AssetName, string FunctionalLocation, string AreaLocation, decimal Latitude, decimal Longitude, string PlantCode);

public static partial class MapTagToAssetDecider
{
    public static partial MapTagToAssetOutcome Decide(MapTagToAsset command, MapTagToAssetState state, Instant now, Guid newChangeId)
    {
        var tag = state.Tag(command.TagId);
        if (tag is null) return new Rejected(MapTagToAssetError.TagUnknown);                                  // SIG-003
        var asset = state.Asset(command.AssetId);
        if (asset is null) return new Rejected(MapTagToAssetError.AssetUnknown);                              // SIG-004
        if (state.IsDecommissioned(asset.AssetId)) return new Rejected(MapTagToAssetError.AssetIsDecommissioned); // SIG-005
        if (tag.PlantCode != asset.PlantCode) return new Rejected(MapTagToAssetError.TagAndAssetInDifferentPlants); // SIG-009
        if (state.AssetOfTag(tag.TagId) == asset.AssetId) return new Rejected(MapTagToAssetError.AlreadyMappedToThisAsset); // SIG-006
        // SIG-006: a new mapping replaces the tag's earlier one.
        return new Accepted(new TagMappedToAsset(tag.TagId, tag.TagName, asset.AssetId, asset.AssetNumber, asset.AssetName,
            asset.FunctionalLocation, asset.AreaLocation, asset.Latitude, asset.Longitude, tag.PlantCode, command.Note, command.MappedBy, now, newChangeId));
    }
}
