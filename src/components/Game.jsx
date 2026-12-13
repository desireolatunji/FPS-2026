import { useEffect, useRef, useState } from "react";
import "./Game.css";

const TILE = 64;
const FOV = Math.PI / 3;
const MAX_DEPTH = 1100;

const MAP = [
  "####################",
  "#..................#",
  "#..####......##....#",
  "#..................#",
  "#....##............#",
  "#....##....####....#",
  "#..................#",
  "#..###.............#",
  "#...........###....#",
  "#..................#",
  "#....####..........#",
  "#..................#",
  "#..........####....#",
  "#..................#",
  "#....##............#",
  "#....##....###.....#",
  "#..................#",
  "#..............##..#",
  "#..................#",
  "####################",
];

const START_ENEMIES = [
  { x: 14.5, y: 2.5 },
  { x: 5.5, y: 6.5 },
  { x: 16.5, y: 7.5 },
  { x: 8.5, y: 11.5 },
  { x: 14.5, y: 14.5 },
  { x: 4.5, y: 17.5 },
  { x: 17.5, y: 17.5 },
];

const WEAPONS = [
  {
    id: "assault",
    name: "Assault",
    price: 0,
    damage: 19,
    fireRate: 115,
    mag: 30,
    reserve: 60,
  },
  {
    id: "smg",
    name: " SMG",
    price: 12000,
    damage: 30,
    fireRate: 50,
    mag: 40,
    reserve: 90
  },
  {
    id: "Rifle",
    name: " RIFLE",
    price: 25000,
    damage: 40,
    fireRate: 230,
    mag: 20,
    reserve: 120,
  },
{
    id: "Amp",
    name: "Amp",
    price: 40060,
    damage: 50,
    fireRate: 230,
    mag: 20,
    reserve: 150,
  },
  {
   id: "Bust Rifle",
   name: "Burst Rifle",
   price: 500000,
   damage: 70,
   fireRate: 360,
   mag: 40,
   reserve: 180,
  },
   {
    id: "Sniper",
    name: " Sniper",
    price: 10000000,
    damage: 700,
    fireRate: 100,
    mag: 30,
    reserve: 210,
  },
];

const clamp = (v, min, max) =>
  Math.max(min, Math.min(max, v));

const normalizeAngle = (angle) => {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
};

const Game=() =>{
  const canvasRef = useRef(null);

  const [screen, setScreen] = useState("intro");

  const [currency, setCurrency] = useState(5000);

  const [ownedWeapons, setOwnedWeapons] = useState([
    "assault",
  ]);

  const [selectedWeapon, setSelectedWeapon] =
    useState("assault");

  const [hud, setHud] = useState({
    health: 100,
    ammo: 30,
    reserve: 120,
    kills: 0,
    reloading: false,
  });

  const [settings, setSettings] = useState({
    sensitivity: 5,
    volume: 80,
    graphics: "Ultra",
    invertMouse: false,
  });

  const playerRef = useRef({
    x: 2.5 * TILE,
    y: 2.5 * TILE,
    angle: 0,
    bob: 0,
  });

  const enemiesRef = useRef([]);
  const keysRef = useRef({});
  const mouseRef = useRef({
    locked: false,
    firing: false,
  });

  const weaponRef = useRef({
    ammo: 30,
    reserve: 120,
    cooldown: 0,
    recoil: 0,
    flash: 0,
    reload: 0,
  });

  const gameRef = useRef({
    health: 100,
    kills: 0,
    hitMarker: 0,
    damageFlash: 0,
    elapsed: 0,
    running: false,
  });

  const effectsRef = useRef({
    fires: [],
    smoke: [],
    helicopters: [],
  });

  // --------------------------------
  // RANDOM CITY EFFECTS
  // --------------------------------

  const createCityEffects = () => {
    const fires = [];
    const smoke = [];
    const helicopters = [];

    for (let i = 0; i < 24; i++) {
      fires.push({
        x: (2 + Math.random() * 16) * TILE,
        y: (2 + Math.random() * 16) * TILE,
        size: 10 + Math.random() * 18,
        phase: Math.random() * 10,
      });
    }

    for (let i = 0; i < 30; i++) {
      smoke.push({
        x: (1 + Math.random() * 18) * TILE,
        y: (1 + Math.random() * 18) * TILE,
        size: 15 + Math.random() * 30,
        phase: Math.random() * 10,
      });
    }

    helicopters.push(
      {
        x: -300,
        y: 150,
        speed: 55,
        scale: 1,
      },
      {
        x: 1300,
        y: 220,
        speed: -38,
        scale: 0.8,
      }
    );

    effectsRef.current = {
      fires,
      smoke,
      helicopters,
    };
  };

  // --------------------------------
  // START GAME
  // --------------------------------

  const startGame = () => {
    const weapon = WEAPONS.find(
      (w) => w.id === selectedWeapon
    );

    playerRef.current = {
      x: 2.5 * TILE,
      y: 2.5 * TILE,
      angle: 0,
      bob: 0,
    };

    enemiesRef.current =
      START_ENEMIES.map((enemy, index) => ({
        id: index,
        x: enemy.x * TILE,
        y: enemy.y * TILE,
        health: 100,
        alive: true,
        alert: false,
        attackCooldown: Math.random() * 1000,
        walkTime: Math.random() * 10,
        strafe: Math.random() > 0.5 ? 1 : -1,
      }));

    weaponRef.current = {
      ammo: weapon.mag,
      reserve: weapon.reserve,
      cooldown: 0,
      recoil: 0,
      flash: 0,
      reload: 0,
    };

    gameRef.current = {
      health: 100,
      kills: 0,
      hitMarker: 0,
      damageFlash: 0,
      elapsed: 0,
      running: true,
    };

    createCityEffects();

    setHud({
      health: 100,
      ammo: weapon.mag,
      reserve: weapon.reserve,
      kills: 0,
      reloading: false,
    });

    setScreen("game");

    setTimeout(() => {
      canvasRef.current?.requestPointerLock();
    }, 150);
  };

  // --------------------------------
  // INTRO
  // --------------------------------

  useEffect(() => {
    if (screen !== "intro") return;

    const timer = setTimeout(() => {
      setScreen("menu");
    }, 3500);

    return () => clearTimeout(timer);
  }, [screen]);

  // --------------------------------
  // KEYBOARD
  // --------------------------------

  useEffect(() => {
    const down = (event) => {
      keysRef.current[event.code] = true;

      if (event.code === "Escape") {
        if (screen === "game") {
          document.exitPointerLock?.();
          setScreen("pause");
        }
      }

      if (event.code === "KeyR" && screen === "game") {
        reload();
      }
    };

    const up = (event) => {
      keysRef.current[event.code] = false;
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [screen]);

  // --------------------------------
  // MOUSE
  // --------------------------------

  useEffect(() => {
    const move = (event) => {
      if (screen !== "game") return;
      if (!mouseRef.current.locked) return;

      const sensitivity =
        settings.sensitivity * 0.00055;

      playerRef.current.angle +=
        event.movementX * sensitivity;
    };

    const pointerLock = () => {
      mouseRef.current.locked =
        document.pointerLockElement ===
        canvasRef.current;
    };

    window.addEventListener("mousemove", move);

    document.addEventListener(
      "pointerlockchange",
      pointerLock
    );

    return () => {
      window.removeEventListener("mousemove", move);

      document.removeEventListener(
        "pointerlockchange",
        pointerLock
      );
    };
  }, [screen, settings.sensitivity]);

  // --------------------------------
  // WALL
  // --------------------------------

  const isWall = (x, y) => {
    const gx = Math.floor(x / TILE);
    const gy = Math.floor(y / TILE);

    if (
      gy < 0 ||
      gy >= MAP.length ||
      gx < 0 ||
      gx >= MAP[0].length
    ) {
      return true;
    }

    return MAP[gy][gx] === "#";
  };

  // --------------------------------
  // RELOAD
  // --------------------------------

  const reload = () => {
    const weapon = weaponRef.current;

    if (weapon.reload > 0) return;
    if (weapon.ammo >= 30) return;
    if (weapon.reserve <= 0) return;

    weapon.reload = 1000;

    setHud((old) => ({
      ...old,
      reloading: true,
    }));
  };

  // --------------------------------
  // GUN SOUND
  // --------------------------------

  const playGunSound = () => {
    try {
      const AudioContext =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!AudioContext) return;

      const audio = new AudioContext();

      const oscillator =
        audio.createOscillator();

      const gain =
        audio.createGain();

      oscillator.type = "sawtooth";

      oscillator.frequency.setValueAtTime(
        130,
        audio.currentTime
      );

      oscillator.frequency.exponentialRampToValueAtTime(
        38,
        audio.currentTime + 0.11
      );

      gain.gain.setValueAtTime(
        Math.min(settings.volume / 100, 0.7),
        audio.currentTime
      );

      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audio.currentTime + 0.13
      );

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start();
      oscillator.stop(
        audio.currentTime + 0.14
      );
    } catch {
      // Audio unavailable.
    }
  };

  // --------------------------------
  // SHOOT
  // --------------------------------

  const shoot = () => {
    const weapon = weaponRef.current;

    if (screen !== "game") return;
    if (!gameRef.current.running) return;
    if (weapon.reload > 0) return;
    if (weapon.cooldown > 0) return;

    const currentWeapon =
      WEAPONS.find(
        (w) => w.id === selectedWeapon
      ) || WEAPONS[0];

    if (weapon.ammo <= 0) {
      reload();
      return;
    }

    weapon.ammo -= 1;
    weapon.cooldown =
      currentWeapon.fireRate;
    weapon.flash = 70;
    weapon.recoil = 13;

    playGunSound();

    const player = playerRef.current;

    let target = null;
    let targetDistance = Infinity;

    for (const enemy of enemiesRef.current) {
      if (!enemy.alive) continue;

      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;

      const distance = Math.hypot(dx, dy);

      let difference =
        Math.atan2(dy, dx) -
        player.angle;

      difference =
        normalizeAngle(difference);

      const aimTolerance =
        Math.max(
          0.035,
          180 /
            Math.max(distance, 180) *
            0.045
        );

      if (
        Math.abs(difference) <
          aimTolerance &&
        distance < targetDistance
      ) {
        target = enemy;
        targetDistance = distance;
      }
    }

    if (target) {
      target.health -=
        currentWeapon.damage;

      target.alert = true;

      gameRef.current.hitMarker = 150;

      if (target.health <= 0) {
        target.alive = false;
        gameRef.current.kills += 1;

        // Reward YES LIMA
        setCurrency(
          (money) => money + 250
        );
      }
    }

    setHud((old) => ({
      ...old,
      ammo: weapon.ammo,
      kills: gameRef.current.kills,
    }));
  };

  // --------------------------------
  // PLAYER
  // --------------------------------

  const updatePlayer = (delta) => {
    const player = playerRef.current;
    const keys = keysRef.current;

    let forward = 0;
    let strafe = 0;

    if (keys.KeyW) forward += 1;
    if (keys.KeyS) forward -= 1;
    if (keys.KeyD) strafe += 1;
    if (keys.KeyA) strafe -= 1;

    const moving =
      forward !== 0 ||
      strafe !== 0;

    if (!moving) return;

    const sprint =
      keys.ShiftLeft ||
      keys.ShiftRight;

    const speed =
      (sprint ? 250 : 155) * delta;

    const length =
      Math.hypot(
        forward,
        strafe
      );

    forward /= length;
    strafe /= length;

    const cos =
      Math.cos(player.angle);

    const sin =
      Math.sin(player.angle);

    const dx =
      (cos * forward -
        sin * strafe) *
      speed;

    const dy =
      (sin * forward +
        cos * strafe) *
      speed;

    const radius = 18;

    if (
      !isWall(
        player.x +
          dx +
          Math.sign(dx) *
            radius,
        player.y
      )
    ) {
      player.x += dx;
    }

    if (
      !isWall(
        player.x,
        player.y +
          dy +
          Math.sign(dy) *
            radius
      )
    ) {
      player.y += dy;
    }

    player.bob +=
      delta *
      (sprint ? 13 : 9);
  };

  // --------------------------------
  // REALISTIC ENEMY AI
  // --------------------------------

  const updateEnemies = (delta) => {
    const player =
      playerRef.current;

    for (
      const enemy of enemiesRef.current
    ) {
      if (!enemy.alive) continue;

      const dx =
        player.x - enemy.x;

      const dy =
        player.y - enemy.y;

      const distance =
        Math.hypot(dx, dy);

      enemy.attackCooldown -=
        delta * 1000;

      enemy.walkTime += delta;

      if (distance < 700) {
        enemy.alert = true;
      }

      if (
        enemy.alert &&
        distance > 125 &&
        distance < 850
      ) {
        const speed =
          32 +
          Math.sin(
            enemy.walkTime * 3
          ) *
            7;

        const nx = dx / distance;
        const ny = dy / distance;

        // Slight tactical strafing
        const strafeX =
          -ny *
          enemy.strafe *
          Math.sin(
            enemy.walkTime * 1.4
          ) *
          12;

        const strafeY =
          nx *
          enemy.strafe *
          Math.sin(
            enemy.walkTime * 1.4
          ) *
          12;

        const moveX =
          (nx * speed +
            strafeX) *
          delta;

        const moveY =
          (ny * speed +
            strafeY) *
          delta;

        if (
          !isWall(
            enemy.x + moveX,
            enemy.y
          )
        ) {
          enemy.x += moveX;
        }

        if (
          !isWall(
            enemy.x,
            enemy.y + moveY
          )
        ) {
          enemy.y += moveY;
        }
      }

      if (
        enemy.alert &&
        distance < 330 &&
        enemy.attackCooldown <= 0
      ) {
        gameRef.current.health -= 6;

        gameRef.current.damageFlash =
          180;

        enemy.attackCooldown = 900;

        if (
          gameRef.current.health <=
          0
        ) {
          gameRef.current.health = 0;
          gameRef.current.running =
            false;

          document.exitPointerLock?.();

          setScreen("gameover");
        }
      }
    }
  };

  // --------------------------------
  // RAYCAST
  // --------------------------------

  const castRay = (
    ctx,
    canvas,
    angle,
    column,
    columns
  ) => {
    const player =
      playerRef.current;

    let distance = 0;

    while (
      distance < MAX_DEPTH
    ) {
      const x =
        player.x +
        Math.cos(angle) *
          distance;

      const y =
        player.y +
        Math.sin(angle) *
          distance;

      if (isWall(x, y)) {
        const corrected =
          distance *
          Math.cos(
            angle -
              player.angle
          );

        const wallHeight =
          (TILE *
            canvas.height *
            0.9) /
          Math.max(
            corrected,
            1
          );

        const top =
          canvas.height / 2 -
          wallHeight / 2;

        const bottom =
          canvas.height / 2 +
          wallHeight / 2;

        const darkness =
          clamp(
            1 -
              corrected /
                MAX_DEPTH,
            0.15,
            1
          );

        const gradient =
          ctx.createLinearGradient(
            0,
            top,
            0,
            bottom
          );

        gradient.addColorStop(
          0,
          `rgba(82,88,91,${darkness})`
        );

        gradient.addColorStop(
          0.45,
          `rgba(120,120,112,${darkness})`
        );

        gradient.addColorStop(
          1,
          `rgba(38,36,32,${darkness})`
        );

        ctx.fillStyle =
          gradient;

        const width =
          canvas.width /
            columns +
          1;

        ctx.fillRect(
          column,
          top,
          width,
          bottom -
            top
        );

        return corrected;
      }

      distance += 4;
    }

    return MAX_DEPTH;
  };

  // --------------------------------
  // CITY SKYLINE
  // --------------------------------

  const drawCitySkyline = (
    ctx,
    canvas
  ) => {
    const horizon =
      canvas.height * 0.48;

    const buildings = [
      {
        x: 0.02,
        w: 0.09,
        h: 0.20,
      },
      {
        x: 0.12,
        w: 0.12,
        h: 0.31,
      },
      {
        x: 0.26,
        w: 0.08,
        h: 0.18,
      },
      {
        x: 0.35,
        w: 0.14,
        h: 0.28,
      },
      {
        x: 0.52,
        w: 0.09,
        h: 0.23,
      },
      {
        x: 0.64,
        w: 0.13,
        h: 0.33,
      },
      {
        x: 0.80,
        w: 0.08,
        h: 0.20,
      },
      {
        x: 0.89,
        w: 0.11,
        h: 0.29,
      },
    ];

    for (
      const building of buildings
    ) {
      const x =
        canvas.width *
        building.x;

      const width =
        canvas.width *
        building.w;

      const height =
        canvas.height *
        building.h;

      ctx.fillStyle =
        "rgba(24,27,28,.92)";

      ctx.fillRect(
        x,
        horizon - height,
        width,
        height
      );

      // Windows
      ctx.fillStyle =
        "rgba(255,175,70,.32)";

      const rows = 5;
      const cols = 3;

      for (
        let r = 0;
        r < rows;
        r++
      ) {
        for (
          let c = 0;
          c < cols;
          c++
        ) {
          if (
            Math.random() >
            0.28
          ) {
            ctx.fillRect(
              x +
                8 +
                c *
                  (width /
                    cols),
              horizon -
                height +
                12 +
                r *
                  (height /
                    rows),
              5,
              8
            );
          }
        }
      }
    }
  };

  // --------------------------------
  // FIRE + SMOKE
  // --------------------------------

  const drawCityEffects = (
    ctx,
    canvas,
    time
  ) => {
    const effects =
      effectsRef.current;

    // Distant fire on skyline
    for (
      const fire of effects.fires
    ) {
      const flicker =
        Math.sin(
          time * 0.008 +
            fire.phase
        ) *
        4;

      const x =
        canvas.width *
          (0.1 +
            ((fire.x / TILE) %
              18) /
              20);

      const y =
        canvas.height *
        (0.43 +
          ((fire.y / TILE) %
            6) /
            25);

      const radius =
        fire.size +
        flicker;

      const gradient =
        ctx.createRadialGradient(
          x,
          y,
          1,
          x,
          y,
          radius * 2
        );

      gradient.addColorStop(
        0,
        "rgba(255,230,130,.95)"
      );

      gradient.addColorStop(
        0.25,
        "rgba(255,120,25,.85)"
      );

      gradient.addColorStop(
        0.65,
        "rgba(210,40,5,.35)"
      );

      gradient.addColorStop(
        1,
        "rgba(0,0,0,0)"
      );

      ctx.fillStyle =
        gradient;

      ctx.beginPath();

      ctx.arc(
        x,
        y,
        radius * 2,
        0,
        Math.PI * 2
      );

      ctx.fill();

      ctx.fillStyle =
        "rgba(255,100,15,.85)";

      ctx.beginPath();

      ctx.arc(
        x,
        y + 5,
        radius * 0.55,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    // Smoke
    for (
      const puff of effects.smoke
    ) {
      const rise =
        ((time * 0.015 +
          puff.phase) %
          80);

      const x =
        canvas.width *
        (0.05 +
          ((puff.x / TILE) %
            18) /
            20);

      const y =
        canvas.height *
          0.45 -
        rise;

      ctx.fillStyle =
        `rgba(35,35,32,${
          0.07 +
          (1 -
            rise /
              80) *
            0.10
        })`;

      ctx.beginPath();

      ctx.arc(
        x,
        y,
        puff.size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    // Flying helicopters
    for (
      const heli of effects.helicopters
    ) {
      heli.x +=
        heli.speed * 0.016;

      if (
        heli.x < -400
      ) {
        heli.x = canvas.width + 300;
      }

      if (
        heli.x >
        canvas.width + 400
      ) {
        heli.x = -300;
      }

      const x = heli.x;
      const y = heli.y;

      ctx.save();

      ctx.translate(x, y);
      ctx.scale(
        heli.scale,
        heli.scale
      );

      // Searchlight
      ctx.fillStyle =
        "rgba(255,240,170,.08)";

      ctx.beginPath();

      ctx.moveTo(0, 35);
      ctx.lineTo(
        -55,
        canvas.height
      );
      ctx.lineTo(
        55,
        canvas.height
      );
      ctx.closePath();

      ctx.fill();

      // Body
      ctx.fillStyle =
        "#181c1d";

      ctx.beginPath();

      ctx.ellipse(
        0,
        0,
        48,
        17,
        0,
        0,
        Math.PI * 2
      );

      ctx.fill();

      // Tail
      ctx.fillRect(
        38,
        -5,
        55,
        8
      );

      // Rotor
      ctx.strokeStyle =
        "rgba(210,215,210,.65)";

      ctx.lineWidth = 3;

      ctx.beginPath();

      ctx.moveTo(
        -65,
        -20
      );

      ctx.lineTo(
        65,
        -20
      );

      ctx.stroke();

      ctx.restore();
    }
  };

  // --------------------------------
  // ENEMIES
  // --------------------------------

  const drawEnemies = (
    ctx,
    canvas,
    depthBuffer
  ) => {
    const player =
      playerRef.current;

    const visible = [];

    for (
      const enemy of enemiesRef.current
    ) {
      if (!enemy.alive)
        continue;

      const dx =
        enemy.x -
        player.x;

      const dy =
        enemy.y -
        player.y;

      const distance =
        Math.hypot(dx, dy);

      let angle =
        Math.atan2(
          dy,
          dx
        ) -
        player.angle;

      angle =
        normalizeAngle(angle);

      if (
        Math.abs(angle) <
        FOV / 2
      ) {
        visible.push({
          enemy,
          distance,
          angle,
        });
      }
    }

    visible.sort(
      (a, b) =>
        b.distance -
        a.distance
    );

    for (
      const item of visible
    ) {
      const {
        enemy,
        distance,
        angle,
      } = item;

      const screenX =
        canvas.width / 2 +
        Math.tan(angle) *
          (canvas.width *
            0.92);

      const height =
        (TILE *
          canvas.height *
          0.82) /
        Math.max(
          distance,
          1
        );

      const width =
        height * 0.42;

      const top =
        canvas.height / 2 -
        height / 2;

      const left =
        screenX -
        width / 2;

      if (
        screenX <
          -width ||
        screenX >
          canvas.width +
            width
      ) {
        continue;
      }

      const centerColumn =
        Math.floor(
          clamp(
            screenX,
            0,
            canvas.width - 1
          )
        );

      if (
        depthBuffer[
          centerColumn
        ] &&
        distance >
          depthBuffer[
            centerColumn
          ] +
            30
      ) {
        continue;
      }

      // Shadow
      ctx.fillStyle =
        "rgba(0,0,0,.45)";

      ctx.beginPath();

      ctx.ellipse(
        screenX,
        canvas.height / 2 +
          height *
            0.48,
        width * 0.55,
        height * 0.08,
        0,
        0,
        Math.PI * 2
      );

      ctx.fill();

      // Legs
      ctx.fillStyle =
        "#171d1c";

      ctx.fillRect(
        screenX -
          width * 0.28,
        top +
          height * 0.70,
        width * 0.22,
        height * 0.28
      );

      ctx.fillRect(
        screenX +
          width * 0.06,
        top +
          height * 0.70,
        width * 0.22,
        height * 0.28
      );

      // Head
      const headRadius =
        width * 0.25;

      const headY =
        top +
        height * 0.18;

      const headGradient =
        ctx.createRadialGradient(
          screenX -
            headRadius *
              0.3,
          headY -
            headRadius *
              0.3,
          1,
          screenX,
          headY,
          headRadius
        );

      headGradient.addColorStop(
        0,
        "#c99872"
      );

      headGradient.addColorStop(
        1,
        "#543a2b"
      );

      ctx.fillStyle =
        headGradient;

      ctx.beginPath();

      ctx.arc(
        screenX,
        headY,
        headRadius,
        0,
        Math.PI * 2
      );

      ctx.fill();

      // Helmet
      ctx.fillStyle =
        "#202727";

      ctx.beginPath();

      ctx.arc(
        screenX,
        headY -
          headRadius *
            0.15,
        headRadius *
          1.08,
        Math.PI,
        Math.PI * 2
      );

      ctx.fill();

      // Body armor
      const bodyGradient =
        ctx.createLinearGradient(
          left,
          0,
          left + width,
          0
        );

      bodyGradient.addColorStop(
        0,
        "#0c1111"
      );

      bodyGradient.addColorStop(
        0.5,
        "#3c4641"
      );

      bodyGradient.addColorStop(
        1,
        "#0d1211"
      );

      ctx.fillStyle =
        bodyGradient;

      ctx.fillRect(
        left,
        top +
          height * 0.3,
        width,
        height * 0.42
      );

      // Armor plate
      ctx.fillStyle =
        "rgba(170,180,170,.2)";

      ctx.fillRect(
        screenX -
          width * 0.25,
        top +
          height * 0.40,
        width * 0.5,
        height * 0.15
      );

      // Weapon
      ctx.fillStyle =
        "#080909";

      ctx.fillRect(
        screenX +
          width * 0.18,
        top +
          height * 0.45,
        width * 0.62,
        height * 0.07
      );

      // Alert marker
      if (enemy.alert) {
        ctx.fillStyle =
          "#e33";

        ctx.fillRect(
          screenX -
            width * 0.2,
          top - 12,
          width * 0.4,
          4
        );
      }

      // Health
      ctx.fillStyle =
        "#050505";

      ctx.fillRect(
        left,
        top - 24,
        width,
        6
      );

      ctx.fillStyle =
        "#d71920";

      ctx.fillRect(
        left,
        top - 24,
        width *
          clamp(
            enemy.health /
              100,
            0,
            1
          ),
        6
      );
    }
  };

  // --------------------------------
  // WEAPON
  // --------------------------------

  const drawWeapon = (
    ctx,
    canvas
  ) => {
    const weapon =
      weaponRef.current;

    const sway =
      Math.sin(
        playerRef.current.bob
      ) * 4;

    const recoil =
      weapon.recoil;

    const cx =
      canvas.width / 2 +
      sway;

    const baseY =
      canvas.height +
      45 -
      recoil;

    const skin =
      "#8f654e";

    // Arms
    ctx.fillStyle = skin;

    ctx.beginPath();

    ctx.roundRect(
      cx - 170,
      baseY - 90,
      65,
      190,
      22
    );

    ctx.fill();

    ctx.beginPath();

    ctx.roundRect(
      cx + 105,
      baseY - 90,
      65,
      190,
      22
    );

    ctx.fill();

    // Weapon receiver
    const gunGradient =
      ctx.createLinearGradient(
        cx - 110,
        0,
        cx + 110,
        0
      );

    gunGradient.addColorStop(
      0,
      "#050505"
    );

    gunGradient.addColorStop(
      0.3,
      "#444"
    );

    gunGradient.addColorStop(
      0.5,
      "#111"
    );

    gunGradient.addColorStop(
      0.8,
      "#383838"
    );

    gunGradient.addColorStop(
      1,
      "#040404"
    );

    ctx.fillStyle =
      gunGradient;

    ctx.beginPath();

    ctx.moveTo(
      cx - 105,
      baseY
    );

    ctx.lineTo(
      cx - 78,
      baseY - 190
    );

    ctx.lineTo(
      cx + 78,
      baseY - 190
    );

    ctx.lineTo(
      cx + 105,
      baseY
    );

    ctx.closePath();

    ctx.fill();

    // Magazine
    ctx.fillStyle =
      "#171717";

    ctx.beginPath();

    ctx.moveTo(
      cx - 45,
      baseY - 30
    );

    ctx.lineTo(
      cx + 10,
      baseY - 30
    );

    ctx.lineTo(
      cx + 25,
      baseY + 100
    );

    ctx.lineTo(
      cx - 35,
      baseY + 100
    );

    ctx.closePath();

    ctx.fill();

    // Barrel
    ctx.fillStyle =
      "#080808";

    ctx.fillRect(
      cx - 27,
      baseY - 330,
      54,
      155
    );

    // Sight
    ctx.fillStyle =
      "#050505";

    ctx.fillRect(
      cx - 22,
      baseY - 230,
      44,
      32
    );

    ctx.fillStyle =
      "#9aaa9a";

    ctx.fillRect(
      cx - 3,
      baseY - 226,
      6,
      24
    );

    // Flash
    if (weapon.flash > 0) {
      const size =
        35 +
        Math.random() * 25;

      const gradient =
        ctx.createRadialGradient(
          cx,
          baseY - 340,
          3,
          cx,
          baseY - 340,
          size
        );

      gradient.addColorStop(
        0,
        "rgba(255,255,210,1)"
      );

      gradient.addColorStop(
        0.35,
        "rgba(255,180,40,.9)"
      );

      gradient.addColorStop(
        1,
        "rgba(255,60,0,0)"
      );

      ctx.fillStyle =
        gradient;

      ctx.beginPath();

      ctx.arc(
        cx,
        baseY - 340,
        size,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }
  };

  // --------------------------------
  // MINIMAP
  // --------------------------------

  const drawMinimap = (
    ctx
  ) => {
    const size = 150;
    const x = 25;
    const y = 25;
    const cell =
      size /
      MAP.length;

    ctx.save();

    ctx.fillStyle =
      "rgba(0,0,0,.68)";

    ctx.fillRect(
      x,
      y,
      size,
      size
    );

    for (
      let row = 0;
      row < MAP.length;
      row++
    ) {
      for (
        let col = 0;
        col <
        MAP[row].length;
        col++
      ) {
        if (
          MAP[row][col] ===
          "#"
        ) {
          ctx.fillStyle =
            "#69706c";

          ctx.fillRect(
            x +
              col *
                cell,
            y +
              row *
                cell,
            cell + 1,
            cell + 1
          );
        }
      }
    }

    const player =
      playerRef.current;

    const px =
      x +
      (player.x /
        TILE) *
        cell;

    const py =
      y +
      (player.y /
        TILE) *
        cell;

    ctx.fillStyle =
      "#32e0c0";

    ctx.beginPath();

    ctx.arc(
      px,
      py,
      4,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
  };

  // --------------------------------
  // GAME LOOP
  // --------------------------------

  useEffect(() => {
    if (screen !== "game")
      return;

    const canvas =
      canvasRef.current;

    if (!canvas)
      return;

    const ctx =
      canvas.getContext(
        "2d"
      );

    let frame;

    let previous =
      performance.now();

    const resize = () => {
      canvas.width =
        window.innerWidth;

      canvas.height =
        window.innerHeight;
    };

    resize();

    window.addEventListener(
      "resize",
      resize
    );

    const loop = (time) => {
      const delta =
        Math.min(
          (time -
            previous) /
            1000,
          0.05
        );

      previous = time;

      const game =
        gameRef.current;

      const weapon =
        weaponRef.current;

      game.elapsed +=
        delta;

      weapon.cooldown =
        Math.max(
          0,
          weapon.cooldown -
            delta * 1000
        );

      weapon.flash =
        Math.max(
          0,
          weapon.flash -
            delta * 1000
        );

      weapon.recoil =
        Math.max(
          0,
          weapon.recoil -
            delta * 35
        );

      game.hitMarker =
        Math.max(
          0,
          game.hitMarker -
            delta * 1000
        );

      game.damageFlash =
        Math.max(
          0,
          game.damageFlash -
            delta * 1000
        );

      if (
        weapon.reload > 0
      ) {
        weapon.reload -=
          delta * 1000;

        if (
          weapon.reload <=
          0
        ) {
          const needed =
            30 -
            weapon.ammo;

          const amount =
            Math.min(
              needed,
              weapon.reserve
            );

          weapon.ammo +=
            amount;

          weapon.reserve -=
            amount;

          setHud((old) => ({
            ...old,
            ammo:
              weapon.ammo,
            reserve:
              weapon.reserve,
            reloading:
              false,
          }));
        }
      }

      if (game.running) {
        updatePlayer(
          delta
        );

        updateEnemies(
          delta
        );

        if (
          mouseRef.current
            .firing &&
          mouseRef.current
            .locked
        ) {
          shoot();
        }

        const alive =
          enemiesRef.current.filter(
            (enemy) =>
              enemy.alive
          ).length;

        if (
          alive === 0 &&
          enemiesRef.current
            .length > 0
        ) {
          game.running =
            false;

          document.exitPointerLock?.();

          setScreen(
            "victory"
          );
        }

        setHud((old) => ({
          ...old,
          health:
            Math.ceil(
              game.health
            ),
          ammo:
            weapon.ammo,
          reserve:
            weapon.reserve,
          kills:
            game.kills,
          reloading:
            weapon.reload >
            0,
        }));
      }

      // SKY
      const horizon =
        canvas.height *
        0.48;

      const sky =
        ctx.createLinearGradient(
          0,
          0,
          0,
          horizon
        );

      sky.addColorStop(
        0,
        "#071019"
      );

      sky.addColorStop(
        0.55,
        "#43535b"
      );

      sky.addColorStop(
        1,
        "#8d806c"
      );

      ctx.fillStyle =
        sky;

      ctx.fillRect(
        0,
        0,
        canvas.width,
        horizon
      );

      drawCitySkyline(
        ctx,
        canvas
      );

      // GROUND
      const ground =
        ctx.createLinearGradient(
          0,
          horizon,
          0,
          canvas.height
        );

      ground.addColorStop(
        0,
        "#55564c"
      );

      ground.addColorStop(
        0.5,
        "#292923"
      );

      ground.addColorStop(
        1,
        "#0e100f"
      );

      ctx.fillStyle =
        ground;

      ctx.fillRect(
        0,
        horizon,
        canvas.width,
        canvas.height -
          horizon
      );

      // Road lines
      ctx.strokeStyle =
        "rgba(180,175,150,.12)";

      ctx.lineWidth = 3;

      for (
        let i = 0;
        i < 10;
        i++
      ) {
        const roadY =
          horizon +
          i *
            55;

        ctx.beginPath();

        ctx.moveTo(
          canvas.width *
            0.35 -
            i * 50,
          roadY
        );

        ctx.lineTo(
          canvas.width *
            0.65 +
            i * 50,
          roadY
        );

        ctx.stroke();
      }

      // City fire/smoke/helicopters
      drawCityEffects(
        ctx,
        canvas,
        time
      );

      // Walls
      const columns =
        Math.min(
          500,
          Math.floor(
            canvas.width /
              2
          )
        );

      const depthBuffer =
        new Array(
          columns
        );

      for (
        let i = 0;
        i < columns;
        i++
      ) {
        const cameraX =
          i /
            columns -
          0.5;

        const angle =
          playerRef.current
            .angle +
          cameraX * FOV;

        depthBuffer[i] =
          castRay(
            ctx,
            canvas,
            angle,
            i *
              (canvas.width /
                columns),
            columns
          );
      }

      drawEnemies(
        ctx,
        canvas,
        depthBuffer
      );

      drawWeapon(
        ctx,
        canvas
      );

      drawMinimap(
        ctx
      );

      // CROSSHAIR HIT
      if (
        game.hitMarker > 0
      ) {
        ctx.strokeStyle =
          "white";

        ctx.lineWidth = 3;

        const cx =
          canvas.width /
          2;

        const cy =
          canvas.height /
          2;

        ctx.beginPath();

        ctx.moveTo(
          cx - 8,
          cy - 8
        );

        ctx.lineTo(
          cx - 2,
          cy - 2
        );

        ctx.moveTo(
          cx + 8,
          cy - 8
        );

        ctx.lineTo(
          cx + 2,
          cy - 2
        );

        ctx.moveTo(
          cx - 8,
          cy + 8
        );

        ctx.lineTo(
          cx - 2,
          cy + 2
        );

        ctx.moveTo(
          cx + 8,
          cy + 8
        );

        ctx.lineTo(
          cx + 2,
          cy + 2
        );

        ctx.stroke();
      }

      // DAMAGE
      if (
        game.damageFlash >
        0
      ) {
        ctx.fillStyle =
          `rgba(220,0,0,${
            game.damageFlash /
            900
          })`;

        ctx.fillRect(
          0,
          0,
          canvas.width,
          canvas.height
        );
      }

      frame =
        requestAnimationFrame(
          loop
        );
    };

    frame =
      requestAnimationFrame(
        loop
      );

    return () => {
      cancelAnimationFrame(
        frame
      );

      window.removeEventListener(
        "resize",
        resize
      );
    };
  }, [
    screen,
    settings.sensitivity,
    selectedWeapon,
  ]);

  // --------------------------------
  // MOUSE
  // --------------------------------

  const handleMouseDown = () => {
    if (screen !== "game")
      return;

    if (
      !mouseRef.current.locked
    ) {
      canvasRef.current?.requestPointerLock();
      return;
    }

    mouseRef.current.firing =
      true;

    shoot();
  };

  const handleMouseUp = () => {
    mouseRef.current.firing =
      false;
  };

  // --------------------------------
  // INTRO
  // --------------------------------

  if (screen === "intro") {
    return (
      <div className="studio-intro">
        <div className="intro-glow" />
        <div className="intro-line" />

        <h1>
          DEEBOY STUDIOS
        </h1>

        <p>PRESENTS</p>

        <div className="intro-line" />
      </div>
    );
  }

  // --------------------------------
  // MENU
  // --------------------------------

  if (screen === "menu") {
    return (
      <div className="main-menu">
        <div className="menu-noise" />

        <div className="menu-content">
          <div className="menu-small">
            DEEBOY STUDIOS
          </div>

          <div className="currency">
            💲  LIMA:{" "}
            <strong>
              {currency.toLocaleString()}
            </strong>
          </div>

          <h1>
            FPS
            <strong>2026</strong>
          </h1>

          <p className="slogan">
            DISCOVER THE UNKNOWN
          </p>

          <button
            onClick={startGame}
          >
             PLAY MISSION
          </button>

          <button
            onClick={() =>
              setScreen(
                "missions"
              )
            }
          >
             MISSIONS
          </button>

          <button
            onClick={() =>
              setScreen(
                "weapons"
              )
            }
          >
             BUY WEAPONS
          </button>

          <button
            onClick={() =>
              setScreen(
                "multiplayer"
              )
            }
          >
             MULTIPLAYER
          </button>

          <button
            onClick={() =>
              setScreen(
                "settings"
              )
            }
          >
             SETTINGS
          </button>

          <button
            onClick={() =>
              window.close()
            }
          >
             QUIT GAME
          </button>

          <div className="menu-info">
            PC • KEYBOARD + MOUSE  
          </div>

          
          <div className="menu-info">
           Controller  players we are working on the controller controls
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------
  // WEAPON SHOP
  // --------------------------------

  if (screen === "weapons") {
    return (
      <div className="overlay-screen weapon-screen">
        <div className="result-box weapon-shop">
          <span>
            FPS 2026 ARMORY
          </span>

          <h1>
            WEAPON SHOP
          </h1>

          <p className="shop-money">
            💲 LIMA:{" "}
            <strong>
              {currency.toLocaleString()}
            </strong>
          </p>

          {WEAPONS.map(
            (weapon) => {
              const owned =
                ownedWeapons.includes(
                  weapon.id
                );

              const selected =
                selectedWeapon ===
                weapon.id;

              return (
                <div
                  className="weapon-card"
                  key={
                    weapon.id
                  }
                >
                  <div>
                    <h2>
                      {weapon.name}
                    </h2>

                    <p>
                      DAMAGE{" "}
                      {weapon.damage}
                    </p>

                    <p>
                      MAG{" "}
                      {weapon.mag}
                    </p>
                  </div>

                  {owned ? (
                    <button
                      onClick={() =>
                        setSelectedWeapon(
                          weapon.id
                        )
                      }
                    >
                      {selected
                        ? "EQUIPPED"
                        : "EQUIP"}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        if (
                          currency >=
                          weapon.price
                        ) {
                          setCurrency(
                            (money) =>
                              money -
                              weapon.price
                          );

                          setOwnedWeapons(
                            (old) => [
                              ...old,
                              weapon.id,
                            ]
                          );

                          setSelectedWeapon(
                            weapon.id
                          );
                        } else {
                          alert(
                            "NOT ENOUGH  LIMA."
                          );
                        }
                      }}
                    >
                      BUY $
                      {weapon.price.toLocaleString()}
                    </button>
                  )}
                </div>
              );
            }
          )}

          <button
            onClick={() =>
              setScreen(
                "menu"
              )
            }
          >
            BACK
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------
  // MISSIONS
  // --------------------------------

  if (screen === "missions") {
    return (
      <div className="overlay-screen">
        <div className="result-box mission-box">
          <span>
            FPS 2026 CAMPAIGN
          </span>

          <h1>
            MISSIONS
          </h1>

          <div className="mission-card">
            <strong>
              01
            </strong>

            <div>
              <h2>
                OPERATION NIGHTFALL
              </h2>

              <p>
                SECURE THE CITY
                BATTLEFIELD
              </p>
            </div>
          </div>

          <div className="mission-card">
            <strong>
              02 comming soon
            </strong>

            <div>
              <h2>
                BROKEN SIGNAL comming soon
              </h2>

              <p>
                LOCATE THE ENEMY   comming soon
              </p>
            </div>
          </div>

          <div className="mission-card">
            <strong>
              03    comming soon
            </strong>

            <div>
              <h2>
                UNKNOWN TERRITORY       comming soon
              </h2>

              <p>
                DISCOVER WHAT
                LIES AHEAD        comming soon
              </p>
            </div>
          </div>

          <button
            onClick={
              startGame
            }
          >
            START OPERATION
          </button>

          <button
            onClick={() =>
              setScreen(
                "menu"
              )
            }
          >
            BACK
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------
  // SETTINGS
  // --------------------------------

  if (screen === "settings") {
    return (
      <div className="settings-screen">
        <div className="settings-panel">
          <div className="settings-header">
            <span>
              FPS 2026
            </span>

            <h1>
              SETTINGS
            </h1>
          </div>

          <div className="setting-row">
            <label>
              MOUSE
              SENSITIVITY
              <strong>
                {
                  settings.sensitivity
                }
              </strong>
            </label>

            <input
              type="range"
              min="1"
              max="10"
              value={
                settings.sensitivity
              }
              onChange={(e) =>
                setSettings(
                  {
                    ...settings,
                    sensitivity:
                      Number(
                        e.target
                          .value
                      ),
                  }
                )
              }
            />
          </div>

          <div className="setting-row">
            <label>
              MASTER VOLUME
              <strong>
                {
                  settings.volume
                }
                %
              </strong>
            </label>

            <input
              type="range"
              min="0"
              max="100"
              value={
                settings.volume
              }
              onChange={(e) =>
                setSettings(
                  {
                    ...settings,
                    volume:
                      Number(
                        e.target
                          .value
                      ),
                  }
                )
              }
            />
          </div>

          <div className="setting-row">
            <label>
              GRAPHICS
              <strong>
                {
                  settings.graphics
                }
              </strong>
            </label>

            <select
              value={
                settings.graphics
              }
              onChange={(e) =>
                setSettings(
                  {
                    ...settings,
                    graphics:
                      e.target
                        .value,
                  }
                )
              }
            >
              <option>
                Low
              </option>

              <option>
                Medium
              </option>

              <option>
                High
              </option>

              <option>
                Ultra
              </option>
            </select>
          </div>

          <div className="setting-row checkbox-row">
            <label>
              INVERT MOUSE
            </label>

            <input
              type="checkbox"
              checked={
                settings.invertMouse
              }
              onChange={(e) =>
                setSettings(
                  {
                    ...settings,
                    invertMouse:
                      e.target
                        .checked,
                  }
                )
              }
            />
          </div>

          <button
            onClick={() =>
              setScreen(
                "menu"
              )
            }
          >
            SAVE & BACK
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------
  // MULTIPLAYER
  // --------------------------------

  if (
    screen ===
    "multiplayer"
  ) {
    return (
      <div className="overlay-screen">
        <div className="result-box">
          <span>
            FPS 2026 ONLINE
          </span>

          <h1>
            MULTIPLAYER
          </h1>

          <p>
            ONLINE MULTIPLAYER
          </p>

          <button
            onClick={() =>
              alert(
                "Multiplayer networking will be connected in a future update."
              )
            }
          >
            FIND MATCH
          </button>

          <button
            onClick={() =>
              setScreen(
                "menu"
              )
            }
          >
            BACK TO MENU
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------
  // PAUSE
  // --------------------------------

  if (screen === "pause") {
    return (
      <div className="overlay-screen">
        <div className="pause-box">
          <span>
            FPS 2026
          </span>

          <h1>
            PAUSED
          </h1>

          <button
            onClick={() => {
              setScreen(
                "game"
              );

              setTimeout(
                () => {
                  canvasRef.current?.requestPointerLock();
                },
                100
              );
            }}
          >
            RESUME
          </button>

          <button
            onClick={() =>
              setScreen(
                "menu"
              )
            }
          >
            EXIT MISSION
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------
  // GAME OVER
  // --------------------------------

  if (
    screen ===
    "gameover"
  ) {
    return (
      <div className="overlay-screen danger-screen">
        <div className="result-box">
          <span>
            MISSION STATUS
          </span>

          <h1>
            MISSION FAILED
          </h1>

          <p>
            THE CITY HAS
            BEEN LOST.
          </p>

          <p>
            KILLS:{" "}
            {
              gameRef.current
                .kills
            }
          </p>

          <button
            onClick={
              startGame
            }
          >
            RETRY
          </button>

          <button
            onClick={() =>
              setScreen(
                "menu"
              )
            }
          >
            MAIN MENU
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------
  // VICTORY
  // --------------------------------

  if (
    screen ===
    "victory"
  ) {
    return (
      <div className="overlay-screen victory-screen">
        <div className="result-box">
          <span>
            MISSION COMPLETE
          </span>

          <h1>
            AREA SECURED
          </h1>

          <p>
            YOU DISCOVERED
            THE UNKNOWN.
          </p>

          <p>
            ENEMIES
            ELIMINATED:{" "}
            {
              gameRef.current
                .kills
            }
          </p>

          <p>
            💲 +$
            {
              gameRef.current
                .kills *
              250
            }{" "}
             LIMA
          </p>

          <button
            onClick={
              startGame
            }
          >
            NEXT OPERATION
          </button>

          <button
            onClick={() =>
              setScreen(
                "menu"
              )
            }
          >
            MAIN MENU
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------
  // GAME
  // --------------------------------

  return (
    <div className="game-container">
      <canvas
        ref={canvasRef}
        onMouseDown={
          handleMouseDown
        }
        onMouseUp={
          handleMouseUp
        }
        onMouseLeave={
          handleMouseUp
        }
      />

      <div className="game-vignette" />

      <div className="game-top">
        <div className="mission">
          <span>
            MISSION 01
          </span>

          <strong>
            OPERATION
            NIGHTFALL
          </strong>

          <small>
            SECURE THE CITY
          </small>
        </div>

        <div className="location">
          🏙️ Lagos Nigeria
        </div>

        <div className="game-currency">
          💲{" "}
          {currency.toLocaleString()}
        </div>
      </div>

      <div className="crosshair">
        <i />
        <i />
        <i />
        <i />
      </div>

      <div className="bottom-hud">
        <div className="health">
          <small>
            HEALTH
          </small>

          <div className="health-bar">
            <div
              style={{
                width: `${hud.health}%`,
              }}
            />
          </div>

          <strong>
            {hud.health}
          </strong>
        </div>

        <div className="kills">
          <small>
            KILLS
          </small>

          <strong>
            {hud.kills}
          </strong>
        </div>

        <div className="ammo">
          <strong>
            {hud.reloading
              ? "RELOAD"
              : hud.ammo}
          </strong>

          <span>
            / {hud.reserve}
          </span>
        </div>
      </div>

      {hud.reloading && (
        <div className="reload">
          RELOADING...
        </div>
      )}

      <div className="controls">
        <span>WASD</span>{" "}
        MOVE
        <span>SHIFT</span>{" "}
        SPRINT
        <span>MOUSE</span>{" "}
        AIM
        <span>CLICK</span>{" "}
        FIRE
        <span>R</span>{" "}
        RELOAD
        <span>ESC</span>{" "}
        PAUSE
      </div>
    </div>
  );
}

export default Game;