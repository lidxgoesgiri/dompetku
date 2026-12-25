import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import { createRoutes } from './routes/index.js';
import { notFound } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { parseEnv, parseAuthEnv } from './config/env.js';
import { createAccountRepository } from './repositories/account.repository.js';
import { createAuthService } from './services/auth.service.js';
import { getDatabase } from './config/database.js';
import { createWalletService } from './services/wallet.service.js';
import { authenticate } from './middlewares/auth.middleware.js';
export function createApp(
  env = parseEnv(process.env),
  checkDatabase = () => getDatabase().raw('select 1'),
  options = {},
) {
  const app = express();
  if (process.env.TRUST_PROXY)
    app.set('trust proxy', Number(process.env.TRUST_PROXY));
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json({ limit: '100kb' }));
  app.use(
    express.static(fileURLToPath(new URL('../public/', import.meta.url))),
  );
  const repository = createAccountRepository(options.database || getDatabase);
  const service = createAuthService(
    repository,
    options.tokenConfig || (() => parseAuthEnv(process.env)),
  );
  const walletService = createWalletService(
    options.database || getDatabase,
    options.clock,
  );
  const authMiddleware = authenticate(
    options.tokenConfig || (() => parseAuthEnv(process.env)),
  );
  app.use(createRoutes(checkDatabase, service, authMiddleware, walletService));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
export default createApp;
