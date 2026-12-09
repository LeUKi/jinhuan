// 生成 deploy/nginx-meme.conf 与 deploy/proxy.conf。
//   node deploy/gen-nginx.mjs
import fs from 'node:fs'

fs.writeFileSync('deploy/nginx-meme.conf', `# 尽欢 Nginx 配置（node deploy/gen-nginx.mjs 生成）
# Cloudflare（代理） → 本机 Nginx :443 → Node :8080。80/443 只对 Cloudflare 开放（ufw）。
upstream meme_app { server 127.0.0.1:8080; keepalive 32; }

# 还原访客真实 IP：Cloudflare 网段由 deploy/update-cloudflare-ips.sh 生成
include /meme/config/cloudflare-ips.conf;
real_ip_header CF-Connecting-IP;

# 在默认格式末尾加上耗时：rt 请求总耗时，urt 程序处理耗时（排查 Cloudflare 524 等超时用）
log_format meme_timed '$remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent" rt=$request_time urt=$upstream_response_time';

server {
  listen 80 default_server;
  listen [::]:80 default_server;
  server_name _;
  return 301 https://$host$request_uri;
}

server {
  # Nginx 1.24 用 listen ... http2 的写法
  listen 443 ssl http2 default_server;
  listen [::]:443 ssl http2 default_server;
  server_name 52dmeme.com www.52dmeme.com;
  ssl_certificate     /meme/config/tls/origin.pem;
  ssl_certificate_key /meme/config/tls/origin.key;

  root /meme/app/current/client;
  client_max_body_size 130m;
  access_log /meme/logs/nginx-access.log meme_timed;
  error_log  /meme/logs/nginx-error.log warn;

  # Nginx 自带的类型表里没有这几种
  include /etc/nginx/mime.types;
  types { application/manifest+json webmanifest; text/plain atlas; application/octet-stream skel; }

  gzip on; gzip_comp_level 5; gzip_min_length 1024;
  gzip_types text/css text/javascript application/javascript application/json image/svg+xml text/plain application/manifest+json;

  # 登录页依赖的构建资源不包含社区内容。
  location ~ ^/assets/app-[a-zA-Z0-9_-]+\\.(js|css)$ {
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
  }
  location ~ ^/(logo\\.svg|favicon\\.svg|sw\\.js)$ {
    try_files $uri =404;
    add_header Cache-Control "no-cache";
  }

  location = /_meme_session {
    internal;
    proxy_pass http://meme_app/api/internal/session-check;
    proxy_pass_request_body off;
    proxy_set_header Content-Length "";
    include /meme/config/proxy.conf;
  }

  # 群聊 WebSocket 使用独立的 Upgrade 配置，普通 HTTP 仍复用上游连接
  location = /api/chat/ws {
    proxy_pass http://meme_app;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header CF-Connecting-IP $remote_addr;
    proxy_read_timeout 75s;
    proxy_send_timeout 75s;
  }

  # 动态路由由应用验证会话或各自的协议凭据。
  location ~ ^/(api|auth|img|m|s|i|chat|autumn|dou|draw|novels|arcade|hb|oauth|\\.well-known)(/|$) {
    proxy_pass http://meme_app;
    include /meme/config/proxy.conf;
  }
  location ~ ^/(|ext|login|register|reset|welcome|account-password\\.html)$ {
    proxy_pass http://meme_app;
    include /meme/config/proxy.conf;
  }

  # 静态内容沿用 Nginx 的 Range 支持。未登录由应用决定返回 401 还是跳转。
  location / {
    auth_request /_meme_session;
    error_page 401 = @app;
    try_files $uri @app;
    etag off;
    if_modified_since off;
    add_header Cache-Control "private, no-store" always;
    add_header CDN-Cache-Control "no-store" always;
  }
  location @app { proxy_pass http://meme_app; include /meme/config/proxy.conf; }
}
`)

fs.writeFileSync('deploy/proxy.conf', `proxy_http_version 1.1;
proxy_set_header Connection "";
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Host $host;
proxy_set_header X-Forwarded-Proto https;
proxy_set_header CF-Connecting-IP $remote_addr;
proxy_read_timeout 120s;
proxy_send_timeout 120s;
# AI 回复等流式响应不缓冲；大文件上传直接转给程序
proxy_buffering off;
proxy_request_buffering off;
`)
console.log('已生成 deploy/nginx-meme.conf、deploy/proxy.conf')
