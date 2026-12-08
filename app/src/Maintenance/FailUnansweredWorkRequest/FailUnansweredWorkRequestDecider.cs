// Created by kairos-factory from strandvig.kairos.yml (slice FailUnansweredWorkRequest). This file is yours.
//
// Rules:
//   MNT-012: A work request whose third send was not answered has failed
namespace StrandvigIntegration.Maintenance.FailUnansweredWorkRequest;

public sealed partial class FailUnansweredWorkRequestState
{
    /// <summary>The request as Maintenance sent it.</summary>
    public WorkRequestOpened? Request { get; private set; }

    public partial void Apply(WorkRequestOpened e) => Request = e;
public partial void Apply(AlarmReturnToNormalReceived e) { } // MNT-019: a return to normal never changes a work request
    public partial void Apply(WorkRequestSentAgain e) { }
    public partial void Apply(WorkRequestSentAThirdTime e) { }
}

public static partial class FailUnansweredWorkRequestDecider
{
    /// <summary>MNT-012: the to-do list holds only requests that waited one hour after the third send. The request
    /// is always in the boundary: the to-do row starts from its sends.</summary>
    public static partial FailUnansweredWorkRequestOutcome Decide(FailWorkRequest command, FailUnansweredWorkRequestState state, Instant now)
    {
        var r = state.Request ?? throw new InvalidOperationException($"work request {command.WorkRequestId} was never opened");
        return new Accepted(new WorkRequestFailed(command.WorkRequestId, r.TagName, r.ProblemCode, r.AssetNumber, r.AssetId, r.OpenedOn, r.PlantCode, r.AreaLocation, now));
    }
}
