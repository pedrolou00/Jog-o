export const CAMPAIGN_SCHEMA_VERSION = 1;

export function createCampaignEnvelope(campaign, savedAt = new Date().toISOString()) {
  if (!campaign || typeof campaign !== 'object' || Array.isArray(campaign)) {
    throw new TypeError('A campanha precisa ser um objeto.');
  }
  return { schemaVersion: CAMPAIGN_SCHEMA_VERSION, savedAt, campaign };
}

export function parseCampaignEnvelope(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (value.schemaVersion !== CAMPAIGN_SCHEMA_VERSION) {
    throw new Error(`Versão de save não suportada: ${value.schemaVersion}`);
  }
  if (!value.campaign || typeof value.campaign !== 'object' || Array.isArray(value.campaign)) {
    throw new Error('O arquivo de campanha tem um formato inválido.');
  }
  return value;
}
