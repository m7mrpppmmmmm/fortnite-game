# ---------- Development Stage ----------
FROM node:20-alpine AS development
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--host"]

# ---------- Build Stage ----------
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# تأكد أن vite.config.ts و src و public موجودين
RUN npm run build

# ---------- Production Stage ----------
FROM nginx:alpine AS production
# نسخ إعداد Nginx المخصص إن وُجد
COPY nginx.conf /etc/nginx/conf.d/default.conf
# نسخ ملفات البناء إلى مجلد Nginx الافتراضي
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
