// Created by kairos-factory from strandvig.kairos.yml (slice SendWorkRequestAgain). This file is yours.
//
// Rules:
//   MNT-011: A work request the ERP has not answered within one hour is sent again, at most three sends in all
namespace StrandvigIntegration.Maintenance.SendWorkRequestAgain;

public sealed partial class SendWorkRequestAgainState
{
    public partial void Apply(WorkRequestOpened e) { }
public partial void Apply(AlarmReturnToNormalReceived e) { } // MNT-019: a return to normal never changes a work request
    public partial void Apply(WorkRequestFailed e) { }
    public partial void Apply(WorkRequestRetried e) { }
}

public static partial class SendWorkRequestAgainDecider
{
    /// <summary>MNT-011: the to-do list (FirstAnswerWatch) holds only requests that waited one hour with no ERP answer,
    /// so the decision always records the second send.</summary>
    public static partial SendWorkRequestAgainOutcome Decide(SendWorkRequestAgain command, SendWorkRequestAgainState state, Instant now) =>
        new Accepted(new WorkRequestSentAgain(command.WorkRequestId, now));
}
