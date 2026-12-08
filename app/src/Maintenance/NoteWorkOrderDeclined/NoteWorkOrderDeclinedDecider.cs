// Created by kairos-factory from strandvig.kairos.yml (slice NoteWorkOrderDeclined). This file is yours.
//
// Rules:
//   MNT-013: A work request without a work order is declined once per send
namespace StrandvigIntegration.Maintenance.NoteWorkOrderDeclined;

public sealed partial class NoteWorkOrderDeclinedState
{
    /// <summary>The request as Maintenance sent it; null when Maintenance never sent this id.</summary>
    public WorkRequestOpened? Request { get; private set; }
    public bool Linked { get; private set; }

    /// <summary>MNT-013: declined since the last send (open or retry).</summary>
    public bool DeclinedThisSend { get; private set; }

    public partial void Apply(WorkRequestOpened e) => Request = e;
    public partial void Apply(WorkOrderLinked e) => Linked = true;
    public partial void Apply(WorkRequestFailed e) { }   // a late decline after a failure is still recorded
    public partial void Apply(WorkRequestDeclined e) => DeclinedThisSend = true;
    public partial void Apply(WorkRequestRetried e) => DeclinedThisSend = false;
}

public static partial class NoteWorkOrderDeclinedDecider
{
    public static partial NoteWorkOrderDeclinedOutcome Decide(RecordDecline command, NoteWorkOrderDeclinedState state, Instant now) =>
        state.Request is not { } r || state.Linked || state.DeclinedThisSend
            ? new Ignored()
            : new Accepted(new WorkRequestDeclined(command.WorkRequestId, r.TagName, r.ProblemCode, r.AssetNumber, r.AssetId, r.OpenedOn, r.PlantCode, r.AreaLocation, command.ReasonCode,
                command.ReasonText, command.ErpDeclinedAt, now));
}
