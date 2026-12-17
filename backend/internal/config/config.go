package config

import (
	"fmt"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	AppPort    string
	CORSOrigin string
	DBHost     string
	DBPort     string
	DBUser     string
	DBPassword string
	DBName     string
}

func Load() Config {
	_ = godotenv.Load()

	return Config{
		AppPort:    envOrDefault("APP_PORT", "8080"),
		CORSOrigin: envOrDefault("CORS_ORIGIN", "http://localhost:5173"),
		DBHost:     envOrDefault("DB_HOST", "127.0.0.1"),
		DBPort:     envOrDefault("DB_PORT", "3306"),
		DBUser:     envOrDefault("DB_USER", "root"),
		DBPassword: envOrDefault("DB_PASSWORD", ""),
		DBName:     envOrDefault("DB_NAME", "article"),
	}
}

func (c Config) ServerDSN() string {
	return fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/?parseTime=true&loc=UTC&charset=utf8mb4&collation=utf8mb4_unicode_ci",
		c.DBUser, c.DBPassword, c.DBHost, c.DBPort,
	)
}

func (c Config) DatabaseDSN() string {
	return fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?parseTime=true&loc=UTC&charset=utf8mb4&collation=utf8mb4_unicode_ci",
		c.DBUser, c.DBPassword, c.DBHost, c.DBPort, c.DBName,
	)
}

func (c Config) MigrateDSN() string {
	return c.DatabaseDSN() + "&multiStatements=true"
}

func envOrDefault(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
