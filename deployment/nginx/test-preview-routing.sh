#!/bin/sh
# 驗 blog.learn-or-die.com.conf 的轉送規則(票 16,決策 17-1 第 6 點):抓預覽的機器人打文章頁 → 後端預覽小網頁;
# 讀者(含 LINE 內建瀏覽器)照舊拿到網站本身;/sitemap.xml → 後端網站地圖。任何一條不符就以非零結束。
#
# 用法: deployment/nginx/test-preview-routing.sh [nginx 映像 tag,預設 1.18.0 —— 檔頭寫的伺服器版本]
# 需要 docker 與 openssl;會起兩個容器、一個網路,結束時收掉。容器與網路都貼 $LABEL(可用環境變數覆寫)。
# 假後端是一台自簽憑證的 nginx,網路別名 blog-api.learn-or-die.com,原樣回它收到的網址,所以這裡驗的是「轉到哪」,不是後端內容
# (後端內容由後端 repo 的 tests/Feature/V1/PostPreviewTest.php、SitemapTest.php 驗)。
set -eu

VERSION=${1:-1.18.0}
LABEL=${LABEL:-purpose=blog-preview-routing-test}
CONF=$(cd "$(dirname "$0")" && pwd)/blog.learn-or-die.com.conf
TMP=$(mktemp -d)
NET=preview-routing-$$
FE=preview-fe-$$
API=preview-api-$$

cleanup() {
    docker rm -f "$FE" "$API" >/dev/null 2>&1 || true
    docker network rm "$NET" >/dev/null 2>&1 || true
    rm -rf "$TMP"
}
trap cleanup EXIT

mkdir -p "$TMP/le/live/blog.learn-or-die.com" "$TMP/build" "$TMP/api"
openssl req -x509 -nodes -newkey rsa:2048 -days 1 -subj /CN=test \
    -keyout "$TMP/le/live/blog.learn-or-die.com/privkey.pem" -out "$TMP/le/live/blog.learn-or-die.com/fullchain.pem" 2>/dev/null
openssl dhparam -out "$TMP/le/ssl-dhparams.pem" 2048 2>/dev/null  # 1024 位元新版 OpenSSL 會拒收(dh key too small)
echo 'ssl_session_cache shared:le_nginx_SSL:1m;' > "$TMP/le/options-ssl-nginx.conf"
echo 'SPA-INDEX' > "$TMP/build/index.html"
cp "$TMP/le/live/blog.learn-or-die.com/"*.pem "$TMP/api/"
cat > "$TMP/api/default.conf" <<'EOF'
server {
    listen 443 ssl;
    ssl_certificate /api/fullchain.pem;
    ssl_certificate_key /api/privkey.pem;
    default_type text/plain;
    location / { return 200 "API $request_uri"; }
}
EOF

docker network create --label "$LABEL" "$NET" >/dev/null
docker run -d --label "$LABEL" --name "$API" --network "$NET" --network-alias blog-api.learn-or-die.com \
    -v "$TMP/api:/api:ro" -v "$TMP/api/default.conf:/etc/nginx/conf.d/default.conf:ro" nginx:alpine >/dev/null
sleep 1
docker run -d --label "$LABEL" --name "$FE" --network "$NET" \
    -v "$CONF:/etc/nginx/conf.d/default.conf:ro" -v "$TMP/le:/etc/letsencrypt:ro" -v "$TMP/build:/var/www/html/blog/build:ro" \
    "nginx:$VERSION" >/dev/null
sleep 1
if [ "$(docker inspect -f '{{.State.Running}}' "$FE")" != true ]; then docker logs "$FE"; exit 1; fi
docker exec "$FE" nginx -t

FAILED=0
expect() { # expect <預期回應內文> <User-Agent> <路徑>
    GOT=$(docker run --rm --label "$LABEL" --network "$NET" curlimages/curl -sk -A "$2" "https://$FE$3" | tr -d '\n')
    if [ "$GOT" = "$1" ]; then echo "ok   $3  [$2]"; else echo "FAIL $3  [$2]  預期「${1}」,拿到「${GOT}」"; FAILED=1; fi
}

PREVIEW='API /api/v1/posts/12/preview'
expect "$PREVIEW" 'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)' '/single-post?post_id=12'
expect "$PREVIEW" 'facebookexternalhit/1.1;line-poker/1.0' '/single-post?post_id=12'
expect "$PREVIEW" 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)' '/single-post?post_id=12&fbclid=abc'
expect "$PREVIEW" 'Twitterbot/1.0' '/single-post?post_id=12'
expect "$PREVIEW" 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)' '/single-post?post_id=12'
expect "$PREVIEW" 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)' '/single-post?post_id=12'
expect "$PREVIEW" 'TelegramBot (like TwitterBot)' '/single-post?post_id=12'
expect 'SPA-INDEX' 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' '/single-post?post_id=12'
expect 'SPA-INDEX' 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/13.0.0' '/single-post?post_id=12'
expect 'SPA-INDEX' 'Twitterbot/1.0' '/single-post?post_id=12abc'
expect 'SPA-INDEX' 'Twitterbot/1.0' '/single-post'
expect 'SPA-INDEX' 'Twitterbot/1.0' '/'
expect 'API /api/v1/sitemap.xml' 'Mozilla/5.0' '/sitemap.xml'

# 新開的 location 沒有自己的 add_header,所以 server 層的安全標頭照樣送出(讀者與機器人都看)。
expect_headers() { # expect_headers <User-Agent> <路徑>
    HEADERS=$(docker run --rm --label "$LABEL" --network "$NET" curlimages/curl -sk -D - -o /dev/null -A "$1" "https://$FE$2")
    for name in Strict-Transport-Security Content-Security-Policy X-Content-Type-Options; do
        if echo "$HEADERS" | grep -qi "^$name:"; then echo "ok   $2  [$1] 帶 $name"; else echo "FAIL $2  [$1] 少了 $name"; FAILED=1; fi
    done
}
expect_headers 'Mozilla/5.0 (Macintosh) Chrome/130.0' '/single-post?post_id=12'
expect_headers 'Twitterbot/1.0' '/single-post?post_id=12'
expect_headers 'Mozilla/5.0' '/sitemap.xml'

exit $FAILED
