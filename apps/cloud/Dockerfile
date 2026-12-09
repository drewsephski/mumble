# Build from the repository root:
#   docker build -f apps/cloud/Dockerfile -t mumble-cloud .
FROM node:24-slim
RUN npm install --global pnpm@11.28.9

WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches patches
COPY apps/cloud/package.json apps/cloud/
RUN pnpm install --frozen-lockfile --prod --filter @amical/cloud \
  && rm -rf /root/.cache /root/.local /root/.npm

COPY apps/cloud/src apps/cloud/src
COPY apps/cloud/public apps/cloud/public

WORKDIR /app/apps/cloud
ENV NODE_ENV=production
USER node
EXPOSE 8787
CMD ["node", "--import", "tsx", "src/main.ts"]
