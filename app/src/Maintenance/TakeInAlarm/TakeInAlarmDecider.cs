// Created by kairos-factory from strandvig.kairos.yml (slice TakeInAlarm). This file is yours.
//
// Rules:
//   MNT-003: An alarm is taken in once
namespace StrandvigIntegration.Maintenance.TakeInAlarm;

public sealed partial class TakeInAlarmState
{
    // The boundary loads the tag's alarms too (for the conflict check), so the state keeps the SCADA ids it has seen.
    readonly HashSet<string> otEventIds = new(StringComparer.Ordinal);

    /// <summary>MNT-003: this SCADA event id was taken in before.</summary>
    public bool Knows(string otEventId) => otEventIds.Contains(otEventId);

    public partial void Apply(AlarmReceived e) => otEventIds.Add(e.OtEventId);
}

public static partial class TakeInAlarmDecider
{
    /// <summary>MNT-003: a re-delivered AlarmRaised records nothing; a new activation is a new signal.</summary>
    public static partial TakeInAlarmOutcome Decide(RecordAlarm command, TakeInAlarmState state, Instant now, Guid newSignalId) =>
        state.Knows(command.OtEventId)
            ? new Ignored()
            : new Accepted(new AlarmReceived(newSignalId, command.OtEventId, command.TagName, command.ProblemCode, command.Priority,
                command.MeasuredValue, command.Unit, command.LimitValue, command.AlarmText, command.RaisedAt, now));
}
