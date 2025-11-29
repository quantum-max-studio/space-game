export enum GameState {
  MENU = 'MENU',
  LEVEL_SELECT = 'LEVEL_SELECT',
  SHOP = 'SHOP',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
  WATCHING_AD = 'WATCHING_AD'
}

export type ShipId = 'interceptor' | 'void_tank' | 'crimson_wing';
export type WeaponId = 'blaster' | 'scatter' | 'beam';

export interface PlayerStats {
  coins: number;
  unlockedLevels: number;
  currentLevel: number;
  highScore: number;
  ownedShips: ShipId[];
  equippedShip: ShipId;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  type: 'player' | 'enemy' | 'coin' | 'particle' | 'bullet' | 'powerup' | 'enemy_bullet';
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  color: string;
  health?: number;
  maxHealth?: number;
  life?: number; // For particles
  maxLife?: number;
  rotation?: number;
  rotationSpeed?: number;
  tilt?: number; // Banking angle for player
  scale?: number; // For pulsing effects
  variant?: 'scout' | 'heavy' | 'spinner' | 'debris' | 'hunter' | 'bomber' | 'mine'; // Visual variants
  lastFire?: number; // Timestamp for shooting cooldown
}

export interface LevelConfig {
  levelNumber: number;
  enemySpeedMultiplier: number;
  spawnRateMultiplier: number;
  distanceToWin: number;
  backgroundColor: string;
}