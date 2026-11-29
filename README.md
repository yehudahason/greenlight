# Let's Go Further Final Project

![Lets Go Further](./Let'sGoFurther.png)

### Set up db

```
docker compose up -d --build
```

### Load var

```
source .envrc
```

### Run migration

```
make db/migrations/up
```

### Get into db and verify migaration

```
make db/psql
```

### Run api

```
make run/api
```
