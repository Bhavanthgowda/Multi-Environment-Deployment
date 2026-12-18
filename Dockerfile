FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY app.js ./
COPY public ./public

RUN mkdir -p /app/data
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]

