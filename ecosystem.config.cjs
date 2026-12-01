// PM2: pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: "nexo",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      cwd: __dirname,
      env: {
        NODE_ENV: "production",
        TZ: "America/Santo_Domingo",
      },
      max_memory_restart: "600M",
    },
  ],
};
