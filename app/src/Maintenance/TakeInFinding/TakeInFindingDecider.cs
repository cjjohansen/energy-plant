// Created by kairos-factory from strandvig.kairos.yml (slice TakeInFinding). This file is yours.
//
// Rules:
//   MNT-004: A finding is taken in once
//   MNT-005: The severity zone sets the priority of a finding
namespace StrandvigIntegration.Maintenance.TakeInFinding;

public sealed partial class TakeInFindingState
{
    readonly HashSet<string> findingIds = new(StringComparer.Ordinal);

    /// <summary>MNT-004: this condition-monitoring finding id was taken in before.</summary>
    public bool Knows(string cmFindingId) => findingIds.Contains(cmFindingId);

    public partial void Apply(FindingReceived e) => findingIds.Add(e.CmFindingId);
}

public static partial class TakeInFindingDecider
{
    /// <summary>MNT-005: ISO 10816 zone D gives 1, C gives 2, B gives 3, A gives 4; any other zone gives 4 too (the
    /// model's constant otherZone). The finding is still taken in with the zone as sent.</summary>
    static int PriorityOf(string zone) => zone.Trim().ToUpperInvariant() switch
    {
        "D" => 1,
        "C" => 2,
        "B" => 3,
        _ => 4,
    };

    public static partial TakeInFindingOutcome Decide(RecordFinding command, TakeInFindingState state, Instant now, Guid newSignalId) =>
        state.Knows(command.CmFindingId)
            ? new Ignored()
            : new Accepted(new FindingReceived(newSignalId, command.CmFindingId, command.TagName, command.ProblemCode, command.Diagnosis,
                command.SeverityZone, PriorityOf(command.SeverityZone), command.Recommendation, command.Analyst, command.ReportedAt, now));
}
