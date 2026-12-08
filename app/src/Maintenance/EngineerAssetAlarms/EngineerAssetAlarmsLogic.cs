// Created by kairos-factory from strandvig.kairos.yml (slice EngineerAssetAlarms). This file is yours: the factory
// creates it once and never overwrites it. Set the computed fields until the generated scenarios
// (tests/Maintenance/EngineerAssetAlarmsScenarios.cs) pass; the declarations are in EngineerAssetAlarms.cs.
namespace StrandvigIntegration.Maintenance.EngineerAssetAlarms;

//   AssetAlarmStatusForEngineer.openWorkRequests (int): Computed by hand, as AssetAlarmStatus.openWorkRequests is.
//   AssetAlarmStatusForEngineer.activeAlarms (int): Computed by hand, as AssetAlarmStatus.activeAlarms is.
//   AssetAlarmStatusForEngineer.alarmStatus (string): Computed by hand, as AssetAlarmStatus.alarmStatus is - "open alarm", "open work request" or "normal".
public partial class AssetAlarmStatusForEngineerProjection
{
    /// <summary>The counts by id (AssetAlarmCounts): they hold over a re-create of the row and over a rebuild.</summary>
    readonly StrandvigIntegration.Maintenance.AssetAlarms.AssetAlarmCounts counts = new();

    static void Set(AssetAlarmStatusForEngineerRow row, (int Open, int Active, string Status) c)
    {
        row.OpenWorkRequests = c.Open;
        row.ActiveAlarms = c.Active;
        row.AlarmStatus = c.Status;
    }

    public partial void Created(AssetForTagNoted e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.Created(e.AssetId));
    public partial void Updated(WorkRequestOpened e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.Opened(e.AssetId, e.WorkRequestId, e.SignalId, e.SignalKind));
    public partial void Updated(SignalJoinedWorkRequest e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.Joined(e.AssetId, e.WorkRequestId, e.SignalId));
    public partial void Updated(AlarmReturnToNormalReceived e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.ReturnedToNormal(e.AssetId, e.SignalId));
    public partial void Updated(WorkRequestRetried e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.Retried(e.AssetId, e.WorkRequestId));
    public partial void Updated(WorkRequestFailed e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.Ended(e.AssetId, e.WorkRequestId));
    public partial void Updated(WorkRequestDeclined e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.Ended(e.AssetId, e.WorkRequestId));
    public partial void Updated(WorkRequestClosed e, AssetAlarmStatusForEngineerRow row) => Set(row, counts.Ended(e.AssetId, e.WorkRequestId));
}
