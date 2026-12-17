export function UpdateToast({ onApply }: { onApply: () => void }) {
  return (
    <button className="toast" onClick={onApply} aria-live="polite">
      A new sky is ready · Tap
    </button>
  );
}
