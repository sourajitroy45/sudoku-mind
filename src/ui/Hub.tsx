export function Hub({ onArcade }: { onArcade: () => void }) {
  return (
    <main className="screen center hub">
      <h1 className="pixel glow pulse title">SUDOKU<br />MIND</h1>
      <p className="pixel blink press">PRESS START</p>
      <button className="btn" onClick={onArcade}>ARCADE · EASY</button>
      <footer className="mono dim foot">v0.1 · early access</footer>
    </main>
  );
}
