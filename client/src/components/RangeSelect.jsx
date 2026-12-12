import { Form } from "react-bootstrap";
import { RANGES } from "../utils/ranges";

const RangeSelect = ({ value, onChange }) => (
  <Form.Select aria-label="Date range" value={value} onChange={(e) => onChange(e.target.value)} style={{ width: "auto" }}>
    {RANGES.map((r) => (
      <option key={r.value} value={r.value}>
        {r.label}
      </option>
    ))}
  </Form.Select>
);

export default RangeSelect;
