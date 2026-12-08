// Created by kairos-factory from strandvig.kairos.yml (slice UnmapTag). This file is yours.
//
// Rules:
//   SIG-007: Only a tag that is linked to an asset can be unmapped
//   SIG-010: Only a tag the historian published can be unmapped
namespace StrandvigIntegration.SignalMapping.UnmapTag;

public sealed partial class UnmapTagState
{
    public Tag Tag { get; private set; } = new UnknownTag();

    public partial void Apply(OtTagKnown e) => Tag = new UnmappedTag(e.TagName, e.PlantCode);
    public partial void Apply(TagMappedToAsset e) => Tag = new MappedTag(e.TagName, e.PlantCode, e.AssetId, e.AssetNumber);
    public partial void Apply(TagUnmapped e) => Tag = new UnmappedTag(e.TagName, e.PlantCode);
    public partial void Apply(TagUnmappedFromDecommissionedAsset e) => Tag = new UnmappedTag(e.TagName, e.PlantCode);
}

/// <summary>The historian never published this tag.</summary>
public sealed record UnknownTag;

/// <summary>A known tag with no asset.</summary>
public sealed record UnmappedTag(string TagName, string PlantCode);

/// <summary>A known tag linked to one asset.</summary>
public sealed record MappedTag(string TagName, string PlantCode, Guid AssetId, string AssetNumber);

/// <summary>A tag is exactly one of these.</summary>
public union Tag(UnknownTag, UnmappedTag, MappedTag);

public static partial class UnmapTagDecider
{
    public static partial UnmapTagOutcome Decide(UnmapTag command, UnmapTagState state, Instant now, Guid newChangeId) => state.Tag switch
    {
        UnknownTag => new Rejected(UnmapTagError.TagUnknown),      // SIG-010
        UnmappedTag => new Rejected(UnmapTagError.TagNotMapped),   // SIG-007
        MappedTag m => new Accepted(new TagUnmapped(command.TagId, m.TagName, m.PlantCode, m.AssetId, m.AssetNumber,
            command.Reason, command.UnmappedBy, now, newChangeId)),
    };
}
