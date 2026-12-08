// Created by kairos-factory from strandvig.kairos.yml (slice ParkUnmappedSignal). This file is yours.
//
// Rules:
//   MNT-007: A signal whose tag has no asset is parked
namespace StrandvigIntegration.Maintenance.ParkUnmappedSignal;

public sealed partial class ParkUnmappedSignalState
{
    // A request is open from WorkRequestOpened or WorkRequestRetried until Closed, Failed, Declined or Withdrawn.
    readonly HashSet<Guid> parked = new();
    readonly HashSet<Guid> signalsWithARequest = new();
    readonly Dictionary<Guid, string> problemOfRequest = new();
    readonly HashSet<Guid> openRequests = new();

    /// <summary>MNT-007: the tag (the boundary holds one) has an asset noted now.</summary>
    public bool TagHasAsset { get; private set; }

    public bool IsParked(Guid signalId) => parked.Contains(signalId);
    public bool OpenedARequest(Guid signalId) => signalsWithARequest.Contains(signalId);

    /// <summary>MNT-006 comes first: an open request for this tag and problem code.</summary>
    public bool HasOpenRequestFor(string problemCode) => openRequests.Any(id => problemOfRequest[id] == problemCode);

    public partial void Apply(AssetForTagNoted e) => TagHasAsset = true;
    public partial void Apply(AssetForTagWithdrawn e) => TagHasAsset = false;
    public partial void Apply(AlarmReceived e) { }
    public partial void Apply(SignalParked e) => parked.Add(e.SignalId);
    // emf-aew5l: a retry puts the signal back in triage, so it is parked again while its tag has no asset.
    public partial void Apply(SignalRetried e) => parked.Remove(e.SignalId);
    public partial void Apply(SignalRetriedByPlanner e) => parked.Remove(e.SignalId);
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

public static partial class ParkUnmappedSignalDecider
{
    /// <summary>MNT-007: park a signal whose tag has no asset, unless it is parked already or can join an open request.</summary>
    public static partial ParkUnmappedSignalOutcome Decide(ParkSignal command, ParkUnmappedSignalState state, Instant now)
    {
        if (state.IsParked(command.SignalId) || state.OpenedARequest(command.SignalId)) return new Ignored();
        if (state.TagHasAsset) return new Ignored();                            // OpenWorkRequest handles it
        if (state.HasOpenRequestFor(command.ProblemCode)) return new Ignored(); // JoinOpenWorkRequest handles it
        return new Accepted(new SignalParked(command.SignalId, command.TagName, command.ProblemCode, command.Priority,
            command.Title, command.SignalKind, command.ObservedAt, now));
    }
}
