module.exports = {
  apps: [
    {
      name: 'relaxchiloe',
      script: 'server/index.js',
      instances: 1, // Single instance required for SQLite WAL write safety
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 4000,
      },
    },
  ],
};
