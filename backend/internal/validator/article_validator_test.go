package validator

import (
	"strings"
	"testing"

	"post-article-backend/internal/model"
)

func TestValidateArticleBoundaries(t *testing.T) {
	valid := model.ArticleInput{
		Title:    strings.Repeat("a", 20),
		Content:  strings.Repeat("b", 200),
		Category: strings.Repeat("c", 3),
		Status:   "publish",
	}
	if _, errs := ValidateArticle(valid); errs != nil {
		t.Fatalf("expected valid at exact lower bounds, got %+v", errs)
	}

	padded := model.ArticleInput{
		Title:    "   " + strings.Repeat("a", 19) + "   ",
		Content:  "   " + strings.Repeat("b", 199) + "   ",
		Category: "  " + strings.Repeat("c", 2) + "  ",
		Status:   "draft",
	}
	_, errs := ValidateArticle(padded)
	if errs["title"] == "" || errs["content"] == "" || errs["category"] == "" {
		t.Fatalf("expected trimmed lengths below minimum to fail, got %+v", errs)
	}
	if errs["status"] != "" {
		t.Fatalf("expected draft status to be valid, got %q", errs["status"])
	}

	tooLong := valid
	tooLong.Title = strings.Repeat("x", 201)
	tooLong.Category = strings.Repeat("y", 101)
	_, errs = ValidateArticle(tooLong)
	if errs["title"] == "" || errs["category"] == "" {
		t.Fatalf("expected upper bound violations, got %+v", errs)
	}

	for _, s := range []string{"publish", "draft", "thrash"} {
		in := valid
		in.Status = s
		if _, errs := ValidateArticle(in); errs != nil {
			t.Errorf("expected status %q to pass, got %+v", s, errs)
		}
	}

	for _, s := range []string{"Publish", "published", "trash", ""} {
		in := valid
		in.Status = s
		if _, errs := ValidateArticle(in); errs["status"] == "" {
			t.Errorf("expected status %q to fail", s)
		}
	}
}
