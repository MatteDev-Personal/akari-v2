FROM node:20-alpine
WORKDIR /app

ENV TZ=Europe/Rome \
    NODE_ENV=production

RUN apk add --no-cache tzdata && \
    cp /usr/share/zoneinfo/Europe/Rome /etc/localtime && \
    echo "Europe/Rome" > /etc/timezone

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

RUN chown -R node:node /app
USER node

CMD ["node", "src/index.js"]
