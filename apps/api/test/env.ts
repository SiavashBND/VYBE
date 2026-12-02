// Loaded by Jest before every test file.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://vybe:vybe@localhost:5432/vybe_test';
process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/1';
process.env.RATE_LIMIT_PER_MIN = '100000';
process.env.STORAGE_LOCAL_DIR =
  process.env.STORAGE_LOCAL_DIR ?? `/tmp/vybe-test-storage-${process.pid}`;
process.env.PUBLIC_API_URL = 'http://api.test';
