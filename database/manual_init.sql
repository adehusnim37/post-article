-- Backend Test - Point 1: Manual database & table creation
-- Creates database `article` and table `posts` with the exact column specification.
-- Usage:
--   mysql -u root -p < database/manual_init.sql

CREATE DATABASE IF NOT EXISTS `article`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `article`;

CREATE TABLE IF NOT EXISTS `posts` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Title` VARCHAR(200) NOT NULL,
  `Content` TEXT NOT NULL,
  `Category` VARCHAR(100) NOT NULL,
  `Created_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Updated_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `Status` VARCHAR(100) NOT NULL COMMENT 'publish | draft | thrash',
  PRIMARY KEY (`Id`),
  INDEX `idx_posts_status` (`Status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
