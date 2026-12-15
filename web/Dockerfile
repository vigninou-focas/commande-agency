FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY . .

# L'URL de l'API est figée à la compilation : elle finit dans le bundle.
ARG VITE_API_URL=http://localhost:3000
ENV VITE_API_URL=$VITE_API_URL

# Adresse de l'APK Android, publié en pièce jointe d'une « release ». Vide par
# défaut : la page d'installation se limite alors à la version web, qui ne
# dépend d'aucun fichier à héberger.
ARG VITE_APK_URL=
ENV VITE_APK_URL=$VITE_APK_URL

RUN npm run build


FROM nginxinc/nginx-unprivileged:1-alpine AS runtime

# Origine autorisée par la directive connect-src de la CSP.
ENV API_ORIGIN=http://localhost:3000

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
