module.exports = {
  apps: [
    {
      name: 'api',
      script: 'uv',
      args: 'run run.py',
      interpreter: 'none',
      cwd: './',
    },
    {
      name: 'frontend',
      script: 'pnpm',
      args: 'run dev',
      interpreter: 'none',
      cwd: './frontend',
    },
  ],
};
