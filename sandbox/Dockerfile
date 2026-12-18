FROM node:20-alpine

# Keamanan: Buat user non-root 'sandboxuser' tanpa privilege root
RUN addgroup -S sandboxgroup && adduser -S sandboxuser -G sandboxgroup

WORKDIR /app

# Copy dependency definition
COPY package*.json ./

RUN npm install --production

# Copy runner script
COPY runner.js ./

# Set kepemilikan ke user non-root
RUN chown -R sandboxuser:sandboxgroup /app

USER sandboxuser

EXPOSE 3001

CMD ["node", "runner.js"]
