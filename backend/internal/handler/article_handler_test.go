package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sort"
	"strings"
	"testing"
	"time"

	"post-article-backend/internal/model"
	"post-article-backend/internal/repository"
)

type memoryRepo struct {
	nextID int
	items  map[int]model.Article
}

func newMemoryRepo() *memoryRepo {
	return &memoryRepo{nextID: 1, items: make(map[int]model.Article)}
}

func (m *memoryRepo) Create(_ context.Context, input model.ArticleInput) (int, error) {
	id := m.nextID
	m.nextID++
	now := time.Now().UTC()
	m.items[id] = model.Article{
		ID:          id,
		Title:       input.Title,
		Content:     input.Content,
		Category:    input.Category,
		Status:      input.Status,
		CreatedDate: now,
		UpdatedDate: now,
	}
	return id, nil
}

func (m *memoryRepo) List(_ context.Context, limit, offset int) ([]model.Article, error) {
	all := make([]model.Article, 0, len(m.items))
	for _, a := range m.items {
		all = append(all, a)
	}
	sort.Slice(all, func(i, j int) bool { return all[i].ID > all[j].ID })
	if offset >= len(all) {
		return []model.Article{}, nil
	}
	end := offset + limit
	if end > len(all) {
		end = len(all)
	}
	return all[offset:end], nil
}

func (m *memoryRepo) GetByID(_ context.Context, id int) (model.Article, error) {
	a, ok := m.items[id]
	if !ok {
		return model.Article{}, repository.ErrNotFound
	}
	return a, nil
}

func (m *memoryRepo) Update(_ context.Context, id int, input model.ArticleInput) error {
	a, ok := m.items[id]
	if !ok {
		return repository.ErrNotFound
	}
	a.Title = input.Title
	a.Content = input.Content
	a.Category = input.Category
	a.Status = input.Status
	a.UpdatedDate = time.Now().UTC()
	m.items[id] = a
	return nil
}

func (m *memoryRepo) Delete(_ context.Context, id int) error {
	if _, ok := m.items[id]; !ok {
		return repository.ErrNotFound
	}
	delete(m.items, id)
	return nil
}

func validPayload(status string) model.ArticleInput {
	return model.ArticleInput{
		Title:    "Designing Resilient REST APIs in Go",
		Content:  strings.Repeat("Clear architecture and strict validation keep services maintainable over time. ", 4),
		Category: "Engineering",
		Status:   status,
	}
}

func newTestMux(repo repository.ArticleRepository) *http.ServeMux {
	mux := http.NewServeMux()
	NewArticleHandler(repo, nil).Register(mux)
	return mux
}

func TestArticleCRUDAndPagination(t *testing.T) {
	repo := newMemoryRepo()
	mux := newTestMux(repo)

	// 1. Create two articles via POST /article/
	for _, status := range []string{"publish", "draft"} {
		body, _ := json.Marshal(validPayload(status))
		req := httptest.NewRequest(http.MethodPost, "/article/", bytes.NewReader(body))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusCreated {
			t.Fatalf("expected 201, got %d: %s", rec.Code, rec.Body.String())
		}
		if strings.TrimSpace(rec.Body.String()) != "{}" {
			t.Fatalf("expected empty JSON object, got %s", rec.Body.String())
		}
	}

	// 2. List with limit & offset via GET /article/<limit>/<offset>
	req := httptest.NewRequest(http.MethodGet, "/article/1/0", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var list []model.Article
	if err := json.Unmarshal(rec.Body.Bytes(), &list); err != nil {
		t.Fatalf("unmarshal list: %v", err)
	}
	if len(list) != 1 || list[0].ID != 2 {
		t.Fatalf("expected 1 newest article (id=2), got %+v", list)
	}

	// 3. Get single article via GET /article/<id>
	req = httptest.NewRequest(http.MethodGet, "/article/1", nil)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var single model.Article
	if err := json.Unmarshal(rec.Body.Bytes(), &single); err != nil {
		t.Fatalf("unmarshal single: %v", err)
	}
	if single.ID != 1 || single.Status != "publish" {
		t.Fatalf("unexpected article: %+v", single)
	}

	// 4. Update article via PUT /article/<id> to thrash
	updated := validPayload("thrash")
	updated.Title = "Updated Resilient REST APIs in Go"
	body, _ := json.Marshal(updated)
	req = httptest.NewRequest(http.MethodPut, "/article/1", bytes.NewReader(body))
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if strings.TrimSpace(rec.Body.String()) != "{}" {
		t.Fatalf("expected empty JSON object, got %s", rec.Body.String())
	}

	// Verify PATCH and POST update also succeed
	for _, method := range []string{http.MethodPatch, http.MethodPost} {
		req = httptest.NewRequest(method, "/article/1", bytes.NewReader(body))
		rec = httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("%s /article/1 expected 200, got %d", method, rec.Code)
		}
	}

	// 5. Delete article via DELETE /article/<id>
	req = httptest.NewRequest(http.MethodDelete, "/article/1", nil)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}

	// Confirm deleted returns 404
	req = httptest.NewRequest(http.MethodGet, "/article/1", nil)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 after delete, got %d", rec.Code)
	}
}

func TestArticleValidationErrors(t *testing.T) {
	mux := newTestMux(newMemoryRepo())

	bad := model.ArticleInput{
		Title:    "Too short",
		Content:  "Way under two hundred characters.",
		Category: "Go",
		Status:   "trash", // spec strictly requires "thrash"
	}
	body, _ := json.Marshal(bad)
	req := httptest.NewRequest(http.MethodPost, "/article/", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", rec.Code)
	}

	var resp struct {
		Error  string            `json:"error"`
		Errors map[string]string `json:"errors"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("unmarshal validation error: %v", err)
	}
	for _, field := range []string{"title", "content", "category", "status"} {
		if resp.Errors[field] == "" {
			t.Errorf("expected validation error for %q, got %+v", field, resp.Errors)
		}
	}
}

func TestInvalidPathParamsAndEmptyList(t *testing.T) {
	mux := newTestMux(newMemoryRepo())

	// Empty list returns [] instead of null
	req := httptest.NewRequest(http.MethodGet, "/article/10/0", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if strings.TrimSpace(rec.Body.String()) != "[]" {
		t.Fatalf("expected [], got %s", rec.Body.String())
	}

	cases := []string{
		"/article/0/0",
		"/article/10/-1",
		"/article/abc/0",
		"/article/not-an-id",
	}
	for _, path := range cases {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("GET %s expected 400, got %d", path, rec.Code)
		}
	}
}
