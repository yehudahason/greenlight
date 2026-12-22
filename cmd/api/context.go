package main

import (
	"context"
	"net/http"

	"github.com/yehudahason/greenlight/internal/data"
)

type contextKey string

const (
	authenticatedUserContextKey = contextKey("authenticatedUser")
	permissionsContextKey       = contextKey("permissions")
)

func (app *application) contextSetAuthenticatedUser(r *http.Request, user data.User) *http.Request {
	ctx := context.WithValue(r.Context(), authenticatedUserContextKey, user)
	return r.WithContext(ctx)
}

func (app *application) contextGetAuthenticatedUser(r *http.Request) (data.User, bool) {
	user, ok := r.Context().Value(authenticatedUserContextKey).(data.User)
	return user, ok
}

func (app *application) contextSetPermissions(r *http.Request, permissions data.Permissions) *http.Request {
	return r.WithContext(context.WithValue(r.Context(), permissionsContextKey, permissions))
}

func (app *application) contextGetPermissions(r *http.Request) data.Permissions {
	permissions, _ := r.Context().Value(permissionsContextKey).(data.Permissions)
	return permissions
}
