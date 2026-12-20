# The tag must match the @playwright/test version in package.json.
FROM mcr.microsoft.com/playwright:v1.66.0-noble
WORKDIR /repo/src/e2e

COPY src/e2e/package.json src/e2e/package-lock.json ./
RUN npm ci

COPY src/e2e/ ./
COPY src/frontend/athlify/src/i18n/locales/de.json /repo/src/frontend/athlify/src/i18n/locales/de.json
COPY src/frontend/athlify/src/i18n/locales/en.json /repo/src/frontend/athlify/src/i18n/locales/en.json
RUN npm run typecheck

ENTRYPOINT ["npm", "test", "--"]
