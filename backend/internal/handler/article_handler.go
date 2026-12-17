package handler

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strconv"

	"post-article-backend/internal/model"
	"post-article-backend/internal/repository"
	"post-article-backend/internal/validator"
)

const maxBodyBytes = 1 << 20 // 1 MiB

type ArticleHandler struct {
	repo   repository.ArticleRepository
	logger *slog.Logger
}

func NewArticleHandler(repo repository.ArticleRepository, logger *slog.Logger) *ArticleHandler {
	if logger == nil {
		logger = slog.Default()
	}
	return &ArticleHandler{repo: repo, logger: logger}
}

func (h *ArticleHandler) Register(mux *http.ServeMux) {
	mux.HandleFunc("POST /article/{$}", h.Create)
	mux.HandleFunc("POST /article", h.Create)
	mux.HandleFunc("GET /article/{limit}/{offset}", h.List)
	mux.HandleFunc("GET /article/{id}", h.GetByID)
	mux.HandleFunc("PUT /article/{id}", h.Update)
	mux.HandleFunc("PATCH /article/{id}", h.Update)
	mux.HandleFunc("POST /article/{id}", h.Update)
	mux.HandleFunc("DELETE /article/{id}", h.Delete)
}

func (h *ArticleHandler) Create(w http.ResponseWriter, r *http.Request) {
	input, err := decodeInput(r)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON request body"})
		return
	}

	cleaned, fieldErrs := validator.ValidateArticle(input)
	if fieldErrs != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{
			"error":  "validation failed",
			"errors": fieldErrs,
		})
		return
	}

	if _, err := h.repo.Create(r.Context(), cleaned); err != nil {
		h.logger.Error("create article failed", "error", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to create article"})
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{})
}

func (h *ArticleHandler) List(w http.ResponseWriter, r *http.Request) {
	limit, err := parsePositiveInt(r.PathValue("limit"))
	if err != nil || limit > 500 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "limit must be an integer between 1 and 500"})
		return
	}

	offset, err := parseNonNegativeInt(r.PathValue("offset"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "offset must be a non-negative integer"})
		return
	}

	articles, err := h.repo.List(r.Context(), limit, offset)
	if err != nil {
		h.logger.Error("list articles failed", "error", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to load articles"})
		return
	}

	if articles == nil {
		articles = make([]model.Article, 0)
	}
	writeJSON(w, http.StatusOK, articles)
}

func (h *ArticleHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	id, err := parsePositiveInt(r.PathValue("id"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "id must be a positive integer"})
		return
	}

	article, err := h.repo.GetByID(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "article not found"})
		return
	}
	if err != nil {
		h.logger.Error("get article failed", "id", id, "error", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to load article"})
		return
	}

	writeJSON(w, http.StatusOK, article)
}

func (h *ArticleHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := parsePositiveInt(r.PathValue("id"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "id must be a positive integer"})
		return
	}

	input, err := decodeInput(r)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON request body"})
		return
	}

	cleaned, fieldErrs := validator.ValidateArticle(input)
	if fieldErrs != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{
			"error":  "validation failed",
			"errors": fieldErrs,
		})
		return
	}

	err = h.repo.Update(r.Context(), id, cleaned)
	if errors.Is(err, repository.ErrNotFound) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "article not found"})
		return
	}
	if err != nil {
		h.logger.Error("update article failed", "id", id, "error", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to update article"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{})
}

func (h *ArticleHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := parsePositiveInt(r.PathValue("id"))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "id must be a positive integer"})
		return
	}

	err = h.repo.Delete(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "article not found"})
		return
	}
	if err != nil {
		h.logger.Error("delete article failed", "id", id, "error", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to delete article"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{})
}

func decodeInput(r *http.Request) (model.ArticleInput, error) {
	var input model.ArticleInput
	dec := json.NewDecoder(io.LimitReader(r.Body, maxBodyBytes))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&input); err != nil {
		return model.ArticleInput{}, err
	}
	// Reject trailing tokens after the JSON object.
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		return model.ArticleInput{}, errors.New("unexpected trailing data")
	}
	return input, nil
}

func parsePositiveInt(raw string) (int, error) {
	v, err := strconv.Atoi(raw)
	if err != nil || v <= 0 {
		return 0, errors.New("must be positive")
	}
	return v, nil
}

func parseNonNegativeInt(raw string) (int, error) {
	v, err := strconv.Atoi(raw)
	if err != nil || v < 0 {
		return 0, errors.New("must be non-negative")
	}
	return v, nil
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
