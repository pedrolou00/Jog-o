(function () {
  const CAMPAIGN_SCHEMA_VERSION = 1;

  function createCampaignEnvelope(campaign, savedAt = new Date().toISOString()) {
    if (!campaign || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('A campanha precisa ser um objeto.');
    }
    return { schemaVersion: CAMPAIGN_SCHEMA_VERSION, savedAt, campaign };
  }

  function parseCampaignEnvelope(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    if (value.schemaVersion !== CAMPAIGN_SCHEMA_VERSION) {
      throw new Error(`Versão de save não suportada: ${value.schemaVersion}`);
    }
    if (!value.campaign || typeof value.campaign !== 'object' || Array.isArray(value.campaign)) {
      throw new Error('O arquivo de campanha tem um formato inválido.');
    }
    return value;
  }

  const STORAGE_KEY = 'k8.campaign.v1';

  class CampaignRepository {
    constructor(adapter = defaultAdapter()) {
      this.adapter = adapter;
    }

    async load() {
      const envelope = await this.adapter.load();
      return envelope == null ? null : parseCampaignEnvelope(envelope);
    }

    async save(campaign) {
      const envelope = createCampaignEnvelope(campaign);
      await this.adapter.save(envelope);
      return envelope;
    }
  }

  function defaultAdapter() {
    if (window.K8Desktop?.campaign) {
      return {
        load: async () => window.K8Desktop.campaign.load(),
        save: async (envelope) => window.K8Desktop.campaign.save(envelope.campaign),
      };
    }

    return {
      load: async () => {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      },
      save: async (envelope) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope)),
    };
  }

  window.K8 = window.K8 || {};
  K8.CampaignSaveSchema = { CAMPAIGN_SCHEMA_VERSION, createCampaignEnvelope, parseCampaignEnvelope };
  K8.CampaignRepository = CampaignRepository;
})();
