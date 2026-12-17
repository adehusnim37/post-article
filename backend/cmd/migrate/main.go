package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"os"
	"time"

	"github.com/golang-migrate/migrate/v4"
	"github.com/golang-migrate/migrate/v4/database/mysql"
	"github.com/golang-migrate/migrate/v4/source/iofs"
	"post-article-backend/internal/config"
	"post-article-backend/internal/db"
	"post-article-backend/migrations"
)

func main() {
	direction := flag.String("dir", "up", "migration direction: up, down, or version")
	flag.Parse()

	cfg := config.Load()
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := db.EnsureDatabase(ctx, cfg); err != nil {
		fatalf("ensure database: %v", err)
	}

	conn, err := db.OpenForMigrate(ctx, cfg)
	if err != nil {
		fatalf("connect database: %v", err)
	}
	defer conn.Close()

	sourceDriver, err := iofs.New(migrations.FS, ".")
	if err != nil {
		fatalf("load embedded migrations: %v", err)
	}

	dbDriver, err := mysql.WithInstance(conn, &mysql.Config{})
	if err != nil {
		fatalf("init mysql migrate driver: %v", err)
	}

	m, err := migrate.NewWithInstance("iofs", sourceDriver, cfg.DBName, dbDriver)
	if err != nil {
		fatalf("create migrator: %v", err)
	}
	defer m.Close()

	switch *direction {
	case "up":
		err = m.Up()
		if errors.Is(err, migrate.ErrNoChange) {
			fmt.Println("migrations: already up to date")
			return
		}
		if err != nil {
			fatalf("migrate up: %v", err)
		}
		fmt.Println("migrations: applied successfully")
	case "down":
		err = m.Down()
		if errors.Is(err, migrate.ErrNoChange) {
			fmt.Println("migrations: nothing to roll back")
			return
		}
		if err != nil {
			fatalf("migrate down: %v", err)
		}
		fmt.Println("migrations: rolled back successfully")
	case "version":
		v, dirty, err := m.Version()
		if errors.Is(err, migrate.ErrNilVersion) {
			fmt.Println("migrations: no version applied yet")
			return
		}
		if err != nil {
			fatalf("migrate version: %v", err)
		}
		fmt.Printf("migrations: version=%d dirty=%v\n", v, dirty)
	default:
		fatalf("unknown -dir value %q (expected up, down, or version)", *direction)
	}
}

func fatalf(format string, args ...any) {
	fmt.Fprintf(os.Stderr, format+"\n", args...)
	os.Exit(1)
}
