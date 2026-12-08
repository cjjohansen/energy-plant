// Created by kairos-factory from strandvig.kairos.yml (slice NoteWorkOrderClosed). This file is yours.
//
// Rules:
//   MNT-016: A work request is closed once
namespace StrandvigIntegration.Maintenance.NoteWorkOrderClosed;

public sealed partial class NoteWorkOrderClosedState
{
    /// <summary>The request as Maintenance sent it; null when Maintenance never sent this id.</summary>
    public WorkRequestOpened? Request { get; private set; }
    public bool Closed { get; private set; }

    public partial void Apply(WorkRequestOpened e) => Request = e;
public partial void Apply(AlarmReturnToNormalReceived e) { } // MNT-019: a return to normal never changes a work request
    public partial void Apply(WorkOrderLinked e) { }
    public partial void Apply(WorkRequestClosed e) => Closed = true;
}

public static partial class NoteWorkOrderClosedDecider
{
    /// <summary>MNT-016: close a request Maintenance sent, once.</summary>
    public static partial NoteWorkOrderClosedOutcome Decide(CloseWorkRequest command, NoteWorkOrderClosedState state, Instant now) =>
        state.Request is not { } r || state.Closed
            ? new Ignored()
            : new Accepted(new WorkRequestClosed(command.WorkRequestId, r.TagName, r.ProblemCode, r.AssetId, r.OpenedOn, r.PlantCode, r.AreaLocation, command.WorkOrderNumber,
                command.ClosingText, command.ErpClosedAt, now));
}
