import { createApp } from './app.js';
import { parseEnv } from './config/env.js';

let env;
try {
  env = parseEnv();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
}

const app = createApp({ corsOrigin: env.CORS_ORIGIN });

app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`Backend listening on http://0.0.0.0:${env.PORT}`);
});
