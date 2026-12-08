// Created by kairos-factory from strandvig.kairos.yml (slice TakeInAlarmReturnToNormal). This file is yours.
//
// Rules:
//   MNT-018: A return to normal is noted once, for an alarm that opened or joined a work request
//   MNT-019: A return to normal never changes a work request
namespace StrandvigIntegration.Maintenance.TakeInAlarmReturnToNormal;

public sealed partial class TakeInAlarmReturnToNormalState
{
    // The boundary loads the events of the alarm's OT event id and of its tag, so the state keys them by id.
    readonly Dictionary<string, Guid> signalOfOtEvent = new(StringComparer.Ordinal);
    readonly Dictionary<Guid, Guid> requestOfSignal = new();
    readonly Dictionary<Guid, Guid> assetOfRequest = new();
    readonly HashSet<Guid> noted = new();

    /// <summary>The signal the alarm with this OT event id became; null when the service never took it in.</summary>
    public Guid? SignalOf(string otEventId) => signalOfOtEvent.TryGetValue(otEventId, out var s) ? s : null;
    /// <summary>The work request the signal opened or joined; null when it has none (in triage, parked, dismissed).</summary>
    public Guid? RequestOf(Guid signalId) => requestOfSignal.TryGetValue(signalId, out var r) ? r : null;
    /// <summary>The asset of the work request, copied from its WorkRequestOpened.</summary>
    public Guid? AssetOf(Guid workRequestId) => assetOfRequest.TryGetValue(workRequestId, out var a) ? a : null;
    public bool IsNoted(Guid signalId) => noted.Contains(signalId);

    public partial void Apply(AlarmReceived e) => signalOfOtEvent[e.OtEventId] = e.SignalId;
    public partial void Apply(AlarmReturnToNormalReceived e) => noted.Add(e.SignalId);
    public partial void Apply(SignalJoinedWorkRequest e)
    {
        requestOfSignal[e.SignalId] = e.WorkRequestId;
        assetOfRequest.TryAdd(e.WorkRequestId, e.AssetId);   // the joined request carries its asset too
    }
    public partial void Apply(SignalParked e) { }
    public partial void Apply(WorkRequestOpened e)
    {
        requestOfSignal[e.SignalId] = e.WorkRequestId;
        assetOfRequest[e.WorkRequestId] = e.AssetId;
    }
}

public static partial class TakeInAlarmReturnToNormalDecider
{
    /// <summary>MNT-018: noted once, only for an alarm that opened or joined a work request; else nothing is recorded.
    /// MNT-019: the event is information on the request; it changes no request state.</summary>
    public static partial TakeInAlarmReturnToNormalOutcome Decide(RecordAlarmReturnToNormal command, TakeInAlarmReturnToNormalState state, Instant now)
    {
        if (state.SignalOf(command.OtEventId) is not { } signalId) return new Ignored();
        if (state.IsNoted(signalId)) return new Ignored();
        if (state.RequestOf(signalId) is not { } requestId) return new Ignored();
        var assetId = state.AssetOf(requestId) ?? throw new InvalidOperationException($"work request {requestId} has no asset");
        return new Accepted(new AlarmReturnToNormalReceived(signalId, requestId, assetId, command.OtEventId, command.TagName, command.ProblemCode,
            command.MeasuredValue, command.Unit, command.ReturnedAt, now));
    }
}
