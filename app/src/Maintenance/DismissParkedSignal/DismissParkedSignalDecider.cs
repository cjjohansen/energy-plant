// Created by kairos-factory from strandvig.kairos.yml (slice DismissParkedSignal). This file is yours.
//
// Rules:
//   MNT-017: Only a parked signal is dismissed
namespace StrandvigIntegration.Maintenance.DismissParkedSignal;

public sealed partial class DismissParkedSignalState
{
    /// <summary>The tag of the signal while it is parked; null when it is unknown, retried or dismissed.</summary>
    public string? ParkedTagName { get; private set; }

    public partial void Apply(SignalParked e) => ParkedTagName = e.TagName;
    public partial void Apply(SignalRetried e) => ParkedTagName = null;
    public partial void Apply(SignalRetriedByPlanner e) => ParkedTagName = null;
    public partial void Apply(SignalDismissed e) => ParkedTagName = null;
}

public static partial class DismissParkedSignalDecider
{
    /// <summary>MNT-017: only a parked signal is dismissed.</summary>
    public static partial DismissParkedSignalOutcome Decide(DismissParkedSignal command, DismissParkedSignalState state, Instant now) =>
        state.ParkedTagName is { } tagName
            ? new Accepted(new SignalDismissed(command.SignalId, tagName, command.Reason, command.DismissedBy, now))
            : new Rejected(DismissParkedSignalError.SignalNotParked);
}
