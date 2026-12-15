
# frontend docker 
FROM node:22-alpine AS frontend-builder

COPY ./Frontend /app

WORKDIR /app

RUN npm install

RUN npm run build  

#backend docker
FROM node:22-alpine

COPY ./Backend /app

WORKDIR /app

RUN npm install

COPY --from=frontend-builder app/dist/ app/public

CMD [ "node" , "server.js"]