// Created by kairos-factory from strandvig.kairos.yml (slice WithdrawWorkRequest). This file is yours.
//
// Rules:
//   MNT-015: Only a failed or declined work request is withdrawn
namespace StrandvigIntegration.Maintenance.WithdrawWorkRequest;

public sealed partial class WithdrawWorkRequestState
{
    /// <summary>The request as Maintenance sent it; null when Maintenance never sent this id.</summary>
    public WorkRequestOpened? Request { get; private set; }

    /// <summary>MNT-015: the latest outcome is failed or declined, and the request is not withdrawn. A retry makes the
    /// request wait for the ERP again, so it is not withdrawable until it fails or is declined again.</summary>
    public bool Withdrawable { get; private set; }

    public partial void Apply(WorkRequestOpened e) => Request = e;
public partial void Apply(AlarmReturnToNormalReceived e) { } // MNT-019: a return to normal never changes a work request
    public partial void Apply(WorkRequestFailed e) => Withdrawable = true;
    public partial void Apply(WorkRequestDeclined e) => Withdrawable = true;
    public partial void Apply(WorkRequestRetried e) => Withdrawable = false;
    public partial void Apply(WorkRequestWithdrawn e) => Withdrawable = false;
}

public static partial class WithdrawWorkRequestDecider
{
    public static partial WithdrawWorkRequestOutcome Decide(WithdrawWorkRequest command, WithdrawWorkRequestState state, Instant now)
    {
        if (state.Request is not { } r) return new Rejected(WithdrawWorkRequestError.WorkRequestUnknown);
        if (!state.Withdrawable) return new Rejected(WithdrawWorkRequestError.WorkRequestNotFailed);
        return new Accepted(new WorkRequestWithdrawn(command.WorkRequestId, r.TagName, r.ProblemCode, command.Reason, command.WithdrawnBy, now));
    }
}
