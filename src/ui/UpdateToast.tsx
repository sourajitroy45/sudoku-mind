export function UpdateToast({ onApply }: { onApply: () => void }) {
  return (
    <button className="toast pixel glow" onClick={onApply} aria-live="polite">
      UPDATE READY · TAP
    </button>
  );
}
