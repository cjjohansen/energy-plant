// Created by kairos-factory from strandvig.kairos.yml (slice OpenWorkRequest). This file is yours.
//
// Rules:
//   MNT-009: A signal for a mapped tag with no open request for its problem opens a work request
namespace StrandvigIntegration.Maintenance.OpenWorkRequest;

public sealed partial class OpenWorkRequestState
{
    // A request is open from WorkRequestOpened or WorkRequestRetried until Closed, Failed, Declined or Withdrawn.
    readonly HashSet<Guid> signalsWithARequest = new();
    readonly HashSet<Guid> parkedSignals = new();
    readonly Dictionary<Guid, string> problemOfRequest = new();
    readonly HashSet<Guid> openRequests = new();

    /// <summary>The asset of the tag now (the boundary holds one tag), or null when none is noted or it was withdrawn.</summary>
    public NotedAsset? Asset { get; private set; }

    public bool OpenedARequest(Guid signalId) => signalsWithARequest.Contains(signalId);
    public bool IsParked(Guid signalId) => parkedSignals.Contains(signalId);

    /// <summary>MNT-006 comes first: an open request for this tag and problem code.</summary>
    public bool HasOpenRequestFor(string problemCode) => openRequests.Any(id => problemOfRequest[id] == problemCode);

    public partial void Apply(AssetForTagNoted e) => Asset = new NotedAsset(e.AssetId, e.AssetNumber, e.FunctionalLocation, e.PlantCode, e.AreaLocation);
    public partial void Apply(AssetForTagWithdrawn e) => Asset = null;
    public partial void Apply(AlarmReceived e) { }
    public partial void Apply(FindingReceived e) { }
    public partial void Apply(SignalParked e) => parkedSignals.Add(e.SignalId);
    public partial void Apply(SignalRetried e) => parkedSignals.Remove(e.SignalId);
    public partial void Apply(SignalRetriedByPlanner e) => parkedSignals.Remove(e.SignalId);
    public partial void Apply(WorkRequestOpened e)
    {
        signalsWithARequest.Add(e.SignalId);
        problemOfRequest[e.WorkRequestId] = e.ProblemCode;
        openRequests.Add(e.WorkRequestId);
    }
    public partial void Apply(WorkRequestFailed e) => openRequests.Remove(e.WorkRequestId);
    public partial void Apply(WorkRequestDeclined e) => openRequests.Remove(e.WorkRequestId);
    public partial void Apply(WorkRequestRetried e)
    {
        problemOfRequest[e.WorkRequestId] = e.ProblemCode;
        openRequests.Add(e.WorkRequestId);
    }
    public partial void Apply(WorkRequestWithdrawn e) => openRequests.Remove(e.WorkRequestId);
    public partial void Apply(WorkRequestClosed e) => openRequests.Remove(e.WorkRequestId);
}

/// <summary>The asset Maintenance noted for the tag.</summary>
public sealed record NotedAsset(Guid AssetId, string AssetNumber, string FunctionalLocation, string PlantCode, string AreaLocation);

public static partial class OpenWorkRequestDecider
{
    /// <summary>MNT-009: open a request for a signal whose tag has an asset and no open request for the problem.</summary>
    public static partial OpenWorkRequestOutcome Decide(OpenWorkRequest command, OpenWorkRequestState state, Instant now, Guid newWorkRequestId)
    {
        if (state.OpenedARequest(command.SignalId)) return new Ignored();
        if (state.IsParked(command.SignalId)) return new Ignored();               // waits for RetryParkedSignal
        if (state.Asset is not { } asset) return new Ignored();                   // ParkUnmappedSignal handles it
        if (state.HasOpenRequestFor(command.ProblemCode)) return new Ignored();   // JoinOpenWorkRequest handles it
        return new Accepted(new WorkRequestOpened(newWorkRequestId, command.SignalId, command.TagName, command.ProblemCode,
            command.Priority, command.Title, command.SignalKind, command.ObservedAt, asset.AssetId, asset.AssetNumber,
            asset.FunctionalLocation, asset.PlantCode, asset.AreaLocation, now, now.InUtc().Date));
    }
}
