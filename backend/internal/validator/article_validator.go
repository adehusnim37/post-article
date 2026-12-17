package validator

import (
	"strings"
	"unicode/utf8"

	"post-article-backend/internal/model"
)

const (
	MinTitleLen    = 20
	MaxTitleLen    = 200
	MinContentLen  = 200
	MinCategoryLen = 3
	MaxCategoryLen = 100
)

func ValidateArticle(input model.ArticleInput) (model.ArticleInput, map[string]string) {
	errs := make(map[string]string)

	cleaned := model.ArticleInput{
		Title:    strings.TrimSpace(input.Title),
		Content:  strings.TrimSpace(input.Content),
		Category: strings.TrimSpace(input.Category),
		Status:   strings.TrimSpace(input.Status),
	}

	titleLen := utf8.RuneCountInString(cleaned.Title)
	switch {
	case titleLen == 0:
		errs["title"] = "title is required"
	case titleLen < MinTitleLen:
		errs["title"] = "title must be at least 20 characters"
	case titleLen > MaxTitleLen:
		errs["title"] = "title must be at most 200 characters"
	}

	contentLen := utf8.RuneCountInString(cleaned.Content)
	switch {
	case contentLen == 0:
		errs["content"] = "content is required"
	case contentLen < MinContentLen:
		errs["content"] = "content must be at least 200 characters"
	}

	categoryLen := utf8.RuneCountInString(cleaned.Category)
	switch {
	case categoryLen == 0:
		errs["category"] = "category is required"
	case categoryLen < MinCategoryLen:
		errs["category"] = "category must be at least 3 characters"
	case categoryLen > MaxCategoryLen:
		errs["category"] = "category must be at most 100 characters"
	}

	switch cleaned.Status {
	case "":
		errs["status"] = "status is required"
	case model.StatusPublish, model.StatusDraft, model.StatusThrash:
	default:
		errs["status"] = "status must be one of: publish, draft, thrash"
	}

	if len(errs) == 0 {
		return cleaned, nil
	}
	return cleaned, errs
}
