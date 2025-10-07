/**
 * PM2 Ecosystem Configuration for Edu-Nexus
 * PM2를 사용한 개발 서버 관리
 */

module.exports = {
  apps: [
    {
      name: 'edu-nexus',
      script: 'npx',
      args: 'wrangler pages dev dist --ip 0.0.0.0 --port 3000',
      cwd: '/home/user/edu-nexus',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      watch: false, // Wrangler가 자체 Hot Reload 제공
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '500M',
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      kill_timeout: 5000,
      restart_delay: 2000
    }
  ],

  deploy: {
    production: {
      user: 'node',
      host: 'your-server.com',
      ref: 'origin/main',
      repo: 'git@github.com:edu-nexus/platform.git',
      path: '/var/www/edu-nexus',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.cjs --env production',
      'pre-setup': ''
    }
  }
};