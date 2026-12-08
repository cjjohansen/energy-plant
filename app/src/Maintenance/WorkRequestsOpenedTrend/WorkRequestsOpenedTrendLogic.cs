// Created by kairos-factory from strandvig.kairos.yml (slice WorkRequestsOpenedTrend). This file is yours: the factory
// creates it once and never overwrites it. Set the computed fields until the generated scenarios
// (tests/Maintenance/WorkRequestsOpenedTrendScenarios.cs) pass; the declarations are in WorkRequestsOpenedTrend.cs.
namespace StrandvigIntegration.Maintenance.WorkRequestsOpenedTrend;

//   WorkRequestsOpenedDaily.opened (int): Computed by hand: the number of WorkRequestOpened with this openedOn, over every event, not from the row before (a create builds the row again).
// The memory is keyed by day (a NodaTime LocalDate) and workRequestId, so an event applied twice gives the same count.
// It lives in the process, as WorkRequestsPerDay does (a rebuild fills it again; factory gap emf-8wdkv).
public partial class WorkRequestsOpenedDailyProjection
{
    /// <summary>Per day: the work requests opened that day.</summary>
    readonly Dictionary<LocalDate, HashSet<Guid>> days = new();

    public partial void Created(WorkRequestOpened e, WorkRequestsOpenedDailyRow row)
    {
        if (!days.TryGetValue(e.OpenedOn, out var requests)) days[e.OpenedOn] = requests = new HashSet<Guid>();
        requests.Add(e.WorkRequestId);
        row.Opened = requests.Count;
    }
}
