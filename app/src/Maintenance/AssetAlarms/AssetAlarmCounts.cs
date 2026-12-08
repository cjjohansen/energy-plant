// Written for slices AssetAlarms and EngineerAssetAlarms (emf-bmh2k.4). Not generated: the factory never touches it.
using System.Collections.Concurrent;

namespace StrandvigIntegration.Maintenance.AssetAlarms;

/// <summary>The memory the two alarm status projections need beyond their row (AssetAlarmStatus and
/// AssetAlarmStatusForEngineer follow the same rules).
/// 1. A joined signal has the kind of its request, but SignalJoinedWorkRequest does not carry it: the kind of each
///    request comes from its WorkRequestOpened.
/// 2. The counts hold over every event of the asset, also when a second AssetForTagNoted makes the row again (the
///    generated fold builds a new row on a create).
/// The memory is keyed by ids, so an event applied twice (a rebuild, a re-delivery) gives the same counts:
/// openWorkRequests is the number of the asset's requests whose latest event is WorkRequestOpened or WorkRequestRetried
/// (for every order the model allows, the same number as one more per open or retry and one less per failure, decline
/// or close); activeAlarms is the number of the asset's alarm signals that opened or joined a request and have not
/// returned to normal.
/// Limit: the memory lives in the process. A rebuild replays every event and fills it again; after a restart that
/// resumes from a checkpoint, a request opened before the restart has no known kind (its joined signals do not count
/// as active alarms) and a re-created row loses the requests from before the restart (factory gap, emf-8wdkv).</summary>
public sealed class AssetAlarmCounts
{
    public const string OpenAlarm = "open alarm";
    public const string OpenWorkRequest = "open work request";
    public const string Normal = "normal";

    readonly ConcurrentDictionary<Guid, SignalKind> kindOfRequest = new();
    readonly ConcurrentDictionary<Guid, Asset> assets = new();

    sealed class Asset
    {
        public readonly Dictionary<Guid, bool> RequestOpen = new();
        public readonly HashSet<Guid> ActiveAlarms = new();
    }

    /// <summary>The status from the counts: open alarm first, then open work request, then normal.</summary>
    public static string Status(int activeAlarms, int openWorkRequests) =>
        activeAlarms > 0 ? OpenAlarm : openWorkRequests > 0 ? OpenWorkRequest : Normal;

    /// <summary>A create: the counts of the asset so far, or 0 for a new asset.</summary>
    public (int Open, int Active, string Status) Created(Guid assetId) => Change(assetId, _ => { });

    public (int Open, int Active, string Status) Opened(Guid assetId, Guid workRequestId, Guid signalId, SignalKind signalKind)
    {
        kindOfRequest[workRequestId] = signalKind;
        return Change(assetId, a =>
        {
            a.RequestOpen[workRequestId] = true;
            if (signalKind == SignalKind.Alarm) a.ActiveAlarms.Add(signalId);
        });
    }

    public (int Open, int Active, string Status) Joined(Guid assetId, Guid workRequestId, Guid signalId) =>
        Change(assetId, a =>
        {
            if (kindOfRequest.TryGetValue(workRequestId, out var kind) && kind == SignalKind.Alarm) a.ActiveAlarms.Add(signalId);
        });

    public (int Open, int Active, string Status) ReturnedToNormal(Guid assetId, Guid signalId) =>
        Change(assetId, a => a.ActiveAlarms.Remove(signalId));

    public (int Open, int Active, string Status) Retried(Guid assetId, Guid workRequestId) =>
        Change(assetId, a => a.RequestOpen[workRequestId] = true);

    /// <summary>A failed, declined or closed request is no longer open.</summary>
    public (int Open, int Active, string Status) Ended(Guid assetId, Guid workRequestId) =>
        Change(assetId, a => a.RequestOpen[workRequestId] = false);

    (int Open, int Active, string Status) Change(Guid assetId, Action<Asset> change)
    {
        var asset = assets.GetOrAdd(assetId, _ => new Asset());
        lock (asset)
        {
            change(asset);
            var open = asset.RequestOpen.Count(r => r.Value);
            var active = asset.ActiveAlarms.Count;
            return (open, active, Status(active, open));
        }
    }
}
