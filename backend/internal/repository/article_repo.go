package repository

import (
	"context"
	"database/sql"
	"errors"

	"post-article-backend/internal/model"
)

var ErrNotFound = errors.New("article not found")

type ArticleRepository interface {
	Create(ctx context.Context, input model.ArticleInput) (int, error)
	List(ctx context.Context, limit, offset int) ([]model.Article, error)
	GetByID(ctx context.Context, id int) (model.Article, error)
	Update(ctx context.Context, id int, input model.ArticleInput) error
	Delete(ctx context.Context, id int) error
}

type MySQLArticleRepository struct {
	db *sql.DB
}

func NewMySQLArticleRepository(db *sql.DB) *MySQLArticleRepository {
	return &MySQLArticleRepository{db: db}
}

func (r *MySQLArticleRepository) Create(ctx context.Context, input model.ArticleInput) (int, error) {
	const query = `
		INSERT INTO posts (Title, Content, Category, Status)
		VALUES (?, ?, ?, ?)
	`
	res, err := r.db.ExecContext(ctx, query, input.Title, input.Content, input.Category, input.Status)
	if err != nil {
		return 0, err
	}
	id, err := res.LastInsertId()
	if err != nil {
		return 0, err
	}
	return int(id), nil
}

func (r *MySQLArticleRepository) List(ctx context.Context, limit, offset int) ([]model.Article, error) {
	const query = `
		SELECT Id, Title, Content, Category, Status, Created_date, Updated_date
		FROM posts
		ORDER BY Id DESC
		LIMIT ? OFFSET ?
	`
	rows, err := r.db.QueryContext(ctx, query, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	articles := make([]model.Article, 0)
	for rows.Next() {
		var a model.Article
		if err := rows.Scan(
			&a.ID,
			&a.Title,
			&a.Content,
			&a.Category,
			&a.Status,
			&a.CreatedDate,
			&a.UpdatedDate,
		); err != nil {
			return nil, err
		}
		articles = append(articles, a)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return articles, nil
}

func (r *MySQLArticleRepository) GetByID(ctx context.Context, id int) (model.Article, error) {
	const query = `
		SELECT Id, Title, Content, Category, Status, Created_date, Updated_date
		FROM posts
		WHERE Id = ?
	`
	var a model.Article
	err := r.db.QueryRowContext(ctx, query, id).Scan(
		&a.ID,
		&a.Title,
		&a.Content,
		&a.Category,
		&a.Status,
		&a.CreatedDate,
		&a.UpdatedDate,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Article{}, ErrNotFound
	}
	if err != nil {
		return model.Article{}, err
	}
	return a, nil
}

func (r *MySQLArticleRepository) Update(ctx context.Context, id int, input model.ArticleInput) error {
	const query = `
		UPDATE posts
		SET Title = ?, Content = ?, Category = ?, Status = ?, Updated_date = CURRENT_TIMESTAMP
		WHERE Id = ?
	`
	res, err := r.db.ExecContext(ctx, query, input.Title, input.Content, input.Category, input.Status, id)
	if err != nil {
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if affected > 0 {
		return nil
	}

	// MySQL reports 0 affected rows when values are unchanged; verify existence explicitly.
	var exists int
	err = r.db.QueryRowContext(ctx, `SELECT 1 FROM posts WHERE Id = ?`, id).Scan(&exists)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func (r *MySQLArticleRepository) Delete(ctx context.Context, id int) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM posts WHERE Id = ?`, id)
	if err != nil {
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		return ErrNotFound
	}
	return nil
}
