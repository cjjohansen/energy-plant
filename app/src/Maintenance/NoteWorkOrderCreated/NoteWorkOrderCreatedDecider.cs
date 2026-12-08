// Created by kairos-factory from strandvig.kairos.yml (slice NoteWorkOrderCreated). This file is yours.
//
// Rules:
//   MNT-010: A work request is linked to one work order
namespace StrandvigIntegration.Maintenance.NoteWorkOrderCreated;

public sealed partial class NoteWorkOrderCreatedState
{
    public bool Opened { get; private set; }
    public bool Linked { get; private set; }
    public bool Closed { get; private set; }

    public partial void Apply(WorkRequestOpened e) => Opened = true;
    public partial void Apply(WorkOrderLinked e) => Linked = true;
    public partial void Apply(WorkRequestFailed e) { }   // a late answer after a failure is still linked
    public partial void Apply(WorkRequestClosed e) => Closed = true;
}

public static partial class NoteWorkOrderCreatedDecider
{
    /// <summary>MNT-010: link the first work order of a request Maintenance sent; ignore an unknown id, a second
    /// work order and a creation that arrives after the closing.</summary>
    public static partial NoteWorkOrderCreatedOutcome Decide(LinkWorkOrder command, NoteWorkOrderCreatedState state, Instant now) =>
        !state.Opened || state.Linked || state.Closed
            ? new Ignored()
            : new Accepted(new WorkOrderLinked(command.WorkRequestId, command.WorkOrderNumber, command.PlannerGroup, command.ErpCreatedAt, now));
}
