// Created by kairos-factory from strandvig.kairos.yml (slice WorkRequestsOpenedPerDay). This file is yours: the factory
// creates it once and never overwrites it. Set the computed fields until the generated scenarios
// (tests/Maintenance/WorkRequestsOpenedPerDayScenarios.cs) pass; the declarations are in WorkRequestsOpenedPerDay.cs.
namespace StrandvigIntegration.Maintenance.WorkRequestsOpenedPerDay;

//   WorkRequestsPerDay.opened (int): Computed by hand: the number of WorkRequestOpened with this openedOn, over every event, not from the row before (a create builds the row again).
//   WorkRequestsPerDay.stillOpen (int): Computed by hand: how many of the work requests opened on this day are open now, as MNT-006 says - from WorkRequestOpened or WorkRequestRetried until WorkRequestClosed, Declined or Failed (a withdrawn request was failed or declined before). Over every event of the day, not from the row before.
// The memory is keyed by day and workRequestId, so an event applied twice gives the same counts. It lives in the
// process, as AssetAlarmCounts does (a rebuild fills it again; factory gap emf-8wdkv).
public partial class WorkRequestsPerDayProjection
{
    /// <summary>Per day: each request opened that day, and whether it is open now.</summary>
    readonly Dictionary<LocalDate, Dictionary<Guid, bool>> days = new();

    void Set(LocalDate day, Guid workRequestId, bool open, WorkRequestsPerDayRow row)
    {
        if (!days.TryGetValue(day, out var requests)) days[day] = requests = new Dictionary<Guid, bool>();
        requests[workRequestId] = open;
        row.Opened = requests.Count;
        row.StillOpen = requests.Values.Count(o => o);
    }

    public partial void Created(WorkRequestOpened e, WorkRequestsPerDayRow row) => Set(e.OpenedOn, e.WorkRequestId, true, row);
    public partial void Updated(WorkRequestRetried e, WorkRequestsPerDayRow row) => Set(e.OpenedOn, e.WorkRequestId, true, row);
    public partial void Updated(WorkRequestFailed e, WorkRequestsPerDayRow row) => Set(e.OpenedOn, e.WorkRequestId, false, row);
    public partial void Updated(WorkRequestDeclined e, WorkRequestsPerDayRow row) => Set(e.OpenedOn, e.WorkRequestId, false, row);
    public partial void Updated(WorkRequestClosed e, WorkRequestsPerDayRow row) => Set(e.OpenedOn, e.WorkRequestId, false, row);
}
