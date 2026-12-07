# Stage 1: Build & Publish using .NET 9 SDK
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Restore dependencies separately for faster cached builds
COPY CricketScoring.Api.csproj ./
RUN dotnet restore CricketScoring.Api.csproj

# Copy remaining source and publish Release build
COPY . .
RUN dotnet publish CricketScoring.Api.csproj -c Release -o /app/publish --no-restore

# Stage 2: Lightweight ASP.NET Core 9 Runtime
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish .
RUN mkdir -p /app/logs && chown -R $APP_UID:$APP_UID /app

USER $APP_UID

ENV ASPNETCORE_URLS=http://+:5000
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 5000

ENTRYPOINT ["dotnet", "CricketScoring.Api.dll"]
