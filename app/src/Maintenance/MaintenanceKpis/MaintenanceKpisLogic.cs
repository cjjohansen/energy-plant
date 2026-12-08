// Created by kairos-factory from strandvig.kairos.yml (slice MaintenanceKpis). This file is yours: the factory
// creates it once and never overwrites it. Set the computed fields until the generated scenarios
// (tests/Maintenance/MaintenanceKpisScenarios.cs) pass; the declarations are in MaintenanceKpis.cs.
namespace StrandvigIntegration.Maintenance.MaintenanceKpis;

//   WorkRequestKpiRows.minutesToWorkOrder (int): Whole minutes from observedAt to workOrderCreatedAt, rounded down; empty until the ERP made the work order. Computed when WorkOrderLinked comes.
//   WorkRequestKpiRows.minutesToClose (int): Whole minutes from observedAt to closedAt, rounded down; empty until the ERP closed the work order. Computed when WorkRequestClosed comes.
public partial class WorkRequestKpiRowsProjection
{
    public partial void Created(WorkRequestOpened e, WorkRequestKpiRowsRow row) { }
    public partial void Updated(WorkOrderLinked e, WorkRequestKpiRowsRow row) =>
        row.MinutesToWorkOrder = WholeMinutes(row.ObservedAt, e.ErpCreatedAt);
    public partial void Updated(WorkRequestSentAgain e, WorkRequestKpiRowsRow row) { }
    public partial void Updated(WorkRequestSentAThirdTime e, WorkRequestKpiRowsRow row) { }
    public partial void Updated(WorkRequestFailed e, WorkRequestKpiRowsRow row) { }
    public partial void Updated(WorkRequestDeclined e, WorkRequestKpiRowsRow row) { }
    public partial void Updated(WorkRequestRetried e, WorkRequestKpiRowsRow row) { }
    public partial void Updated(WorkRequestWithdrawn e, WorkRequestKpiRowsRow row) { }
    public partial void Updated(WorkRequestClosed e, WorkRequestKpiRowsRow row) =>
        row.MinutesToClose = WholeMinutes(row.ObservedAt, e.ErpClosedAt);

    /// <summary>Whole minutes from one time to a later one, rounded down.</summary>
    static int WholeMinutes(Instant from, Instant to) => (int)Math.Floor((to - from).TotalMinutes);
}

//   MaintenanceCounts.workRequestsWaitingOnErp (int): the requests sent (WorkRequestOpened, WorkRequestRetried) and not answered since (WorkOrderLinked, WorkRequestFailed, WorkRequestDeclined).
//   MaintenanceCounts.meanMinutesToWorkOrder (int?): the mean of observedAt -> erpCreatedAt over the requests with a work order, rounded to whole minutes.
//   MaintenanceCounts.meanDaysToClose (decimal?): the mean of observedAt -> erpClosedAt over the closed requests, in days with one decimal, half up.
// The memory is keyed by workRequestId, so an event applied twice gives the same values. It lives in the process, as
// AssetAlarmCounts does (a rebuild fills it again; factory gap emf-8wdkv).
public partial class MaintenanceCountsProjection
{
    readonly Dictionary<Guid, Instant> observedAt = new();
    readonly HashSet<Guid> waiting = new();
    readonly Dictionary<Guid, double> minutesToWorkOrder = new();
    readonly Dictionary<Guid, double> daysToClose = new();

    void Set(MaintenanceCountsRow row)
    {
        row.WorkRequestsWaitingOnErp = waiting.Count;
        row.MeanMinutesToWorkOrder = minutesToWorkOrder.Count == 0
            ? null
            : (int)Math.Round(minutesToWorkOrder.Values.Average(), MidpointRounding.AwayFromZero);
        row.MeanDaysToClose = daysToClose.Count == 0
            ? null
            : Math.Round((decimal)daysToClose.Values.Average(), 1, MidpointRounding.AwayFromZero);
    }

    public partial void Updated(WorkRequestOpened e, MaintenanceCountsRow row)
    {
        observedAt[e.WorkRequestId] = e.ObservedAt;
        waiting.Add(e.WorkRequestId);
        Set(row);
    }

    public partial void Updated(WorkOrderLinked e, MaintenanceCountsRow row)
    {
        waiting.Remove(e.WorkRequestId);
        if (observedAt.TryGetValue(e.WorkRequestId, out var from) && !minutesToWorkOrder.ContainsKey(e.WorkRequestId))
            minutesToWorkOrder[e.WorkRequestId] = (e.ErpCreatedAt - from).TotalMinutes;
        Set(row);
    }

    public partial void Updated(WorkRequestRetried e, MaintenanceCountsRow row)
    {
        waiting.Add(e.WorkRequestId);
        Set(row);
    }

    public partial void Updated(WorkRequestFailed e, MaintenanceCountsRow row)
    {
        waiting.Remove(e.WorkRequestId);
        Set(row);
    }

    public partial void Updated(WorkRequestDeclined e, MaintenanceCountsRow row)
    {
        waiting.Remove(e.WorkRequestId);
        Set(row);
    }

    public partial void Updated(WorkRequestClosed e, MaintenanceCountsRow row)
    {
        waiting.Remove(e.WorkRequestId);
        if (observedAt.TryGetValue(e.WorkRequestId, out var from))
            daysToClose[e.WorkRequestId] = (e.ErpClosedAt - from).TotalDays;
        Set(row);
    }
}

//   OpenWorkPerArea.openWorkRequests (int): the work requests of the area that are open now (MNT-006): open from
//   WorkRequestOpened or WorkRequestRetried until WorkRequestClosed, Declined or Failed. Each of these events carries
//   areaLocation and workRequestId (emf-xodsn); WorkRequestWithdrawn changes nothing (MNT-015). The area keeps its row
//   with 0 when its last request ends.
// The memory is keyed by areaLocation and workRequestId, so an event applied twice gives the same count, and the count
// holds when a later WorkRequestOpened builds the row again. It lives in the process, as AssetAlarmCounts does (a
// rebuild fills it again; factory gap emf-8wdkv).
public partial class OpenWorkPerAreaProjection
{
    readonly Dictionary<string, Dictionary<Guid, bool>> areas = new();

    void Change(OpenWorkPerAreaRow row, string areaLocation, Guid workRequestId, bool open)
    {
        lock (areas)
        {
            if (!areas.TryGetValue(areaLocation, out var requests)) areas[areaLocation] = requests = new Dictionary<Guid, bool>();
            requests[workRequestId] = open;
            row.OpenWorkRequests = requests.Values.Count(o => o);
        }
    }

    public partial void Created(WorkRequestOpened e, OpenWorkPerAreaRow row) => Change(row, e.AreaLocation, e.WorkRequestId, open: true);
    public partial void Updated(WorkRequestRetried e, OpenWorkPerAreaRow row) => Change(row, e.AreaLocation, e.WorkRequestId, open: true);
    public partial void Updated(WorkRequestFailed e, OpenWorkPerAreaRow row) => Change(row, e.AreaLocation, e.WorkRequestId, open: false);
    public partial void Updated(WorkRequestDeclined e, OpenWorkPerAreaRow row) => Change(row, e.AreaLocation, e.WorkRequestId, open: false);
    public partial void Updated(WorkRequestClosed e, OpenWorkPerAreaRow row) => Change(row, e.AreaLocation, e.WorkRequestId, open: false);
}
