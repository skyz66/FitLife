-- FitLife backend schema (MySQL 8+)
-- Import:
--   mysql -u root -p fitlife < backend/database/schema.sql

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Drop legacy and current tables to keep schema consistent with backend code.
DROP TABLE IF EXISTS nutrition_day_meals;
DROP TABLE IF EXISTS workout_session_exercises;
DROP TABLE IF EXISTS exercise_catalog;
DROP TABLE IF EXISTS meal_catalog;

DROP TABLE IF EXISTS password_reset_tokens;
DROP TABLE IF EXISTS weight_entries;
DROP TABLE IF EXISTS meals;
DROP TABLE IF EXISTS nutrition_days;
DROP TABLE IF EXISTS nutrition_plans;
DROP TABLE IF EXISTS workout_exercises;
DROP TABLE IF EXISTS workout_sessions;
DROP TABLE IF EXISTS workout_plans;
DROP TABLE IF EXISTS meal_templates;
DROP TABLE IF EXISTS exercises;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(191) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    age TINYINT UNSIGNED NULL,
    sex ENUM('male', 'female', 'other') NULL,
    height DECIMAL(5,2) NULL,
    weight DECIMAL(5,2) NULL,
    goal VARCHAR(120) NULL,
    activity_level VARCHAR(50) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE exercises (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    muscle_group VARCHAR(80) NULL,
    equipment VARCHAR(80) NULL,
    difficulty ENUM('beginner', 'intermediate', 'advanced') NOT NULL DEFAULT 'beginner',
    instructions TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE meal_templates (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    meal_type ENUM('breakfast', 'lunch', 'dinner', 'snack') NOT NULL,
    calories INT UNSIGNED NOT NULL DEFAULT 0,
    protein_grams INT UNSIGNED NOT NULL DEFAULT 0,
    carbs_grams INT UNSIGNED NOT NULL DEFAULT 0,
    fat_grams INT UNSIGNED NOT NULL DEFAULT 0,
    ingredients TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_meal_templates_type (meal_type),
    INDEX idx_meal_templates_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE workout_plans (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(150) NOT NULL,
    goal VARCHAR(120) NOT NULL,
    duration_weeks TINYINT UNSIGNED NOT NULL DEFAULT 4,
    status ENUM('active', 'archived') NOT NULL DEFAULT 'active',
    generated_by VARCHAR(60) NOT NULL DEFAULT 'ai-service',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_workout_plans_user_status (user_id, status),
    CONSTRAINT fk_workout_plans_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE workout_sessions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    plan_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    session_date DATE NOT NULL,
    focus VARCHAR(120) NOT NULL,
    notes TEXT NULL,
    is_completed TINYINT(1) NOT NULL DEFAULT 0,
    completed_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_workout_sessions_user_date (user_id, session_date),
    INDEX idx_workout_sessions_plan (plan_id),
    CONSTRAINT fk_workout_sessions_plan
        FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE CASCADE,
    CONSTRAINT fk_workout_sessions_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE workout_exercises (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_id BIGINT UNSIGNED NOT NULL,
    exercise_name VARCHAR(120) NOT NULL,
    sets TINYINT UNSIGNED NOT NULL,
    reps VARCHAR(30) NOT NULL,
    rest_seconds SMALLINT UNSIGNED NOT NULL DEFAULT 60,
    order_index TINYINT UNSIGNED NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_workout_exercises_session (session_id),
    CONSTRAINT fk_workout_exercises_session
        FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE nutrition_plans (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(150) NOT NULL,
    daily_calories INT UNSIGNED NOT NULL,
    protein_grams INT UNSIGNED NOT NULL,
    carbs_grams INT UNSIGNED NOT NULL,
    fat_grams INT UNSIGNED NOT NULL,
    status ENUM('active', 'archived') NOT NULL DEFAULT 'active',
    generated_by VARCHAR(60) NOT NULL DEFAULT 'ai-service',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nutrition_plans_user_status (user_id, status),
    CONSTRAINT fk_nutrition_plans_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE nutrition_days (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    plan_id BIGINT UNSIGNED NOT NULL,
    day_date DATE NOT NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_nutrition_days_plan_date (plan_id, day_date),
    CONSTRAINT fk_nutrition_days_plan
        FOREIGN KEY (plan_id) REFERENCES nutrition_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE meals (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nutrition_day_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(120) NOT NULL,
    meal_type ENUM('breakfast', 'lunch', 'dinner', 'snack') NOT NULL,
    calories INT UNSIGNED NOT NULL DEFAULT 0,
    protein_grams INT UNSIGNED NOT NULL DEFAULT 0,
    carbs_grams INT UNSIGNED NOT NULL DEFAULT 0,
    fat_grams INT UNSIGNED NOT NULL DEFAULT 0,
    instructions TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_meals_day (nutrition_day_id),
    CONSTRAINT fk_meals_nutrition_day
        FOREIGN KEY (nutrition_day_id) REFERENCES nutrition_days(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE weight_entries (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    weight DECIMAL(5,2) NOT NULL,
    entry_date DATE NOT NULL,
    notes VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_weight_entries_user_date (user_id, entry_date),
    CONSTRAINT fk_weight_entries_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE password_reset_tokens (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_password_reset_user (user_id),
    INDEX idx_password_reset_expires (expires_at),
    CONSTRAINT fk_password_reset_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
