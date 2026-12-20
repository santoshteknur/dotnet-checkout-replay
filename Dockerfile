FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY angular.json tsconfig.json index.html main.ts ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY Checkout.csproj ./
RUN dotnet restore
COPY Program.cs cases.json ./
RUN dotnet publish -c Release --no-restore -o /publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /publish/ ./
COPY --from=ui /ui/dist/checkout/browser/ ./wwwroot/
ENV ASPNETCORE_HTTP_PORTS=8080
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "Checkout.dll"]
