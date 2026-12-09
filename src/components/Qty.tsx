import { MAX_QTY } from '../cart/store';
export const Qty = ({ value, onChange, name }: { value: number; onChange: (n: number) => void; name: string }) => (
  <div className="qty" role="group" aria-label={`Quantity: ${name}`}>
    <button type="button" aria-label="One fewer" disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
    <input type="number" inputMode="numeric" min={1} max={MAX_QTY} value={value} aria-label={`Quantity of ${name}`} onChange={(e) => { const n = Math.floor(+e.target.value); if (n >= 1) onChange(Math.min(MAX_QTY, n)); }} />
    <button type="button" aria-label="One more" disabled={value >= MAX_QTY} onClick={() => onChange(value + 1)}>+</button>
  </div>
);
