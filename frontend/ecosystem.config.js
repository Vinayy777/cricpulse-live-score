const path = require('path');

module.exports = {
  apps: [
    {
      name: 'cricket-frontend',
      script: path.join(__dirname, 'node_modules', 'next', 'dist', 'bin', 'next'),
      args: 'start -p 3005 -H 0.0.0.0',
      cwd: __dirname,
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        PORT: 3005
      },
      error_file: path.join(__dirname, 'pm2-error.log'),
      out_file: path.join(__dirname, 'pm2-out.log'),
    }
  ]
};
