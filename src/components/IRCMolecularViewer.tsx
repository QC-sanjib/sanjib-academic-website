import { useEffect, useRef, useState } from "react";

export default function IRCMolecularViewer() {
  const viewerRef = useRef<HTMLDivElement>(null);
  const viewerObject = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [frame, setFrame] = useState(0);
  const [totalFrames, setTotalFrames] = useState(63);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function initializeViewer() {
      try {
        const module3Dmol: any = await import("3dmol/build/3Dmol.js");
        const $3Dmol = module3Dmol.default ?? module3Dmol;

        const response = await fetch("/nh3_h_irc_trajectory.xyz");

        if (!response.ok) {
          throw new Error("Unable to load IRC trajectory file.");
        }

        const xyzData = await response.text();

        if (!active || !viewerRef.current) return;

        const viewer = $3Dmol.createViewer(viewerRef.current, {
          backgroundColor: "#101827",
          antialias: true,
          defaultcolors: $3Dmol.elementColors.Jmol,
        });

        if (!viewer) {
          throw new Error("Could not initialize 3D molecular viewer.");
        }

        viewerObject.current = viewer;

        // Load all molecular geometries as animation frames.
        viewer.addModelsAsFrames(xyzData, "xyz");

        // Apply atom and bond representation.
        viewer.setStyle(
          {},
          {
            stick: {
              radius: 0.13,
              colorscheme: "Jmol",
            },
            sphere: {
              scale: 0.32,
              colorscheme: "Jmol",
            },
          }
        );

        // Count the geometries in the XYZ trajectory.
        const lines = xyzData.trim().split(/\r?\n/);
        let count = 0;

        for (let i = 0; i < lines.length;) {
          const atoms = Number(lines[i].trim());

          if (!Number.isFinite(atoms) || atoms <= 0) break;

          count++;
          i += atoms + 2;
        }

        if (count === 0) {
          throw new Error("No valid molecular geometries found.");
        }

        if (!active) return;

        setTotalFrames(count);

        requestAnimationFrame(() => {
          if (!active) return;

          viewer.resize();
          viewer.zoomTo();
          viewer.setFrame(0);
          viewer.render();

          setLoading(false);
        });

      } catch (err) {
        console.error("IRC viewer error:", err);

        if (active) {
          setError(
            err instanceof Error ? err.message : "Molecular viewer failed."
          );
          setLoading(false);
        }
      }
    }

    initializeViewer();

    return () => {
      active = false;

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      if (viewerObject.current) {
        viewerObject.current.destroy();
        viewerObject.current = null;
      }
    };
  }, []);

  function showFrame(nextFrame: number) {
    const viewer = viewerObject.current;

    if (!viewer) return;

    const safeFrame = Math.max(
      0,
      Math.min(nextFrame, totalFrames - 1)
    );

    viewer.setFrame(safeFrame);
    viewer.render();

    setFrame(safeFrame);
  }

  function pause() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setPlaying(false);
  }

  function play() {
    if (playing || loading || error) return;

    if (frame >= totalFrames - 1) {
      showFrame(0);
    }

    setPlaying(true);

    timerRef.current = setInterval(() => {
      setFrame((current) => {
        const next = current + 1 >= totalFrames ? 0 : current + 1;

        const viewer = viewerObject.current;

        if (viewer) {
          viewer.setFrame(next);
          viewer.render();
        }

        return next;
      });
    }, 180);
  }

  function restart() {
    pause();
    showFrame(0);
  }

  return (
    <section className="irc-viewer">

      <div className="irc-stage">
        <div
          ref={viewerRef}
          className="irc-canvas"
        />

        {loading && (
          <div className="irc-message">
            Loading molecular trajectory...
          </div>
        )}

        {error && (
          <div className="irc-message irc-error">
            {error}
          </div>
        )}
      </div>

      <div className="irc-controls">

        <div className="irc-buttons">
          <button
            onClick={playing ? pause : play}
            disabled={loading || !!error}
          >
            {playing ? "Ⅱ Pause" : "▶ Play"}
          </button>

          <button
            onClick={restart}
            disabled={loading || !!error}
          >
            ↺ Restart
          </button>
        </div>

        <div className="irc-progress">
          <input
            type="range"
            min="0"
            max={totalFrames - 1}
            value={frame}
            disabled={loading || !!error}
            onChange={(event) => {
              pause();
              showFrame(Number(event.target.value));
            }}
          />
        </div>

      </div>

      <style>{`
        .irc-viewer {
          width: 100%;
          height: 100%;
          margin: 0;
          padding: 10px;
          box-sizing: border-box;
          background: #ffffff;
          border: 1px solid #ded8cf;
          border-radius: 12px;
          overflow: hidden;
        }

        .irc-stage {
          position: relative;
          width: 100%;
          height: 215px;
          overflow: hidden;
          background: #101827;
          border-radius: 9px;
        }

        .irc-canvas {
          width: 100%;
          height: 215px;
          min-height: 215px;
          background: #101827;
        }

        .irc-message {
          position: absolute;
          inset: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 15px;
          color: #ffffff;
          font-size: 13px;
          text-align: center;
          pointer-events: none;
        }

        .irc-error {
          color: #ffb4a2;
        }

        .irc-controls {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 8px;
        }

        .irc-buttons {
          display: flex;
          gap: 6px;
          flex-shrink: 0;
        }

        .irc-buttons button {
          padding: 7px 10px;
          background: #292d3b;
          color: #ffffff;
          border: none;
          border-radius: 5px;
          font-size: 11px;
          cursor: pointer;
        }

        .irc-buttons button:hover {
          background: #c96c38;
        }

        .irc-buttons button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .irc-progress {
          flex: 1;
          min-width: 0;
        }

        .irc-progress input {
          width: 100%;
          accent-color: #c96c38;
          cursor: pointer;
        }

        .irc-progress input:disabled {
          cursor: not-allowed;
        }

        @media (max-width: 480px) {
          .irc-controls {
            flex-wrap: wrap;
          }

          .irc-progress {
            width: 100%;
            flex-basis: 100%;
          }
        }
      `}</style>

    </section>
  );
}