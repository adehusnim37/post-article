package db

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"post-article-backend/internal/config"
)

func Open(ctx context.Context, cfg config.Config) (*sql.DB, error) {
	return openDSN(ctx, cfg.DatabaseDSN())
}

func OpenForMigrate(ctx context.Context, cfg config.Config) (*sql.DB, error) {
	return openDSN(ctx, cfg.MigrateDSN())
}

func openDSN(ctx context.Context, dsn string) (*sql.DB, error) {
	conn, err := sql.Open("mysql", dsn)
	if err != nil {
		return nil, fmt.Errorf("open mysql: %w", err)
	}

	conn.SetMaxOpenConns(20)
	conn.SetMaxIdleConns(10)
	conn.SetConnMaxLifetime(30 * time.Minute)

	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	if err := conn.PingContext(pingCtx); err != nil {
		_ = conn.Close()
		return nil, fmt.Errorf("ping mysql: %w", err)
	}

	return conn, nil
}

func EnsureDatabase(ctx context.Context, cfg config.Config) error {
	conn, err := sql.Open("mysql", cfg.ServerDSN())
	if err != nil {
		return fmt.Errorf("open mysql server: %w", err)
	}
	defer conn.Close()

	safeName := strings.ReplaceAll(cfg.DBName, "`", "``")
	query := fmt.Sprintf(
		"CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
		safeName,
	)

	if _, err := conn.ExecContext(ctx, query); err != nil {
		return fmt.Errorf("create database %q: %w", cfg.DBName, err)
	}
	return nil
}
