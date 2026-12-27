import { Dash, Plus } from "react-bootstrap-icons";
import IconButton from "./IconButton";

interface CounterInputProps {
  count: number;
  onChange: (count: number) => void;
}
const CounterInput = ({ count, onChange }: CounterInputProps) => {
  return (
    <span className="inline-flex items-center rounded-full bg-surface-secondary select-none">
      <IconButton
        label="-1"
        onClick={() => onChange(count > 1 ? count - 1 : 0)}
      >
        <Dash />
      </IconButton>
      <span className="mx-1 font-bold">{count}P</span>
      <IconButton label="+1" onClick={() => onChange(count + 1)}>
        <Plus />
      </IconButton>
    </span>
  );
};

export default CounterInput;
