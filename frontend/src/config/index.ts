interface AppConfig {
  apiBaseUrl: string;
  aiServiceUrl: string;
  appName: string;
  appVersion: string;
}

const config: AppConfig = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  aiServiceUrl: import.meta.env.VITE_AI_SERVICE_URL || '/ai',
  appName: 'FlowMind AI',
  appVersion: '0.1.0',
};

export default config;
