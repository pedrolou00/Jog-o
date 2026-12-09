import { createCampaignEnvelope, parseCampaignEnvelope } from './schema.js';

const STORAGE_KEY = 'k8.campaign.v1';

export class CampaignRepository {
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
K8.CampaignRepository = CampaignRepository;
