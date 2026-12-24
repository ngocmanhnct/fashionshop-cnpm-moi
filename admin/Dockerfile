# Image cho web quản trị (React), cùng cách làm với frontend/Dockerfile.
# 2 giai đoạn: (1) Node build ra file tĩnh trong dist/, (2) Nginx phục vụ đúng các file đó.

# ---- Giai đoạn 1: build ----
FROM node:26-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Vite "đóng cứng" biến VITE_* vào file JS lúc build (không đọc lúc chạy như backend),
# nên địa chỉ backend và địa chỉ cửa hàng (lấy ảnh sản phẩm) phải truyền vào đây qua build arg.
ARG VITE_API_BASE_URL=http://localhost:8080
ARG VITE_SHOP_URL=http://localhost:3000
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_SHOP_URL=$VITE_SHOP_URL
RUN npm run build

# ---- Giai đoạn 2: chạy ----
FROM nginx:1.31-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
