FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3004
ENV HOSTNAME=0.0.0.0

COPY .next/standalone ./
COPY .next/static ./.next/static

EXPOSE 3004

CMD ["node", "server.js"]
