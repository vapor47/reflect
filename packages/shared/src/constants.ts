export const API_VERSION = "v1";
export const MAX_CONTEXT_MESSAGES = 50;
export const MAX_MEMORY_INJECTION_TOKENS = 1500;
export const MEMORY_RETRIEVAL_TOP_K = 20;
export const MEMORY_RETRIEVAL_FINAL = 8;
export const EMBEDDING_DIMENSIONS = 1536;

export const CRISIS_RESOURCES = {
  us: {
    label: "988 Suicide & Crisis Lifeline",
    phone: "988",
    url: "https://988lifeline.org",
  },
  crisisText: {
    label: "Crisis Text Line",
    phone: "741741",
    instruction: "Text HOME to 741741",
  },
} as const;
