// Created by kairos-factory from strandvig.kairos.yml (slice RetryParkedSignal). This file is yours.
//
// Rules:
//   MNT-008: Only a parked signal is retried
namespace StrandvigIntegration.Maintenance.RetryParkedSignal;

public sealed partial class RetryParkedSignalState
{
    /// <summary>The signal while it is parked; null when it is unknown, never parked, retried or dismissed.</summary>
    public SignalParked? Parked { get; private set; }

    public partial void Apply(AlarmReceived e) { }
    public partial void Apply(SignalParked e) => Parked = e;
    public partial void Apply(SignalRetried e) => Parked = null;
    public partial void Apply(SignalRetriedByPlanner e) => Parked = null;
    public partial void Apply(SignalDismissed e) => Parked = null;
}

public static partial class RetryParkedSignalDecider
{
    /// <summary>MNT-008: only a parked signal is retried.</summary>
    public static partial RetryParkedSignalOutcome Decide(RetryParkedSignal command, RetryParkedSignalState state, Instant now) =>
        state.Parked is { } p
            ? new Accepted(new SignalRetried(p.SignalId, p.TagName, p.ProblemCode, p.Priority, p.Title, p.SignalKind, p.ObservedAt,
                command.RetriedBy, now))
            : new Rejected(RetryParkedSignalError.SignalNotParked);
}
