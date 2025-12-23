FROM node:20

WORKDIR /app

COPY package*.json ./
RUN npm install

# 이 줄 추가
COPY .env ./

COPY . .

CMD ["npm", "start"]