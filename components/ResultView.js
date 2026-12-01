import Avatar from "./Avatar";

const TEAM_COLORS = ["#3b82f6", "#f59e0b", "#a855f7", "#ef4444"];
const ROW_ORDER = ["ST", "CM", "CB", "GK"]; // attackers at the top of the pitch

// Shows each team on a pitch, the substitutes and the explanation.
// Never shows pots or scores.
export default function ResultView({ result }) {
  const hasOffPosition = result.teams.some((team) => team.slots.some((s) => s.ok === false));

  return (
    <div className="shot">
      {result.teams.map((team, index) => {
        const color = TEAM_COLORS[index % TEAM_COLORS.length];
        const rows = ROW_ORDER.map((role) => ({
          role,
          slots: team.slots.filter((slot) => slot.role === role),
        })).filter((row) => row.slots.length > 0);

        return (
          <section key={team.name}>
            <h3 className="tmh">
              <span style={{ color }}>●</span> {team.name}
            </h3>
            <div className="pitch" style={{ "--tc": color }}>
              {rows.map((row) => (
                <div className="pl" key={row.role}>
                  {row.slots.map((slot, i) => (
                    <div className="pp" key={i}>
                      <span className="pw">
                        <Avatar src={slot.avatar} size={44} />
                        <i className={`bd ${row.role}`}>
                          {row.role}
                          {slot.ok === false ? "*" : ""}
                        </i>
                      </span>
                      <b>{slot.name}</b>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {hasOffPosition && <p className="muted">* Đá tạm ở vị trí khác sở trường.</p>}

      <div className="card">
        <h3>Dự bị</h3>
        {result.subs.length > 0 ? (
          <div>
            {result.subs.map((name, i) => (
              <span className="chip" key={i}>{name}</span>
            ))}
          </div>
        ) : (
          <span className="muted">Không có</span>
        )}
      </div>

      <div className="why">{result.explanation}</div>
    </div>
  );
}
