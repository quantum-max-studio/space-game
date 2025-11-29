import React, { useEffect, useRef, useState } from 'react';
import { Entity, LevelConfig, Vector2, ShipId, WeaponId } from '../types';
import Joystick from './Joystick';
import { soundManager } from '../utils/audio';

interface GameEngineProps {
  level: number;
  shipType: ShipId;
  weaponType: WeaponId;
  onGameOver: (score: number, coins: number) => void;
  onLevelComplete: (score: number, coins: number) => void;
  onCoinCollect: (amount: number) => void;
  onPause: () => void;
  isPaused: boolean;
}

const GameEngine: React.FC<GameEngineProps> = ({ 
  level, 
  shipType,
  weaponType,
  onGameOver, 
  onLevelComplete, 
  onCoinCollect,
  onPause,
  isPaused
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameId = useRef<number>(0);
  const entities = useRef<Entity[]>([]);
  const lastTime = useRef<number>(0);
  const inputVector = useRef<Vector2>({ x: 0, y: 0 });
  const scoreRef = useRef<number>(0);
  const distanceRef = useRef<number>(0);
  const gameActive = useRef<boolean>(true);
  const screenShake = useRef<number>(0);
  
  // Game config based on level
  const config = useRef<LevelConfig>({
    levelNumber: level,
    enemySpeedMultiplier: 1 + Math.min(level * 0.01, 2.5), 
    spawnRateMultiplier: 1 + Math.min(level * 0.012, 3.0),
    distanceToWin: 15000 + (level * 40), 
    backgroundColor: '#000000'
  });

  const [uiScore, setUiScore] = useState(0);
  const [uiProgress, setUiProgress] = useState(0);
  const [playerHealth, setPlayerHealth] = useState(100);

  // Ship Stats Configuration
  const getShipStats = (id: ShipId) => {
    switch(id) {
        case 'void_tank': return { hp: 180, speed: 280, width: 50 };
        case 'crimson_wing': return { hp: 70, speed: 420, width: 35 };
        default: return { hp: 100, speed: 350, width: 40 };
    }
  };

  const shipConfig = getShipStats(shipType);

  // Initialize game
  useEffect(() => {
    soundManager.init();
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Reset state
    entities.current = [{
      id: 'player',
      type: 'player',
      x: canvas.width / 2,
      y: canvas.height - 100,
      width: shipConfig.width,
      height: shipConfig.width, // Rough aspect ratio
      vx: 0,
      vy: 0,
      color: '#00ffff',
      health: shipConfig.hp,
      maxHealth: shipConfig.hp,
      tilt: 0,
      rotation: 0
    }];
    setPlayerHealth(shipConfig.hp); // Sync UI
    scoreRef.current = 0;
    distanceRef.current = 0;
    screenShake.current = 0;
    gameActive.current = true;
    lastTime.current = performance.now();

    // Spawn initial stars
    for (let i = 0; i < 80; i++) {
        spawnStar(canvas.width, canvas.height, true);
    }

    const render = (time: number) => {
      if (isPaused || !gameActive.current) {
        if (!isPaused) animationFrameId.current = requestAnimationFrame(render);
        return;
      }

      const deltaTime = Math.min((time - lastTime.current) / 1000, 0.1); // Cap dt
      lastTime.current = time;

      update(deltaTime, canvas);
      draw(canvas);

      animationFrameId.current = requestAnimationFrame(render);
    };

    animationFrameId.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId.current);
    };
  }, [level, isPaused, shipType]); // Re-init if ship changes

  const spawnStar = (w: number, h: number, randomY = false) => {
    const depth = Math.random(); // 0 to 1, 1 is close
    entities.current.push({
      id: `star-${Math.random()}`,
      type: 'particle',
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -10,
      width: depth * 2 + 0.5,
      height: depth * 20 + 5, // Streaky stars
      vx: 0,
      vy: (100 + depth * 400) * (1 + (level * 0.005)), // World feels faster at higher levels
      color: `rgba(200, 230, 255, ${depth * 0.5 + 0.1})`,
      life: 5,
      maxLife: 5,
      variant: 'debris' // using debris type for background stars
    });
  }

  const spawnPowerup = (w: number) => {
      entities.current.push({
          id: `powerup-${Math.random()}`,
          type: 'powerup',
          x: Math.random() * (w - 30) + 15,
          y: -30,
          width: 30,
          height: 30,
          vx: 0,
          vy: 120,
          color: '#00ff00',
          rotation: 0,
          rotationSpeed: 1
      });
  }

  const spawnEnemyBullet = (x: number, y: number) => {
      entities.current.push({
          id: `enemy-bullet-${Math.random()}`,
          type: 'enemy_bullet',
          x: x,
          y: y + 20,
          width: 8,
          height: 8,
          vx: 0,
          vy: 300, // Moves down
          color: '#ff0055',
          rotation: 0
      });
  }

  const spawnMine = (x: number, y: number) => {
      entities.current.push({
          id: `mine-${Math.random()}`,
          type: 'enemy_bullet', // treat as bullet for collision but looks different
          variant: 'mine',
          x: x,
          y: y + 20,
          width: 14,
          height: 14,
          vx: 0,
          vy: 50, // Very slow moving
          color: '#ff0000',
          rotation: 0
      });
  }

  const spawnEnemy = (w: number) => {
    const rand = Math.random();
    let variant: 'scout' | 'heavy' | 'spinner' | 'hunter' | 'bomber' = 'scout';
    let width = 30;
    let baseHealth = 10;
    let color = '#ff4400';
    let speedMult = 1.0;
    let rotSpeed = 0;
    let vyBase = 150;

    // Difficulty scaling thresholds
    const hunterEnabled = level > 5;
    const bomberEnabled = level > 10;

    // Probability Logic
    if (bomberEnabled && rand < 0.1) {
        variant = 'bomber';
        width = 60;
        baseHealth = 80;
        color = '#15803d'; // Greenish
        speedMult = 0.3; // Very slow
        vyBase = 80;
    } else if (hunterEnabled && rand < 0.25) {
        variant = 'hunter';
        width = 25;
        baseHealth = 15;
        color = '#ea580c'; // Dark Orange
        speedMult = 1.8; // Very fast
        vyBase = 250;
    } else if (rand < 0.35) {
        variant = 'heavy';
        width = 50;
        baseHealth = 50;
        color = '#ef4444';
        speedMult = 0.5;
    } else if (rand < 0.6) {
        variant = 'spinner';
        width = 40;
        baseHealth = 25;
        color = '#d946ef';
        speedMult = 0.8;
        rotSpeed = 3;
    } else {
        variant = 'scout';
        width = 30;
        baseHealth = 10;
        color = '#f59e0b';
        speedMult = 1.6;
        rotSpeed = Math.random() - 0.5;
    }

    const hpScale = 1 + (level * 0.01); 

    entities.current.push({
      id: `enemy-${Math.random()}`,
      type: 'enemy',
      variant: variant,
      x: Math.random() * (w - width),
      y: -60,
      width: width,
      height: width,
      vx: (Math.random() - 0.5) * 50 * config.current.enemySpeedMultiplier * (variant === 'scout' ? 1.5 : 0.5),
      vy: (Math.random() * 100 + vyBase) * config.current.enemySpeedMultiplier * speedMult,
      color: color,
      health: baseHealth * hpScale,
      maxHealth: baseHealth * hpScale,
      rotation: 0,
      rotationSpeed: rotSpeed,
      lastFire: performance.now() + Math.random() * 1000 
    });
  }

  const spawnCoin = (w: number) => {
    entities.current.push({
      id: `coin-${Math.random()}`,
      type: 'coin',
      x: Math.random() * (w - 30) + 15,
      y: -30,
      width: 25,
      height: 25,
      vx: 0,
      vy: 150,
      color: '#ffd700',
      rotation: 0,
      rotationSpeed: 2
    });
  }

  const spawnBullet = (player: Entity) => {
    soundManager.playShoot();
    
    if (weaponType === 'scatter') {
        // SHOTGUN: 3 Spread shots
        [-0.3, 0, 0.3].forEach(angle => {
            entities.current.push({
                id: `bullet-${Math.random()}`,
                type: 'bullet',
                x: player.x,
                y: player.y - 15,
                width: 6,
                height: 10,
                vx: Math.sin(angle) * 800,
                vy: -Math.cos(angle) * 800,
                color: '#fbbf24'
            });
        });
    } else if (weaponType === 'beam') {
        // BEAM: Fast single green shot
        entities.current.push({
            id: `bullet-${Math.random()}`,
            type: 'bullet',
            x: player.x,
            y: player.y - 20,
            width: 4,
            height: 25,
            vx: 0,
            vy: -1200,
            color: '#10b981'
        });
    } else {
        // DEFAULT: Dual Blaster
        [-15, 15].forEach(offset => {
            entities.current.push({
                id: `bullet-${Math.random()}`,
                type: 'bullet',
                x: player.x + offset,
                y: player.y - 10,
                width: 4,
                height: 15,
                vx: 0,
                vy: -800,
                color: '#00ffff'
            });
        });
    }
  }

  const createExplosion = (x: number, y: number, color: string, scale: number) => {
    soundManager.playExplosion();
    screenShake.current = Math.min(screenShake.current + scale * 0.5, 20);
    
    entities.current.push({
        id: `flash-${Math.random()}`,
        type: 'particle',
        x: x,
        y: y,
        width: scale * 2,
        height: scale * 2,
        vx: 0,
        vy: 0,
        color: '#ffffff',
        life: 0.1,
        maxLife: 0.1,
        scale: 1,
        variant: 'debris'
    });

    const particleCount = 8 + scale;
    for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 150 + 50;
        entities.current.push({
            id: `part-${Math.random()}`,
            type: 'particle',
            x: x,
            y: y,
            width: Math.random() * 6 + 2,
            height: Math.random() * 6 + 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed + 100, 
            color: color,
            life: 0.4 + Math.random() * 0.6,
            maxLife: 1,
            rotation: Math.random() * Math.PI,
            rotationSpeed: (Math.random() - 0.5) * 10
        });
    }
  }

  const createEngineParticle = (entity: Entity, offsetX: number, offsetY: number, color: string) => {
      entities.current.push({
          id: `thrust-${Math.random()}`,
          type: 'particle',
          variant: 'debris',
          x: entity.x + offsetX,
          y: entity.y + offsetY,
          width: Math.random() * 4 + 2,
          height: Math.random() * 4 + 2,
          vx: (Math.random() - 0.5) * 20,
          vy: 200 + Math.random() * 100, // Ejecting backwards
          color: color,
          life: 0.2,
          maxLife: 0.2
      });
  }

  const update = (dt: number, canvas: HTMLCanvasElement) => {
    const now = performance.now();
    // Screen shake decay
    if (screenShake.current > 0) {
        screenShake.current = Math.max(0, screenShake.current - dt * 30);
    }

    // Spawning logic
    if (Math.random() < 0.02 * config.current.spawnRateMultiplier) spawnEnemy(canvas.width);
    if (Math.random() < 0.005) spawnCoin(canvas.width);
    if (Math.random() < 0.3) spawnStar(canvas.width, canvas.height);
    if (Math.random() < 0.0004) spawnPowerup(canvas.width);

    // Player Movement
    const player = entities.current.find(e => e.type === 'player');
    if (player) {
        // Ship speed stat
        const speed = shipConfig.speed;
        player.vx = inputVector.current.x * speed;
        player.vy = inputVector.current.y * speed;
        
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        // Smooth Tilt Banking
        // Heavy ships tilt less
        const tiltFactor = shipType === 'void_tank' ? 0.2 : 0.5;
        const targetTilt = inputVector.current.x * tiltFactor; 
        player.tilt = (player.tilt || 0) + (targetTilt - (player.tilt || 0)) * 10 * dt;

        // Boundaries
        player.x = Math.max(player.width/2, Math.min(canvas.width - player.width/2, player.x));
        player.y = Math.max(player.height/2, Math.min(canvas.height - player.height/2, player.y));
        
        // Engine particles
        // Adjust engine position based on ship type
        if (Math.random() > 0.2) {
            const engineColor = shipType === 'crimson_wing' ? '#fca5a5' : '#00ffff';
            if (shipType === 'interceptor') {
                 createEngineParticle(player, -10, 15, engineColor);
                 createEngineParticle(player, 10, 15, engineColor);
            } else if (shipType === 'void_tank') {
                 createEngineParticle(player, -15, 20, '#a855f7');
                 createEngineParticle(player, 0, 25, '#a855f7');
                 createEngineParticle(player, 15, 20, '#a855f7');
            } else {
                 createEngineParticle(player, 0, 20, '#ffffff'); // Single strong engine
            }
        }
    }
    
    // Fire bullets
    if (player && player.lastFire === undefined) player.lastFire = 0;
    
    // Fire rate logic
    let fireDelay = 200;
    if (weaponType === 'scatter') fireDelay = 500;
    if (weaponType === 'beam') fireDelay = 80;

    if (player && now - (player.lastFire || 0) > fireDelay) {
        spawnBullet(player);
        player.lastFire = now;
    }

    // Update Distance
    distanceRef.current += 100 * dt;
    const progress = Math.min(100, (distanceRef.current / config.current.distanceToWin) * 100);
    setUiProgress(progress);

    if (distanceRef.current >= config.current.distanceToWin) {
        gameActive.current = false;
        soundManager.playLevelWin();
        onLevelComplete(scoreRef.current, 0);
        return;
    }

    // Physics Update
    entities.current.forEach(e => {
        // Enemy Logic
        if (e.type === 'enemy') {
            
            // Default Movement
            let moveX = e.vx * dt;
            let moveY = e.vy * dt;

            // VARIANT BEHAVIORS
            if (e.variant === 'hunter' && player) {
                // Hunters track player X position
                const dx = player.x - e.x;
                const trackingStrength = 2; 
                e.x += (dx * trackingStrength * dt); 
            } else if (e.variant === 'bomber') {
                // Bombers move slow and straight, drop mines
                moveX = 0;
                if (now - (e.lastFire || 0) > 2000) { // Drop mine every 2s
                    spawnMine(e.x, e.y);
                    e.lastFire = now;
                }
            } else if (e.variant === 'spinner') {
                 // Spinners fire bullets
                 if (now - (e.lastFire || 0) > 2500) {
                    spawnEnemyBullet(e.x, e.y);
                    e.lastFire = now;
                }
            } else {
                 // Scout/Heavy wavy movement
                 const waveMag = (e.variant === 'scout' ? 1 : 3) * (1 + level * 0.01); 
                 moveX += (Math.sin(e.y * 0.02 + now * 0.001) * waveMag);
            }

            e.x += moveX;
            e.y += moveY;

             if (e.x < 0) { e.x = 0; e.vx *= -1; }
             if (e.x > canvas.width) { e.x = canvas.width; e.vx *= -1; }

             if (Math.random() > 0.5) {
                createEngineParticle(e, 0, -e.height/2, e.color);
            }
        } else {
            e.x += e.vx * dt;
            e.y += e.vy * dt;
        }

        if (e.rotationSpeed) {
            e.rotation = (e.rotation || 0) + e.rotationSpeed * dt;
        }

        if (e.life !== undefined) {
            e.life -= dt;
        }

        // Pulse effect for mines
        if (e.variant === 'mine') {
             e.scale = 1 + Math.sin(now * 0.01) * 0.2;
        }
    });

    // Collision Detection
    const bullets = entities.current.filter(e => e.type === 'bullet');
    const enemyBullets = entities.current.filter(e => e.type === 'enemy_bullet');
    const enemies = entities.current.filter(e => e.type === 'enemy');
    const coins = entities.current.filter(e => e.type === 'coin');
    const powerups = entities.current.filter(e => e.type === 'powerup');

    // Player Bullets vs Enemy
    bullets.forEach(b => {
        enemies.forEach(e => {
            const dx = b.x - e.x;
            const dy = b.y - e.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < (b.width + e.width)/2 + 5) {
                b.life = 0;
                
                // Weapon damage Logic
                let damage = 10;
                if (weaponType === 'scatter') damage = 15;
                if (weaponType === 'beam') damage = 6; 

                e.health = (e.health || 0) - damage;
                // Hit effect
                entities.current.push({
                   id: `hit-${Math.random()}`,
                   type: 'particle',
                   variant: 'debris',
                   x: b.x,
                   y: b.y,
                   width: 10,
                   height: 10,
                   vx: 0,
                   vy: 0,
                   color: '#fff',
                   life: 0.05,
                   maxLife: 0.05 
                });
                
                if ((e.health || 0) <= 0) {
                    e.life = 0;
                    createExplosion(e.x, e.y, e.color, e.width / 3);
                    const scoreMap: Record<string, number> = { 
                        scout: 100, 
                        heavy: 500, 
                        spinner: 300, 
                        hunter: 400, 
                        bomber: 800,
                        debris: 0 
                    };
                    scoreRef.current += scoreMap[e.variant || 'scout'];
                    setUiScore(scoreRef.current);
                }
            }
        });
    });

    if (player) {
        const playerHit = (damage: number) => {
             // Armor reduction for tanks
             let finalDamage = damage;
             if (shipType === 'void_tank') finalDamage *= 0.7; // 30% damage reduction
             if (shipType === 'crimson_wing') finalDamage *= 1.2; // 20% extra damage taken
             
             player.health = (player.health || 0) - finalDamage;
             setPlayerHealth(player.health || 0);
             screenShake.current += 10;
             if ((player.health || 0) <= 0) {
                   gameActive.current = false;
                   createExplosion(player.x, player.y, '#00ffff', 50);
                   setTimeout(() => onGameOver(scoreRef.current, 0), 1000);
             }
        }

        // Enemy Bullets vs Player
        enemyBullets.forEach(b => {
             const dx = player.x - b.x;
             const dy = player.y - b.y;
             const dist = Math.sqrt(dx*dx + dy*dy);
             if (dist < (player.width + b.width)/2) {
                 b.life = 0;
                 createExplosion(b.x, b.y, b.color, 10);
                 const dmg = b.variant === 'mine' ? 40 : 10;
                 playerHit(dmg);
             }
        });

        // Player vs Enemy Collision
        enemies.forEach(e => {
            const dx = player.x - e.x;
            const dy = player.y - e.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < (player.width + e.width)/3) {
                e.life = 0;
                createExplosion(e.x, e.y, '#ff0000', 20);
                const ramDmg = e.variant === 'heavy' ? 40 : (e.variant === 'bomber' ? 50 : 20);
                playerHit(ramDmg);
            }
        });

        // Player vs Coins
        coins.forEach(c => {
            const dx = player.x - c.x;
            const dy = player.y - c.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < (player.width + c.width)/2 + 15) {
                c.life = 0;
                soundManager.playCoin();
                onCoinCollect(1);
                scoreRef.current += 50;
                setUiScore(scoreRef.current);
                
                for(let i=0; i<5; i++) {
                    entities.current.push({
                        id: `spark-${Math.random()}`,
                        type: 'particle',
                        variant: 'debris',
                        x: c.x,
                        y: c.y,
                        width: 4,
                        height: 4,
                        vx: (Math.random() - 0.5) * 100,
                        vy: (Math.random() - 0.5) * 100,
                        color: '#ffff00',
                        life: 0.3,
                        maxLife: 0.3
                    });
                }
            }
        });

        // Player vs Powerups
        powerups.forEach(p => {
             const dx = player.x - p.x;
             const dy = player.y - p.y;
             const dist = Math.sqrt(dx*dx + dy*dy);
             if (dist < (player.width + p.width)/2 + 10) {
                 p.life = 0;
                 player.health = Math.min((player.maxHealth || 100), (player.health || 0) + 30);
                 setPlayerHealth(player.health);
                 soundManager.playCoin(); 
                 createExplosion(player.x, player.y, '#00ff00', 30);
             }
        });
    }

    // Cleanup
    entities.current = entities.current.filter(e => {
        if (e.life !== undefined && e.life <= 0) return false;
        if (e.type !== 'player') {
            if (e.y > canvas.height + 100 || e.y < -150) return false;
        }
        return true;
    });
  }

  const draw = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#050508';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    
    if (screenShake.current > 0) {
        const dx = (Math.random() - 0.5) * screenShake.current;
        const dy = (Math.random() - 0.5) * screenShake.current;
        ctx.translate(dx, dy);
    }

    const renderOrder = { particle: 0, bullet: 1, enemy_bullet: 1, coin: 2, powerup: 2, enemy: 3, player: 4 };
    const sortedEntities = [...entities.current].sort((a, b) => {
        const scoreA = (a.type === 'particle' && a.variant === 'debris') ? -1 : (renderOrder[a.type] || 0);
        const scoreB = (b.type === 'particle' && b.variant === 'debris') ? -1 : (renderOrder[b.type] || 0);
        return scoreA - scoreB;
    });

    sortedEntities.forEach(e => {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rotation || 0);
        if (e.scale) ctx.scale(e.scale, e.scale);

        if (e.type === 'player') {
            ctx.rotate(e.tilt || 0); 

            if (shipType === 'void_tank') {
                // VOID TANK: Bulky Purple Hex design
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#8b5cf6';
                
                // Body
                ctx.fillStyle = '#4c1d95'; // Dark purple
                ctx.beginPath();
                ctx.moveTo(0, -25);
                ctx.lineTo(20, 0);
                ctx.lineTo(15, 20);
                ctx.lineTo(-15, 20);
                ctx.lineTo(-20, 0);
                ctx.closePath();
                ctx.fill();
                
                // Armor plating
                ctx.fillStyle = '#6d28d9';
                ctx.fillRect(-10, -10, 20, 20);
                
                // Cannon ports
                ctx.fillStyle = '#c4b5fd';
                ctx.fillRect(-22, -5, 5, 15);
                ctx.fillRect(17, -5, 5, 15);

            } else if (shipType === 'crimson_wing') {
                // CRIMSON WING: Red needle design
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#ef4444';

                // Main Spire
                ctx.fillStyle = '#fca5a5';
                ctx.beginPath();
                ctx.moveTo(0, -30);
                ctx.lineTo(5, 25);
                ctx.lineTo(-5, 25);
                ctx.closePath();
                ctx.fill();

                // Wings
                ctx.fillStyle = '#dc2626';
                ctx.beginPath();
                ctx.moveTo(0, -10);
                ctx.lineTo(15, 20);
                ctx.lineTo(5, 20);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(0, -10);
                ctx.lineTo(-15, 20);
                ctx.lineTo(-5, 20);
                ctx.fill();

            } else {
                // INTERCEPTOR (Default Cyan)
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#00ffff';

                // Draw Ship Body
                ctx.fillStyle = '#e2e8f0';
                ctx.beginPath();
                ctx.moveTo(0, -25);
                ctx.lineTo(8, -5);
                ctx.lineTo(15, 10);
                ctx.lineTo(0, 5);
                ctx.lineTo(-15, 10);
                ctx.lineTo(-8, -5);
                ctx.closePath();
                ctx.fill();

                // Cockpit
                ctx.fillStyle = '#06b6d4';
                ctx.beginPath();
                ctx.moveTo(0, -10);
                ctx.lineTo(4, 0);
                ctx.lineTo(0, 5);
                ctx.lineTo(-4, 0);
                ctx.fill();

                // Wings
                ctx.fillStyle = '#0ea5e9';
                ctx.beginPath();
                ctx.moveTo(8, -5);
                ctx.lineTo(25, 15);
                ctx.lineTo(15, 15);
                ctx.lineTo(8, 5);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-8, -5);
                ctx.lineTo(-25, 15);
                ctx.lineTo(-15, 15);
                ctx.lineTo(-8, 5);
                ctx.fill();

                // Engine Jets
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#334155';
                ctx.fillRect(-12, 10, 6, 6);
                ctx.fillRect(6, 10, 6, 6);
            }
        } 
        else if (e.type === 'enemy') {
            ctx.shadowBlur = 10;
            ctx.shadowColor = e.color;
            ctx.fillStyle = e.color;
            
            if (e.variant === 'heavy') {
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const ang = (i / 6) * Math.PI * 2;
                    const r = e.width/2;
                    ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
                }
                ctx.closePath();
                ctx.fill();
                
                ctx.fillStyle = 'rgba(0,0,0,0.5)';
                ctx.fillRect(-10, -10, 20, 20);
                
                ctx.fillStyle = '#ff0000';
                ctx.shadowColor = '#ff0000';
                ctx.shadowBlur = 5;
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.fill();
            } else if (e.variant === 'spinner') {
                ctx.beginPath();
                const points = 8;
                for (let i = 0; i < points; i++) {
                    const ang = (i / points) * Math.PI * 2;
                    const r = i % 2 === 0 ? e.width/2 : e.width/5;
                    ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
                }
                ctx.closePath();
                ctx.fill();
                
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
            } else if (e.variant === 'hunter') {
                // HUNTER: Aggressive triangle/arrow shape
                ctx.fillStyle = '#ea580c';
                ctx.beginPath();
                ctx.moveTo(0, e.height/2); // Pointy bottom
                ctx.lineTo(e.width/2, -e.height/2);
                ctx.lineTo(0, -e.height/4); // Indented top
                ctx.lineTo(-e.width/2, -e.height/2);
                ctx.closePath();
                ctx.fill();
                
                // Stripes
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, e.height/2);
                ctx.stroke();

            } else if (e.variant === 'bomber') {
                // BOMBER: Boxy, industrial
                ctx.fillStyle = '#14532d'; // Dark Green
                ctx.fillRect(-e.width/2, -e.height/2, e.width, e.height);
                
                // Detail lines
                ctx.fillStyle = '#22c55e';
                ctx.fillRect(-e.width/2 + 5, -e.height/2 + 5, e.width - 10, e.height - 10);
                
                // Blinking Light
                const blink = Math.floor(performance.now() / 500) % 2 === 0;
                ctx.fillStyle = blink ? '#ff0000' : '#500';
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();

            } else {
                // SCOUT
                ctx.beginPath();
                ctx.moveTo(0, e.height/2);
                ctx.lineTo(e.width/2.5, -e.height/2);
                ctx.lineTo(0, -e.height/2 + 5);
                ctx.lineTo(-e.width/2.5, -e.height/2);
                ctx.closePath();
                ctx.fill();
                
                ctx.fillStyle = '#fff';
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.arc(0, -e.height/2, 5, 0, Math.PI*2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }

             if (e.maxHealth && e.health && e.health < e.maxHealth) {
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#333';
                ctx.fillRect(-15, -e.height/2 - 12, 30, 4);
                ctx.fillStyle = '#00ff00';
                ctx.fillRect(-15, -e.height/2 - 12, Math.max(0, 30 * (e.health/e.maxHealth)), 4);
            }
        }
        else if (e.type === 'coin') {
            const wobble = Math.sin(performance.now() / 200) * 0.2 + 1;
            ctx.scale(wobble, 1);
            
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#fbbf24';
            
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(0, 0, e.width/2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(0, 0, e.width/2 - 3, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#78350f';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', 0, 1);
        }
        else if (e.type === 'powerup') {
            const pulse = 1 + Math.sin(performance.now() * 0.01) * 0.1;
            ctx.scale(pulse, pulse);
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#00ff00';
            ctx.fillStyle = '#00ff00';
            
            ctx.fillRect(-5, -15, 10, 30);
            ctx.fillRect(-15, -5, 30, 10);
            
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.strokeRect(-5, -15, 10, 30);
            ctx.strokeRect(-15, -5, 30, 10);
        }
        else if (e.type === 'bullet') {
            ctx.shadowBlur = 10;
            ctx.shadowColor = e.color;
            ctx.fillStyle = e.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, e.width/2, e.height/2, 0, 0, Math.PI*2);
            ctx.fill();
        }
        else if (e.type === 'enemy_bullet') {
            if (e.variant === 'mine') {
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#ff0000';
                ctx.fillStyle = '#ff0000';
                ctx.beginPath();
                ctx.arc(0, 0, e.width/2, 0, Math.PI*2);
                ctx.fill();
                
                // Ring
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, e.width/2 + 2, 0, Math.PI*2);
                ctx.stroke();
            } else {
                ctx.shadowBlur = 10;
                ctx.shadowColor = e.color;
                ctx.fillStyle = e.color;
                ctx.beginPath();
                ctx.arc(0, 0, e.width/2, 0, Math.PI*2);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(0, 0, e.width/4, 0, Math.PI*2);
                ctx.fill();
            }
        }
        else if (e.type === 'particle') {
            const lifeRatio = (e.life || 0) / (e.maxLife || 1);
            ctx.globalAlpha = lifeRatio;
            
            if (e.variant === 'debris') {
                ctx.fillStyle = e.color;
                ctx.fillRect(-e.width/2, -e.height/2, e.width, e.height);
            } else {
                ctx.fillStyle = e.color;
                ctx.beginPath();
                ctx.arc(0, 0, e.width/2, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.globalAlpha = 1;
        }

        ctx.restore();
    });

    ctx.restore();
  }

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
        {/* HUD */}
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start pointer-events-none z-10 font-mono">
            <div className="bg-slate-900/80 p-2 rounded border border-slate-700 backdrop-blur">
                <div className="text-cyan-400 text-sm font-bold tracking-widest">SECTOR {level}</div>
                <div className="text-white text-xl font-bold tracking-wider">{uiScore.toString().padStart(6, '0')}</div>
            </div>
            <div className="flex flex-col gap-2 items-end">
                <button 
                    className="pointer-events-auto bg-slate-800/80 text-white w-10 h-10 flex items-center justify-center rounded-full border border-slate-600 hover:bg-slate-700 active:scale-95 transition shadow-lg"
                    onClick={onPause}
                >
                    {isPaused ? '▶' : 'II'}
                </button>
                <div className="bg-slate-900/80 p-2 rounded border border-slate-700 backdrop-blur w-36">
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                        <span>SHIELD INTEGRITY</span>
                        <span className={`${playerHealth < 30 ? 'text-red-500 animate-pulse' : 'text-cyan-500'}`}>{Math.ceil(playerHealth)}%</span>
                    </div>
                    <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden border border-gray-700">
                        <div 
                            className={`h-full transition-all duration-300 ${playerHealth < 30 ? 'bg-red-500' : 'bg-cyan-500'}`}
                            style={{width: `${Math.max(0, (playerHealth / shipConfig.hp) * 100)}%`}}
                        />
                    </div>
                </div>
            </div>
        </div>

        {/* Distance Bar */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-1/3 h-1 bg-gray-800/50 rounded-full overflow-hidden z-10 backdrop-blur-sm">
            <div 
                className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 shadow-[0_0_10px_#22d3ee]"
                style={{width: `${uiProgress}%`}}
            />
        </div>

        <canvas 
            ref={canvasRef} 
            width={window.innerWidth > 600 ? 600 : window.innerWidth} 
            height={window.innerHeight}
            className="block w-full h-full object-cover"
        />
        
        {/* Joystick Zone */}
        {!isPaused && (
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20 opacity-80 hover:opacity-100 transition-opacity">
                <Joystick 
                    onMove={(vec) => { inputVector.current = vec; }}
                    size={140}
                />
            </div>
        )}
    </div>
  );
};

export default GameEngine;