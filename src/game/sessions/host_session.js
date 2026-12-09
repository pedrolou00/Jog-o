import { createMessage, parseMessage } from '../protocol/messages.js';

const ALLOWED_COMMANDS = new Set(['move', 'attack', 'interact', 'use-item', 'select-class']);

export class HostSession {
  constructor({ sessionId, applyCommand, sendSnapshot }) {
    if (!sessionId || typeof applyCommand !== 'function') throw new TypeError('Configuração de host incompleta.');
    this.sessionId = sessionId;
    this.applyCommand = applyCommand;
    this.sendSnapshot = sendSnapshot || (() => {});
    this.connected = true;
  }

  receive(raw, peerId) {
    if (!this.connected) return false;
    const message = parseMessage(raw);
    if (message.sessionId !== this.sessionId || message.type !== 'command') return false;
    const command = message.payload;
    if (!command || !ALLOWED_COMMANDS.has(command.kind)) return false;
    this.applyCommand({ ...command, peerId });
    return true;
  }

  publish(snapshot) {
    if (!this.connected) return;
    this.sendSnapshot(JSON.stringify(createMessage('snapshot', this.sessionId, snapshot)));
  }

  close() {
    this.connected = false;
  }
}

window.K8 = window.K8 || {};
K8.HostSession = HostSession;
