# =========================
# Fly.io Discord Bot Dockerfile
# =========================
FROM node:20-slim

# 기본 작업 디렉토리
WORKDIR /app

# 패키지 파일만 먼저 복사 (캐시 최적화)
COPY package.json package-lock.json ./

# production 의존성만 설치
RUN npm ci --omit=dev

# 나머지 소스 복사
COPY . .

# 환경 변수
ENV NODE_ENV=production

# Discord 봇 실행
CMD ["node", "index.js"]
