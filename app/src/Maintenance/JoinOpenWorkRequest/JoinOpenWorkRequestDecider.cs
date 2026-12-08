// Created by kairos-factory from strandvig.kairos.yml (slice JoinOpenWorkRequest). This file is yours.
//
// Rules:
//   MNT-006: A signal joins the open work request for the same tag and problem code
namespace StrandvigIntegration.Maintenance.JoinOpenWorkRequest;

public sealed partial class JoinOpenWorkRequestState
{
    // A request is open from WorkRequestOpened or WorkRequestRetried until Closed, Failed, Declined or Withdrawn.
    readonly Dictionary<Guid, string> problemOfRequest = new();
    readonly HashSet<Guid> openRequests = new();
    readonly HashSet<Guid> handledSignals = new();
    readonly Dictionary<Guid, Guid> assetOfRequest = new();

    /// <summary>The signal already joined a request or opened its own.</summary>
    public bool Handled(Guid signalId) => handledSignals.Contains(signalId);

    /// <summary>MNT-006: the open request for the problem code (the boundary holds one tag), or null.</summary>
    /// <summary>The asset the request was opened for (copied onto SignalJoinedWorkRequest for the asset timeline).</summary>
    public Guid AssetOf(Guid workRequestId) => assetOfRequest.GetValueOrDefault(workRequestId);

    public Guid? OpenRequestFor(string problemCode) =>
        openRequests.Where(id => problemOfRequest[id] == problemCode).Select(id => (Guid?)id).LastOrDefault();

    public partial void Apply(AlarmReceived e) { }
    public partial void Apply(FindingReceived e) { }
    public partial void Apply(AlarmReturnToNormalReceived e) { } // MNT-019: a return to normal never changes a work request
    public partial void Apply(SignalJoinedWorkRequest e) => handledSignals.Add(e.SignalId);
    public partial void Apply(WorkRequestOpened e)
    {
        handledSignals.Add(e.SignalId);
        problemOfRequest[e.WorkRequestId] = e.ProblemCode;
        assetOfRequest[e.WorkRequestId] = e.AssetId;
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

public static partial class JoinOpenWorkRequestDecider
{
    /// <summary>MNT-006: join the open request of the same tag and problem code; leave every other signal to
    /// ParkUnmappedSignal and OpenWorkRequest.</summary>
    public static partial JoinOpenWorkRequestOutcome Decide(JoinWorkRequest command, JoinOpenWorkRequestState state, Instant now)
    {
        if (state.Handled(command.SignalId)) return new Ignored();
        var open = state.OpenRequestFor(command.ProblemCode);
        return open is { } workRequestId
            ? new Accepted(new SignalJoinedWorkRequest(command.SignalId, workRequestId, state.AssetOf(workRequestId), command.TagName, command.ProblemCode, now))
            : new Ignored();
    }
}
