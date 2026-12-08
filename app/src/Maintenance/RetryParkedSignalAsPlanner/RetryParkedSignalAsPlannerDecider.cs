// Created by kairos-factory from strandvig.kairos.yml (slice RetryParkedSignalAsPlanner). This file is yours.
//
// Rules:
//   MNT-020: A planner retries only a parked signal
namespace StrandvigIntegration.Maintenance.RetryParkedSignalAsPlanner;

public sealed partial class RetryParkedSignalAsPlannerState
{
    /// <summary>The signal while it is parked; null when it is unknown, never parked, retried or dismissed.</summary>
    public SignalParked? Parked { get; private set; }

    public partial void Apply(AlarmReceived e) { }
    public partial void Apply(SignalParked e) => Parked = e;
    public partial void Apply(SignalRetried e) => Parked = null;
    public partial void Apply(SignalRetriedByPlanner e) => Parked = null;
    public partial void Apply(SignalDismissed e) => Parked = null;
}

public static partial class RetryParkedSignalAsPlannerDecider
{
    /// <summary>MNT-020: a planner retries only a parked signal. Like MNT-008, the retry does not check the mapping.</summary>
    public static partial RetryParkedSignalAsPlannerOutcome Decide(RetryParkedSignalAsPlanner command, RetryParkedSignalAsPlannerState state, Instant now) =>
        state.Parked is { } p
            ? new Accepted(new SignalRetriedByPlanner(p.SignalId, p.TagName, p.ProblemCode, p.Priority, p.Title, p.SignalKind, p.ObservedAt,
                command.RetriedBy, now))
            : new Rejected(RetryParkedSignalAsPlannerError.SignalNotParked);
}
