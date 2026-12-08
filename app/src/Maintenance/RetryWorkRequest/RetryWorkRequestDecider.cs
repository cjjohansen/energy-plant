// Created by kairos-factory from strandvig.kairos.yml (slice RetryWorkRequest). This file is yours.
//
// Rules:
//   MNT-014: Only a failed or declined work request is retried
namespace StrandvigIntegration.Maintenance.RetryWorkRequest;

public sealed partial class RetryWorkRequestState
{
    /// <summary>The request as Maintenance sent it; null when Maintenance never sent this id.</summary>
    public WorkRequestOpened? Request { get; private set; }
    public bool HasWorkOrder { get; private set; }

    /// <summary>MNT-014: the latest outcome is failed or declined. A retry makes the request wait for the ERP again.</summary>
    public bool FailedOrDeclined { get; private set; }

    /// <summary>A withdrawn request is given up for good.</summary>
    public bool Withdrawn { get; private set; }

    public partial void Apply(WorkRequestOpened e) => Request = e;
public partial void Apply(AlarmReturnToNormalReceived e) { } // MNT-019: a return to normal never changes a work request
    public partial void Apply(WorkOrderLinked e) => HasWorkOrder = true;
    public partial void Apply(WorkRequestFailed e) => FailedOrDeclined = true;
    public partial void Apply(WorkRequestDeclined e) => FailedOrDeclined = true;
    public partial void Apply(WorkRequestRetried e) => FailedOrDeclined = false;
    public partial void Apply(WorkRequestWithdrawn e) => Withdrawn = true;
}

public static partial class RetryWorkRequestDecider
{
    public static partial RetryWorkRequestOutcome Decide(RetryWorkRequest command, RetryWorkRequestState state, Instant now)
    {
        if (state.Request is not { } r) return new Rejected(RetryWorkRequestError.WorkRequestUnknown);
        if (state.HasWorkOrder || state.Withdrawn || !state.FailedOrDeclined) return new Rejected(RetryWorkRequestError.WorkRequestNotFailed);
        return new Accepted(new WorkRequestRetried(command.WorkRequestId, r.TagName, r.ProblemCode, r.AssetId, r.OpenedOn, r.PlantCode, r.AreaLocation, command.RetriedBy, now));
    }
}
