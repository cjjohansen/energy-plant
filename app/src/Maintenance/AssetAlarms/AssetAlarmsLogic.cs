// Created by kairos-factory from strandvig.kairos.yml (slice AssetAlarms). This file is yours: the factory
// creates it once and never overwrites it. Set the computed fields until the generated scenarios
// (tests/Maintenance/AssetAlarmsScenarios.cs) pass; the declarations are in AssetAlarms.cs.
namespace StrandvigIntegration.Maintenance.AssetAlarms;

//   AssetAlarmStatus.openWorkRequests (int): Computed by hand: the open work requests of the asset, as MaintenanceCounts.openWorkRequests counts them over all assets - one more for each WorkRequestOpened and WorkRequestRetried of the asset, one less for each WorkRequestFailed, WorkRequestDeclined and WorkRequestClosed of the asset; 0 before the first.
//   AssetAlarmStatus.activeAlarms (int): Computed by hand: the alarms of the asset that are active now - one more for each WorkRequestOpened of the asset with signalKind alarm, and for each SignalJoinedWorkRequest of the asset that joined a request an alarm opened (a joined signal has the tag and problem code of its request, so its kind); one less for each AlarmReturnToNormalReceived of the asset; 0 before the first. A finding is never an active alarm.
//   AssetAlarmStatus.alarmStatus (string): Computed by hand from activeAlarms and openWorkRequests: "open alarm" while activeAlarms is above 0, else "open work request" while openWorkRequests is above 0, else "normal". The map colours the asset's pin by it.
public partial class AssetAlarmStatusProjection
{
    /// <summary>The counts by id (AssetAlarmCounts): they hold over a re-create of the row and over a rebuild.</summary>
    readonly StrandvigIntegration.Maintenance.AssetAlarms.AssetAlarmCounts counts = new();

    static void Set(AssetAlarmStatusRow row, (int Open, int Active, string Status) c)
    {
        row.OpenWorkRequests = c.Open;
        row.ActiveAlarms = c.Active;
        row.AlarmStatus = c.Status;
    }

    public partial void Created(AssetForTagNoted e, AssetAlarmStatusRow row) => Set(row, counts.Created(e.AssetId));
    public partial void Updated(WorkRequestOpened e, AssetAlarmStatusRow row) => Set(row, counts.Opened(e.AssetId, e.WorkRequestId, e.SignalId, e.SignalKind));
    public partial void Updated(SignalJoinedWorkRequest e, AssetAlarmStatusRow row) => Set(row, counts.Joined(e.AssetId, e.WorkRequestId, e.SignalId));
    public partial void Updated(AlarmReturnToNormalReceived e, AssetAlarmStatusRow row) => Set(row, counts.ReturnedToNormal(e.AssetId, e.SignalId));
    public partial void Updated(WorkRequestRetried e, AssetAlarmStatusRow row) => Set(row, counts.Retried(e.AssetId, e.WorkRequestId));
    public partial void Updated(WorkRequestFailed e, AssetAlarmStatusRow row) => Set(row, counts.Ended(e.AssetId, e.WorkRequestId));
    public partial void Updated(WorkRequestDeclined e, AssetAlarmStatusRow row) => Set(row, counts.Ended(e.AssetId, e.WorkRequestId));
    public partial void Updated(WorkRequestClosed e, AssetAlarmStatusRow row) => Set(row, counts.Ended(e.AssetId, e.WorkRequestId));
}

//   PlantOpenPriority.openWorkRequests (int): the work requests of the plant that are open now (MNT-006): open from
//   WorkRequestOpened or WorkRequestRetried until WorkRequestClosed, Declined or Failed. Each of these events carries
//   plantCode and workRequestId (emf-xodsn); WorkRequestWithdrawn changes nothing (MNT-015).
//   PlantOpenPriority.highestOpenPriority (string, optional): "P" + the smallest priority among the open requests of the plant
//   (the priority on the request's WorkRequestOpened), or empty (null) when none is open (card emf-97c7c). P4 stays P4.
// The memory is keyed by plantCode and workRequestId, so an event applied twice gives the same values, and the counts
// hold when a later WorkRequestOpened builds the row again. It lives in the process, as AssetAlarmCounts does (a
// rebuild fills it again; factory gap emf-8wdkv).
public partial class PlantOpenPriorityProjection
{
    sealed class Request
    {
        public int? Priority;
        public bool Open;
    }

    readonly Dictionary<string, Dictionary<Guid, Request>> plants = new();

    void Change(PlantOpenPriorityRow row, string plantCode, Guid workRequestId, bool open, int? priority = null)
    {
        lock (plants)
        {
            if (!plants.TryGetValue(plantCode, out var requests)) plants[plantCode] = requests = new Dictionary<Guid, Request>();
            if (!requests.TryGetValue(workRequestId, out var request)) requests[workRequestId] = request = new Request();
            request.Open = open;
            if (priority is not null) request.Priority = priority;

            var openRequests = requests.Values.Where(r => r.Open).ToList();
            var priorities = openRequests.Where(r => r.Priority is not null).Select(r => r.Priority!.Value).ToList();
            row.OpenWorkRequests = openRequests.Count;
            row.HighestOpenPriority = priorities.Count == 0 ? null : $"P{priorities.Min()}";
        }
    }

    public partial void Created(WorkRequestOpened e, PlantOpenPriorityRow row) => Change(row, e.PlantCode, e.WorkRequestId, open: true, e.Priority);
    public partial void Updated(WorkRequestRetried e, PlantOpenPriorityRow row) => Change(row, e.PlantCode, e.WorkRequestId, open: true);
    public partial void Updated(WorkRequestFailed e, PlantOpenPriorityRow row) => Change(row, e.PlantCode, e.WorkRequestId, open: false);
    public partial void Updated(WorkRequestDeclined e, PlantOpenPriorityRow row) => Change(row, e.PlantCode, e.WorkRequestId, open: false);
    public partial void Updated(WorkRequestClosed e, PlantOpenPriorityRow row) => Change(row, e.PlantCode, e.WorkRequestId, open: false);
}
