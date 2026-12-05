```
echo "API_KEY=$(openssl rand -hex 24)" > .env && cat .env
docker compose up -d --build
```
open in browser :
```
http://localhost:7900
```
