// Created by kairos-factory from strandvig.kairos.yml (slice SendWorkRequestAThirdTime). This file is yours.
//
// Rules:
//   MNT-011: A work request the ERP has not answered within one hour is sent again, at most three sends in all
namespace StrandvigIntegration.Maintenance.SendWorkRequestAThirdTime;

public sealed partial class SendWorkRequestAThirdTimeState
{
    public partial void Apply(WorkRequestOpened e) { }
    public partial void Apply(WorkRequestSentAgain e) { }
}

public static partial class SendWorkRequestAThirdTimeDecider
{
    /// <summary>MNT-011: the to-do list holds only requests that waited one hour after the second send, so the
    /// decision always records the third send.</summary>
    public static partial SendWorkRequestAThirdTimeOutcome Decide(SendWorkRequestAThirdTime command, SendWorkRequestAThirdTimeState state, Instant now) =>
        new Accepted(new WorkRequestSentAThirdTime(command.WorkRequestId, now));
}
