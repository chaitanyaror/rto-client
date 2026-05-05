import { createClient } from 'redis';

const host = process.env.REDIS_HOST || 'localhost';
const port = process.env.REDIS_PORT || '6379';
const password = process.env.REDIS_PASSWORD;
const db = process.env.REDIS_DB || '0';

const url = password
  ? `redis://:${password}@${host}:${port}/${db}`
  : `redis://${host}:${port}/${db}`;

const redisClient = createClient({ url });

redisClient.on('error', (err) => console.error('Redis Client Error', err));

let connected = false;

export async function getRedis() {
  if (!connected) {
    await redisClient.connect();
    connected = true;
  }
  return redisClient;
}

export default redisClient;
