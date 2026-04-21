-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Apr 21, 2026 at 08:32 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `fitlife_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `exercise_catalog`
--

CREATE TABLE `exercise_catalog` (
  `id` bigint UNSIGNED NOT NULL,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `muscle_group` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `level` enum('beginner','intermediate','advanced') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'beginner',
  `description` text COLLATE utf8mb4_unicode_ci,
  `instructions` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `meal_catalog`
--

CREATE TABLE `meal_catalog` (
  `id` bigint UNSIGNED NOT NULL,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('breakfast','lunch','dinner','snack') COLLATE utf8mb4_unicode_ci NOT NULL,
  `calories` int UNSIGNED NOT NULL,
  `protein` decimal(6,2) DEFAULT NULL,
  `carbs` decimal(6,2) DEFAULT NULL,
  `fat` decimal(6,2) DEFAULT NULL,
  `portion` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `nutrition_days`
--

CREATE TABLE `nutrition_days` (
  `id` bigint UNSIGNED NOT NULL,
  `nutrition_plan_id` bigint UNSIGNED NOT NULL,
  `day_name` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_calories` int UNSIGNED NOT NULL DEFAULT '0',
  `tips` text COLLATE utf8mb4_unicode_ci,
  `sort_order` tinyint UNSIGNED NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `nutrition_day_meals`
--

CREATE TABLE `nutrition_day_meals` (
  `id` bigint UNSIGNED NOT NULL,
  `nutrition_day_id` bigint UNSIGNED NOT NULL,
  `meal_catalog_id` bigint UNSIGNED DEFAULT NULL,
  `meal_type` enum('breakfast','lunch','dinner','snack') COLLATE utf8mb4_unicode_ci NOT NULL,
  `meal_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estimated_calories` int UNSIGNED NOT NULL,
  `protein` decimal(6,2) DEFAULT NULL,
  `carbs` decimal(6,2) DEFAULT NULL,
  `fat` decimal(6,2) DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `sort_order` tinyint UNSIGNED NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `nutrition_plans`
--

CREATE TABLE `nutrition_plans` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `plan_title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `goal` enum('lose_weight','maintain','gain_muscle') COLLATE utf8mb4_unicode_ci NOT NULL,
  `daily_calories` int UNSIGNED NOT NULL,
  `meals_per_day` tinyint UNSIGNED NOT NULL,
  `allergies` text COLLATE utf8mb4_unicode_ci,
  `source` enum('manual','ai') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ai',
  `is_current` tinyint(1) NOT NULL DEFAULT '1',
  `generated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint UNSIGNED NOT NULL,
  `full_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('user','admin') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user',
  `age` tinyint UNSIGNED DEFAULT NULL,
  `sex` enum('male','female') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `height` decimal(5,2) DEFAULT NULL COMMENT 'Height in cm',
  `weight` decimal(5,2) DEFAULT NULL COMMENT 'Weight in kg',
  `goal` enum('lose_weight','maintain','gain_muscle') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activity_level` enum('low','moderate','high') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `weight_entries`
--

CREATE TABLE `weight_entries` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `entry_date` date NOT NULL,
  `weight` decimal(5,2) NOT NULL COMMENT 'Weight in kg',
  `note` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `workout_plans`
--

CREATE TABLE `workout_plans` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `program_title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `goal` enum('lose_weight','maintain','gain_muscle') COLLATE utf8mb4_unicode_ci NOT NULL,
  `training_level` enum('beginner','intermediate','advanced') COLLATE utf8mb4_unicode_ci NOT NULL,
  `days_per_week` tinyint UNSIGNED NOT NULL,
  `session_duration` tinyint UNSIGNED NOT NULL COMMENT 'Minutes',
  `injuries_or_limitations` text COLLATE utf8mb4_unicode_ci,
  `source` enum('manual','ai') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ai',
  `is_current` tinyint(1) NOT NULL DEFAULT '1',
  `generated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `workout_sessions`
--

CREATE TABLE `workout_sessions` (
  `id` bigint UNSIGNED NOT NULL,
  `workout_plan_id` bigint UNSIGNED NOT NULL,
  `session_day` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `duration` tinyint UNSIGNED NOT NULL COMMENT 'Minutes',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `completed` tinyint(1) NOT NULL DEFAULT '0',
  `completed_at` datetime DEFAULT NULL,
  `sort_order` tinyint UNSIGNED NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `workout_session_exercises`
--

CREATE TABLE `workout_session_exercises` (
  `id` bigint UNSIGNED NOT NULL,
  `workout_session_id` bigint UNSIGNED NOT NULL,
  `exercise_catalog_id` bigint UNSIGNED DEFAULT NULL,
  `exercise_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sets_count` tinyint UNSIGNED DEFAULT NULL,
  `reps_count` tinyint UNSIGNED DEFAULT NULL,
  `duration_minutes` tinyint UNSIGNED DEFAULT NULL,
  `rest_seconds` tinyint UNSIGNED DEFAULT NULL,
  `instructions` text COLLATE utf8mb4_unicode_ci,
  `sort_order` tinyint UNSIGNED NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `exercise_catalog`
--
ALTER TABLE `exercise_catalog`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_exercise_catalog_created_by` (`created_by`),
  ADD KEY `idx_exercise_catalog_name` (`name`),
  ADD KEY `idx_exercise_catalog_category` (`category`),
  ADD KEY `idx_exercise_catalog_muscle_group` (`muscle_group`);

--
-- Indexes for table `meal_catalog`
--
ALTER TABLE `meal_catalog`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_meal_catalog_created_by` (`created_by`),
  ADD KEY `idx_meal_catalog_name` (`name`),
  ADD KEY `idx_meal_catalog_category` (`category`);

--
-- Indexes for table `nutrition_days`
--
ALTER TABLE `nutrition_days`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_nutrition_days_plan_id` (`nutrition_plan_id`);

--
-- Indexes for table `nutrition_day_meals`
--
ALTER TABLE `nutrition_day_meals`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_nutrition_day_meals_day_id` (`nutrition_day_id`),
  ADD KEY `idx_nutrition_day_meals_catalog_id` (`meal_catalog_id`);

--
-- Indexes for table `nutrition_plans`
--
ALTER TABLE `nutrition_plans`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_nutrition_plans_user_id` (`user_id`),
  ADD KEY `idx_nutrition_plans_is_current` (`is_current`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_password_reset_user_id` (`user_id`),
  ADD KEY `idx_password_reset_token` (`token`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `weight_entries`
--
ALTER TABLE `weight_entries`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_weight_entry_user_date` (`user_id`,`entry_date`),
  ADD KEY `idx_weight_entries_user_id` (`user_id`),
  ADD KEY `idx_weight_entries_entry_date` (`entry_date`);

--
-- Indexes for table `workout_plans`
--
ALTER TABLE `workout_plans`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_workout_plans_user_id` (`user_id`),
  ADD KEY `idx_workout_plans_is_current` (`is_current`);

--
-- Indexes for table `workout_sessions`
--
ALTER TABLE `workout_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_workout_sessions_plan_id` (`workout_plan_id`),
  ADD KEY `idx_workout_sessions_completed` (`completed`);

--
-- Indexes for table `workout_session_exercises`
--
ALTER TABLE `workout_session_exercises`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_workout_session_exercises_session_id` (`workout_session_id`),
  ADD KEY `idx_workout_session_exercises_catalog_id` (`exercise_catalog_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `exercise_catalog`
--
ALTER TABLE `exercise_catalog`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `meal_catalog`
--
ALTER TABLE `meal_catalog`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `nutrition_days`
--
ALTER TABLE `nutrition_days`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `nutrition_day_meals`
--
ALTER TABLE `nutrition_day_meals`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `nutrition_plans`
--
ALTER TABLE `nutrition_plans`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `weight_entries`
--
ALTER TABLE `weight_entries`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `workout_plans`
--
ALTER TABLE `workout_plans`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `workout_sessions`
--
ALTER TABLE `workout_sessions`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `workout_session_exercises`
--
ALTER TABLE `workout_session_exercises`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `exercise_catalog`
--
ALTER TABLE `exercise_catalog`
  ADD CONSTRAINT `fk_exercise_catalog_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `meal_catalog`
--
ALTER TABLE `meal_catalog`
  ADD CONSTRAINT `fk_meal_catalog_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `nutrition_days`
--
ALTER TABLE `nutrition_days`
  ADD CONSTRAINT `fk_nutrition_days_plan` FOREIGN KEY (`nutrition_plan_id`) REFERENCES `nutrition_plans` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `nutrition_day_meals`
--
ALTER TABLE `nutrition_day_meals`
  ADD CONSTRAINT `fk_nutrition_day_meals_catalog` FOREIGN KEY (`meal_catalog_id`) REFERENCES `meal_catalog` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_nutrition_day_meals_day` FOREIGN KEY (`nutrition_day_id`) REFERENCES `nutrition_days` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `nutrition_plans`
--
ALTER TABLE `nutrition_plans`
  ADD CONSTRAINT `fk_nutrition_plans_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `weight_entries`
--
ALTER TABLE `weight_entries`
  ADD CONSTRAINT `fk_weight_entries_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `workout_plans`
--
ALTER TABLE `workout_plans`
  ADD CONSTRAINT `fk_workout_plans_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `workout_sessions`
--
ALTER TABLE `workout_sessions`
  ADD CONSTRAINT `fk_workout_sessions_plan` FOREIGN KEY (`workout_plan_id`) REFERENCES `workout_plans` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `workout_session_exercises`
--
ALTER TABLE `workout_session_exercises`
  ADD CONSTRAINT `fk_workout_session_exercises_catalog` FOREIGN KEY (`exercise_catalog_id`) REFERENCES `exercise_catalog` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_workout_session_exercises_session` FOREIGN KEY (`workout_session_id`) REFERENCES `workout_sessions` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
