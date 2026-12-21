declare module "mespeak" {
  const engine: {
    loadConfig: (config: object) => void;
    loadVoice: (voice: object) => void;
    speak: (text: string, options: object) => Buffer;
  };
  export default engine;
}
