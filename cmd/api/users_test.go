package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/yehudahason/greenlight/internal/data"
)

func TestEnableAdminRejectsUnauthorizedRequests(t *testing.T) {
	activeUser := &data.User{ID: 4, Activated: true}
	tests := []struct {
		name     string
		user     *data.User
		password string
		body     string
		status   int
	}{
		{"anonymous", nil, "configured", `{"password":"configured"}`, http.StatusUnauthorized},
		{"inactive", &data.User{ID: 4}, "configured", `{"password":"configured"}`, http.StatusForbidden},
		{"disabled", activeUser, "", `{"password":""}`, http.StatusServiceUnavailable},
		{"wrong password", activeUser, "configured", `{"password":"incorrect"}`, http.StatusForbidden},
		{"account override", activeUser, "configured", `{"password":"configured","user_id":5}`, http.StatusBadRequest},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			app := &application{config: config{adminPassword: tc.password}}
			r := httptest.NewRequest(http.MethodPut, "/v1/users/admin", strings.NewReader(tc.body))
			if tc.user != nil {
				r = app.contextSetAuthenticatedUser(r, *tc.user)
			}
			w := httptest.NewRecorder()

			app.requireActivatedUser(app.enableAdminHandler).ServeHTTP(w, r)

			if w.Code != tc.status {
				t.Fatalf("got status %d, want %d: %s", w.Code, tc.status, w.Body)
			}
		})
	}
}
