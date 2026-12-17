-- Dokinta Initial MySQL Schema (ADR-012, ADR-013)
-- 7 normalized tables with InnoDB foreign keys, CHECK constraints, composite indexes,
-- non-1 AUTO_INCREMENT offsets on sensitive tables, and generated `active_slot_id` double-booking guard.

CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(30) NULL,
  `role` ENUM('patient', 'doctor', 'admin') NOT NULL DEFAULT 'patient',
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=10481 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE `provider_profiles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `license_number` VARCHAR(80) NOT NULL,
  `qualifications` VARCHAR(255) NOT NULL,
  `years_of_experience` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `bio` TEXT NULL,
  `clinic_name` VARCHAR(150) NULL,
  `clinic_address` VARCHAR(255) NULL,
  `city` VARCHAR(100) NULL,
  `verification_status` ENUM('pending', 'verified', 'suspended') NOT NULL DEFAULT 'pending',
  `verified_by` INT UNSIGNED NULL,
  `verified_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_provider_user` (`user_id`),
  UNIQUE KEY `uq_provider_license` (`license_number`),
  KEY `idx_provider_verification_city` (`verification_status`, `city`),
  CONSTRAINT `fk_provider_profiles_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_provider_profiles_verified_by`
    FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=20731 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE `specialties` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_specialties_name` (`name`),
  UNIQUE KEY `uq_specialties_slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE `provider_specialties` (
  `provider_profile_id` INT UNSIGNED NOT NULL,
  `specialty_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`provider_profile_id`, `specialty_id`),
  KEY `idx_ps_specialty` (`specialty_id`),
  CONSTRAINT `fk_ps_provider_profile`
    FOREIGN KEY (`provider_profile_id`) REFERENCES `provider_profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ps_specialty`
    FOREIGN KEY (`specialty_id`) REFERENCES `specialties` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE `services` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `provider_profile_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `description` TEXT NULL,
  `duration_minutes` SMALLINT UNSIGNED NOT NULL,
  `fee_amount` DECIMAL(10, 2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'NGN',
  `consultation_mode` ENUM('in_person', 'online', 'both') NOT NULL DEFAULT 'both',
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_services_provider_active` (`provider_profile_id`, `is_active`),
  KEY `idx_services_fee` (`fee_amount`),
  CONSTRAINT `chk_services_duration_positive` CHECK (`duration_minutes` > 0),
  CONSTRAINT `chk_services_fee_non_negative` CHECK (`fee_amount` >= 0),
  CONSTRAINT `fk_services_provider_profile`
    FOREIGN KEY (`provider_profile_id`) REFERENCES `provider_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=30641 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE `availability_slots` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `provider_profile_id` INT UNSIGNED NOT NULL,
  `start_time` DATETIME NOT NULL,
  `end_time` DATETIME NOT NULL,
  `status` ENUM('available', 'booked', 'blocked') NOT NULL DEFAULT 'available',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_slot_provider_start_end` (`provider_profile_id`, `start_time`, `end_time`),
  KEY `idx_slot_provider_status_start` (`provider_profile_id`, `status`, `start_time`),
  CONSTRAINT `chk_slots_end_after_start` CHECK (`end_time` > `start_time`),
  CONSTRAINT `fk_slots_provider_profile`
    FOREIGN KEY (`provider_profile_id`) REFERENCES `provider_profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=40911 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE `appointments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `patient_id` INT UNSIGNED NOT NULL,
  `provider_profile_id` INT UNSIGNED NOT NULL,
  `service_id` INT UNSIGNED NOT NULL,
  `availability_slot_id` INT UNSIGNED NOT NULL,
  `active_slot_id` INT UNSIGNED GENERATED ALWAYS AS (
    IF(`status` IN ('pending', 'confirmed'), `availability_slot_id`, NULL)
  ) STORED,
  `consultation_mode` ENUM('in_person', 'online') NOT NULL,
  `start_time` DATETIME NOT NULL,
  `end_time` DATETIME NOT NULL,
  `fee_amount` DECIMAL(10, 2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'NGN',
  `status` ENUM('pending', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  `patient_notes` TEXT NULL,
  `meeting_link` VARCHAR(500) NULL,
  `cancellation_reason` VARCHAR(500) NULL,
  `cancelled_by` INT UNSIGNED NULL,
  `cancelled_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_appointments_active_slot` (`active_slot_id`),
  KEY `idx_appt_patient_status_start` (`patient_id`, `status`, `start_time`),
  KEY `idx_appt_provider_status_start` (`provider_profile_id`, `status`, `start_time`),
  KEY `idx_appt_slot` (`availability_slot_id`),
  CONSTRAINT `chk_appointments_end_after_start` CHECK (`end_time` > `start_time`),
  CONSTRAINT `chk_appointments_fee_non_negative` CHECK (`fee_amount` >= 0),
  CONSTRAINT `fk_appointments_patient`
    FOREIGN KEY (`patient_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_appointments_provider_profile`
    FOREIGN KEY (`provider_profile_id`) REFERENCES `provider_profiles` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_appointments_service`
    FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_appointments_slot`
    FOREIGN KEY (`availability_slot_id`) REFERENCES `availability_slots` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_appointments_cancelled_by`
    FOREIGN KEY (`cancelled_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=51291 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
