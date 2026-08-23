import { useEffect, useRef, useState } from "react";
import "./App.css";

const WORLD_SIZE = 2000;
import { useEffect, useState } from "react";
import "./Game.css";

const Game = () => {
  const [intro, setIntro] = useState(true);
  const [screen, setScreen] = useState("menu");

  useEffect(() => {
    const timer = setTimeout(() => {
      setIntro(false);
    }, 3500);

    return () => clearTimeout(timer);
  }, []);

  // =========================
  // DEEBOY STUDIOS INTRO
  // =========================
  if (intro) {
    return (
      <div className="studio-intro">
        <div className="intro-line"></div>

        <h1>DEEBOY STUDIOS</h1>

        <p>PRESENTS</p>

        <div className="intro-line"></div>
      </div>
    );
  }

  // =========================
  // MAIN MENU
  // =========================
  if (screen === "menu") {
    return (
      <div className="main-menu">
        <div className="menu-content">
          <span className="menu-small">
            DEEBOY STUDIOS
          </span>

          <h1>
            <span>FPS</span>
            <strong>2026</strong>
          </h1>

          <p className="slogan">
            DISCOVER THE UNKNOWN
          </p>

          <button
            onClick={() => setScreen("game")}
          >
            PLAY
          </button>

          <button>
            SETTINGS
          </button>

          <div className="version">
            VERSION 1.0
          </div>
        </div>
      </div>
    );
  }

  // =========================
  // GAME
  // =========================
  return (
    <div className="game-screen">
      <div className="crosshair">
        +
      </div>

      <div className="hud">
        <div>
          HEALTH 100
        </div>

        <div>
          AMMO 30 / 120
        </div>
      </div>

      <div className="weapon">
        <div className="weapon-body"></div>
        <div className="weapon-barrel"></div>
      </div>
    </div>
  );
};

export default Game;

const App =() => {
  const canvasRef = useRef(null);

  const [score, setScore] = useState(0);
  const [health, setHealth] = useState(100);
  const [ammo, setAmmo] = useState(30);
  const [gameOver, setGameOver] = useState(false);

  const keys = useRef({});
  const player = useRef({
    x: WORLD_SIZE / 2,
    y: WORLD_SIZE / 2,
    angle: 0,
    speed: 4,
  });

  const enemies = useRef([
    { x: 500, y: 500, alive: true },
    { x: 1500, y: 500, alive: true },
    { x: 500, y: 1500, alive: true },
    { x: 1500, y: 1500, alive: true },
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resize();
    window.addEventListener("resize", resize);

    const down = (e) => {
      keys.current[e.key.toLowerCase()] = true;

      if (e.key.toLowerCase() === "r") {
        setAmmo(30);
      }
    };

    const up = (e) => {
      keys.current[e.key.toLowerCase()] = false;
    };

    const shoot = () => {
      if (gameOver || ammo <= 0) return;

      setAmmo((a) => a - 1);

      const p = player.current;

      enemies.current.forEach((enemy) => {
        if (!enemy.alive) return;

        const dx = enemy.x - p.x;
        const dy = enemy.y - p.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        let targetAngle = Math.atan2(dy, dx);
        let difference = targetAngle - p.angle;

        while (difference > Math.PI) difference -= Math.PI * 2;
        while (difference < -Math.PI) difference += Math.PI * 2;

        if (
          Math.abs(difference) < 0.12 &&
          distance < 800
        ) {
          enemy.alive = false;
          setScore((s) => s + 100);
        }
      });
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("mousedown", shoot);

    const gameLoop = () => {
      const p = player.current;

      if (!gameOver) {
        if (keys.current["w"]) {
          p.x += Math.cos(p.angle) * p.speed;
          p.y += Math.sin(p.angle) * p.speed;
        }

        if (keys.current["s"]) {
          p.x -= Math.cos(p.angle) * p.speed;
          p.y -= Math.sin(p.angle) * p.speed;
        }

        if (keys.current["a"]) {
          p.x += Math.cos(p.angle - Math.PI / 2) * p.speed;
          p.y += Math.sin(p.angle - Math.PI / 2) * p.speed;
        }

        if (keys.current["d"]) {
          p.x += Math.cos(p.angle + Math.PI / 2) * p.speed;
          p.y += Math.sin(p.angle + Math.PI / 2) * p.speed;
        }

        p.x = Math.max(50, Math.min(WORLD_SIZE - 50, p.x));
        p.y = Math.max(50, Math.min(WORLD_SIZE - 50, p.y));
      }

      draw(ctx, canvas);

      requestAnimationFrame(gameLoop);
    };

    const draw = (ctx, canvas) => {
      const p = player.current;

      // Sky
      const gradient = ctx.createLinearGradient(
        0,
        0,
        0,
        canvas.height
      );

      gradient.addColorStop(0, "#101820");
      gradient.addColorStop(0.55, "#34434a");
      gradient.addColorStop(1, "#111");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Ground
      ctx.fillStyle = "#242a27";
      ctx.fillRect(
        0,
        canvas.height / 2,
        canvas.width,
        canvas.height / 2
      );

      // Horizon
      ctx.fillStyle = "#171c1b";
      ctx.fillRect(
        0,
        canvas.height / 2 - 30,
        canvas.width,
        60
      );

      // Draw enemies using simple perspective
      enemies.current.forEach((enemy) => {
        if (!enemy.alive) return;

        const dx = enemy.x - p.x;
        const dy = enemy.y - p.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        let angle = Math.atan2(dy, dx) - p.angle;

        while (angle > Math.PI) angle -= Math.PI * 2;
        while (angle < -Math.PI) angle += Math.PI * 2;

        if (
          Math.abs(angle) < Math.PI / 3 &&
          distance < 1200
        ) {
          const screenX =
            canvas.width / 2 +
            (angle / (Math.PI / 3)) *
              (canvas.width / 2);

          const size =
            Math.max(30, 50000 / distance);

          const y =
            canvas.height / 2 -
            size / 2;

          // Enemy body
          ctx.fillStyle = "#161616";
          ctx.fillRect(
            screenX - size / 4,
            y + size * 0.25,
            size / 2,
            size
          );

          

          // Head
          ctx.fillStyle = "#b28b70";
          ctx.beginPath();
          ctx.arc(
            screenX,
            y + size * 0.15,
            size * 0.13,
            0,
            Math.PI * 2
          );
          ctx.fill();

          // Enemy marker
          ctx.fillStyle = "#e50914";
          ctx.font = "bold 16px Arial";
          ctx.textAlign = "center";
          ctx.fillText(
            "ENEMY",
            screenX,
            y - 10
          );
        }
      });

      // Weapon
      ctx.fillStyle = "#090909";
      ctx.fillRect(
        canvas.width / 2 - 70,
        canvas.height - 120,
        140,
        120
      );

      ctx.fillStyle = "#222";
      ctx.fillRect(
        canvas.width / 2 - 25,
        canvas.height - 220,
        50,
        150
      );

      // Crosshair
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      ctx.beginPath();
      ctx.moveTo(cx - 15, cy);
      ctx.lineTo(cx - 5, cy);

      ctx.moveTo(cx + 5, cy);
      ctx.lineTo(cx + 15, cy);

      ctx.moveTo(cx, cy - 15);
      ctx.lineTo(cx, cy - 5);

      ctx.moveTo(cx, cy + 5);
      ctx.lineTo(cx, cy + 15);

      ctx.stroke();

      // HUD
      ctx.fillStyle = "rgba(0,0,0,.65)";
      ctx.fillRect(20, 20, 250, 100);

      ctx.fillStyle = "#fff";
      ctx.font = "bold 22px Arial";

      ctx.fillText(`SCORE ${score}`, 35, 52);

      ctx.fillStyle = health > 30 ? "#20d060" : "#e50914";
      ctx.fillRect(35, 70, health * 2, 12);

      ctx.fillStyle = "#fff";
      ctx.font = "16px Arial";
      ctx.fillText(`HEALTH ${health}`, 35, 105);

      // Ammo
      ctx.font = "bold 30px Arial";
      ctx.fillText(
        `${ammo} / 120`,
        canvas.width - 150,
        canvas.height - 40
      );

      // Game title
      ctx.font = "bold 20px Arial";
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.fillText(
        "FPS 2026",
        canvas.width - 120,
        40
      );

      // Game over
      if (gameOver) {
        ctx.fillStyle = "rgba(0,0,0,.75)";
        ctx.fillRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        ctx.fillStyle = "#e50914";
        ctx.font = "bold 70px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
          "MISSION FAILED",
          canvas.width / 2,
          canvas.height / 2
        );

        ctx.fillStyle = "#fff";
        ctx.font = "22px Arial";

        ctx.fillText(
          "Refresh the page to play again",
          canvas.width / 2,
          canvas.height / 2 + 50
        );

        ctx.textAlign = "left";
      }
    };

    gameLoop();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("mousedown", shoot);
    };
  }, [ammo, gameOver]);

  return (
    <div className="game">
      <canvas ref={canvasRef} />

      <div className="controls">
        <b>W A S D</b> MOVE &nbsp; • &nbsp;
        <b>MOUSE</b> AIM &nbsp; • &nbsp;
        <b>CLICK</b> SHOOT &nbsp; • &nbsp;
        <b>R</b> RELOAD
      </div>
    </div>
  );
}

export default App;