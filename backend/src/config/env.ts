import 'dotenv/config';
import path from 'path';

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
};

/** Typed, validated runtime configuration. Fails fast on startup if something is missing. */
export const loadConfig = () => ({
  port: Number(process.env.PORT ?? 4000),
  mongoUri: required('MONGODB_URI'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as `${number}d`,
  clientOrigin: process.env.CLIENT_ORIGIN,
  staticDir: process.env.STATIC_DIR ?? path.resolve(__dirname, '../../../frontend/dist'),
});
