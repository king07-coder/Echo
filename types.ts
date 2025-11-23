export interface StatUpdate {
  health: number;
  sanity: number;
  credits: number;
}

export interface Choice {
  id: string;
  text: string;
  type: 'action' | 'dialogue' | 'combat';
}

export interface SceneData {
  title: string;
  narrative: string;
  choices: Choice[];
  visualPrompt: string;
  statUpdates?: StatUpdate;
  gameOver?: boolean;
}

export interface GameState {
  health: number;
  sanity: number;
  credits: number;
  inventory: string[];
  turn: number;
}

export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  LOADING = 'LOADING',
  GAMEOVER = 'GAMEOVER',
}