/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DeviceType = 'PC' | 'Switch' | 'Server';

export interface Device {
  id: string;
  type: DeviceType;
  x: number;
  y: number;
  ip: string;
  mask: string;
  gateway: string;
  name: string;
}

export interface Connection {
  from: string;
  to: string;
}

export interface ActivePing {
  id: string;
  fromId: string;
  toId: string;
  startTime: number;
}

export interface GameState {
  devices: Device[];
  connections: Connection[];
  currentLevel: number;
  score: number;
  logs: string[];
  activePings: ActivePing[];
}

export interface Level {
  id: number;
  title: string;
  description: string;
  objective: string;
  summary: string;
  explanation: string;
  initialState: Partial<GameState>;
  validation: (state: GameState) => boolean;
}
