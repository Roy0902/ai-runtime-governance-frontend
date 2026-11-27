export interface GuardrailRule {
  id: string;
  effect: 'REDACT' | 'DENY' | 'REQUIRE_APPROVAL';
  priority: number;
}

export interface GuardSkill {
  key: string;
  name: string;
  instructions: string;
  model: string;
  outcome: 'DENY' | 'REQUIRE_APPROVAL';
  samplingRate: number | null;
  enabled: boolean;
}

export interface GuardrailPolicy {
  key: string;
  name: string;
  revision: number;
  enabledRuleIds: string[];
  skills: GuardSkill[];
  isDefault: boolean;
}

export interface GuardrailModel {
  model: string;
  policyKey: string;
  policyRevision: number;
  bound: boolean;
}

export interface GuardrailsOverview {
  operator: boolean;
  rules: GuardrailRule[];
  policies: GuardrailPolicy[];
  models: GuardrailModel[];
}

export interface GuardrailPreview {
  outcome: string;
  message: string;
  policyKey: string;
  policyRevision: number;
  matchedRuleIds: string[];
}
