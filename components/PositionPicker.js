import { POSITIONS, POSITION_NAMES } from "@/lib/constants";

// Multi-select checkboxes for GK / CB / CM / ST
export default function PositionPicker({ value, onChange }) {
  function toggle(position) {
    if (value.includes(position)) {
      onChange(value.filter((p) => p !== position));
    } else {
      onChange([...value, position]);
    }
  }

  return (
    <div className="pos">
      {POSITIONS.map((position) => (
        <label key={position}>
          <input
            type="checkbox"
            checked={value.includes(position)}
            onChange={() => toggle(position)}
          />
          {position} · {POSITION_NAMES[position]}
        </label>
      ))}
    </div>
  );
}
