export const PROTOCOL_VERSION = 1;
export const MAX_MESSAGE_BYTES = 64 * 1024;

const MESSAGE_TYPES = new Set(['command', 'snapshot', 'event', 'leave', 'ping', 'pong']);

export function createMessage(type, sessionId, payload = null) {
  if (!MESSAGE_TYPES.has(type)) throw new TypeError(`Tipo de mensagem inválido: ${type}`);
  if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 96) {
    throw new TypeError('Identificador de sessão inválido.');
  }
  return { protocolVersion: PROTOCOL_VERSION, sessionId, type, payload };
}

export function parseMessage(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).byteLength > MAX_MESSAGE_BYTES) {
    throw new RangeError('Mensagem de rede inválida ou grande demais.');
  }
  const message = JSON.parse(raw);
  if (!message || message.protocolVersion !== PROTOCOL_VERSION ||
      typeof message.sessionId !== 'string' || !MESSAGE_TYPES.has(message.type)) {
    throw new Error('Mensagem incompatível com o protocolo do jogo.');
  }
  return message;
}
