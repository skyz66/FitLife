# FitLife Backend (PHP + JWT + MySQL)

Production-style REST API scaffold for FitLife with:
- Clean separation (`controllers`, `services`, `models`, `middleware`)
- JWT authentication and role-based authorization
- PDO for MySQL data access
- JSON-only API responses
- AI-ready generation services for workout/nutrition plans

## Structure

```
backend/
  config/
    app.php
    database.php
  core/
    BaseModel.php
    Database.php
    Env.php
    Request.php
    Router.php
  controllers/
    AdminController.php
    AuthController.php
    NutritionController.php
    ProfileController.php
    TrackingController.php
    WorkoutController.php
  services/
    AiService.php
    AiServiceException.php
    AuthService.php
    JwtService.php
    NutritionGeneratorService.php
    WorkoutGeneratorService.php
  models/
    Exercise.php
    MealTemplate.php
    NutritionPlan.php
    Statistics.php
    User.php
    WeightEntry.php
    WorkoutPlan.php
  middleware/
    AdminMiddleware.php
    AuthMiddleware.php
  routes/
    api.php
  helpers/
    Response.php
    Validator.php
  database/
    schema.sql
  public/
    .htaccess
    index.php
  .env.example
  README.md
```

## Setup

1. Copy `.env.example` to `.env` and update DB, JWT, and OpenAI values (`OPENAI_API_KEY`, optional `OPENAI_MODEL`).
2. Create database then run `backend/database/schema.sql`.
3. Point your web server document root to `backend/public`.

## Auth Flow

1. `POST /api/auth/register` creates user with `password_hash()`, returns JWT.
2. `POST /api/auth/login` validates with `password_verify()`, returns JWT.
3. Frontend sends `Authorization: Bearer <token>` for protected routes.
4. `AuthMiddleware` validates JWT signature + expiration and injects `auth` payload.
5. `AdminMiddleware` allows only `role=admin`.

## JSON Contract

Success:

```json
{
  "success": true,
  "message": "Human-readable message",
  "data": {},
  "meta": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Error message",
  "errors": {
    "field": ["Validation detail"]
  }
}
```

## Notes For AI Integration Later

`AiService` handles OpenAI Responses API integration for workout and nutrition generation.
Keep secrets on the backend (`OPENAI_API_KEY`) and call generation endpoints from the frontend only.
