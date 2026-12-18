FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data
COPY --from=build /app/dist ./dist
COPY --from=build /app/lib ./lib
COPY --from=build /app/src/themes.js /app/src/languages.js /app/src/more-greetings.js ./src/
COPY --from=build /app/server.js /app/package.json ./
RUN mkdir /data && chown node /data
VOLUME /data
USER node
EXPOSE 8080
CMD ["node", "server.js"]
