# Minimal container: no dev dependencies, non-root user, read-only file system friendly.
FROM node:20-alpine
WORKDIR /app
COPY core ./core
COPY web/server.js ./web/server.js
COPY web/public ./web/public
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "web/server.js"]
# Run with: docker run --read-only --cap-drop ALL --security-opt no-new-privileges -p 8080:8080 gdpr-check
