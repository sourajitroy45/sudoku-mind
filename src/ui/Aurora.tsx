import './aurora.css';

/** The Violet Tide sky: three blurred colour blobs drifting slowly (transform-only, GPU-composited). */
export function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <i className="aurora-blob a1" />
      <i className="aurora-blob a2" />
      <i className="aurora-blob a3" />
    </div>
  );
}
