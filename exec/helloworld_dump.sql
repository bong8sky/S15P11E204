-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: helloworld
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `helloworld`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `helloworld` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `helloworld`;

--
-- Table structure for table `comment_likes`
--

DROP TABLE IF EXISTS `comment_likes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `comment_likes` (
  `comment_like_id` bigint NOT NULL AUTO_INCREMENT,
  `comment_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`comment_like_id`),
  UNIQUE KEY `uk_comment_likes` (`comment_id`,`user_id`),
  KEY `idx_comment_likes_user` (`user_id`),
  CONSTRAINT `fk_comment_likes_comment` FOREIGN KEY (`comment_id`) REFERENCES `comments` (`comment_id`),
  CONSTRAINT `fk_comment_likes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `comment_likes`
--

LOCK TABLES `comment_likes` WRITE;
/*!40000 ALTER TABLE `comment_likes` DISABLE KEYS */;
INSERT INTO `comment_likes` VALUES (1,1,16,'2026-08-05 23:21:01');
/*!40000 ALTER TABLE `comment_likes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `comments`
--

DROP TABLE IF EXISTS `comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `comments` (
  `comment_id` bigint NOT NULL AUTO_INCREMENT,
  `post_id` bigint NOT NULL,
  `user_id` bigint NOT NULL COMMENT 'ìž‘ì„±ìž',
  `parent_comment_id` bigint DEFAULT NULL COMMENT 'ëŒ€ëŒ“ê¸€ (Self-Join)',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Soft Delete',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`comment_id`),
  KEY `idx_comments_post` (`post_id`),
  KEY `idx_comments_user` (`user_id`),
  KEY `idx_comments_parent` (`parent_comment_id`),
  CONSTRAINT `fk_comments_parent` FOREIGN KEY (`parent_comment_id`) REFERENCES `comments` (`comment_id`),
  CONSTRAINT `fk_comments_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`post_id`),
  CONSTRAINT `fk_comments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `comments`
--

LOCK TABLES `comments` WRITE;
/*!40000 ALTER TABLE `comments` DISABLE KEYS */;
INSERT INTO `comments` VALUES (1,3,16,NULL,'edited comment',0,'2026-08-05 23:20:15','2026-08-05 23:21:01'),(2,4,17,NULL,'comment number 1',0,'2026-08-05 23:38:20','2026-08-05 23:38:20'),(3,4,17,NULL,'comment number 2',0,'2026-08-05 23:38:21','2026-08-05 23:38:21'),(4,4,17,NULL,'comment number 3',0,'2026-08-05 23:38:22','2026-08-05 23:38:22'),(5,4,17,NULL,'comment number 4',0,'2026-08-05 23:38:23','2026-08-05 23:38:23'),(6,4,17,NULL,'comment number 5',0,'2026-08-05 23:38:24','2026-08-05 23:38:24'),(7,4,17,NULL,'comment number 6',0,'2026-08-05 23:38:26','2026-08-05 23:38:26'),(8,4,4,NULL,'as',0,'2026-08-05 23:40:12','2026-08-05 23:40:12');
/*!40000 ALTER TABLE `comments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dm_members`
--

DROP TABLE IF EXISTS `dm_members`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dm_members` (
  `member_id` bigint NOT NULL AUTO_INCREMENT,
  `room_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `member_role` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MEMBER' COMMENT 'OWNER, MEMBER',
  `last_read_message_id` bigint DEFAULT NULL COMMENT 'ì½ìŒ ì²˜ë¦¬ / ì•ˆì½ìŒ ì¹´ìš´íŠ¸',
  `is_accepted` tinyint(1) NOT NULL DEFAULT '1' COMMENT 'false=ë©”ì‹œì§€ ìš”ì²­ ëŒ€ê¸°',
  `is_muted` tinyint(1) NOT NULL DEFAULT '0',
  `joined_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `left_at` datetime DEFAULT NULL COMMENT 'ë‚˜ê°€ê¸° soft (NULL=ì°¸ì—¬ì¤‘)',
  PRIMARY KEY (`member_id`),
  UNIQUE KEY `uk_dm_members` (`room_id`,`user_id`),
  KEY `idx_dm_members_user` (`user_id`),
  KEY `fk_dm_members_lastmsg` (`last_read_message_id`),
  CONSTRAINT `fk_dm_members_lastmsg` FOREIGN KEY (`last_read_message_id`) REFERENCES `dm_messages` (`message_id`),
  CONSTRAINT `fk_dm_members_room` FOREIGN KEY (`room_id`) REFERENCES `dm_rooms` (`room_id`),
  CONSTRAINT `fk_dm_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dm_members`
--

LOCK TABLES `dm_members` WRITE;
/*!40000 ALTER TABLE `dm_members` DISABLE KEYS */;
INSERT INTO `dm_members` VALUES (1,1,1,'OWNER',NULL,1,0,'2026-07-31 17:32:22',NULL),(2,1,2,'MEMBER',NULL,1,0,'2026-07-31 17:32:22',NULL),(3,3,4,'OWNER',59,1,0,'2026-08-03 14:31:24',NULL),(4,3,5,'MEMBER',59,1,0,'2026-08-03 14:31:24',NULL),(5,4,6,'OWNER',NULL,1,0,'2026-08-03 16:20:41',NULL),(6,4,7,'MEMBER',21,1,0,'2026-08-03 16:20:41',NULL),(7,5,4,'OWNER',13,1,0,'2026-08-03 16:50:01',NULL),(8,5,7,'MEMBER',NULL,1,0,'2026-08-03 16:50:01',NULL),(9,6,4,'OWNER',14,1,0,'2026-08-04 09:49:36',NULL),(10,6,6,'MEMBER',NULL,1,0,'2026-08-04 09:49:36',NULL),(11,7,4,'OWNER',NULL,1,0,'2026-08-04 10:42:21',NULL),(12,7,3,'MEMBER',NULL,1,0,'2026-08-04 10:42:21',NULL),(13,7,2,'MEMBER',NULL,1,0,'2026-08-04 10:42:21',NULL),(14,7,1,'MEMBER',NULL,1,0,'2026-08-04 10:42:21',NULL),(15,8,4,'OWNER',65,1,0,'2026-08-04 10:42:46',NULL),(16,8,5,'MEMBER',65,1,0,'2026-08-04 10:42:46',NULL),(17,8,3,'MEMBER',NULL,1,0,'2026-08-04 10:42:46',NULL),(18,8,2,'MEMBER',NULL,1,0,'2026-08-04 10:42:46',NULL),(19,8,1,'MEMBER',NULL,1,0,'2026-08-04 10:42:46',NULL),(20,9,8,'OWNER',NULL,1,0,'2026-08-04 13:30:40',NULL),(21,9,9,'MEMBER',60,1,0,'2026-08-04 13:30:40',NULL),(22,10,8,'OWNER',NULL,1,0,'2026-08-04 13:52:35',NULL),(23,10,9,'MEMBER',61,1,0,'2026-08-04 13:52:35',NULL),(24,10,10,'MEMBER',49,1,0,'2026-08-04 13:52:35',NULL),(25,11,4,'OWNER',66,1,0,'2026-08-05 17:09:16',NULL),(26,11,13,'MEMBER',NULL,1,0,'2026-08-05 17:09:16',NULL);
/*!40000 ALTER TABLE `dm_members` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dm_messages`
--

DROP TABLE IF EXISTS `dm_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dm_messages` (
  `message_id` bigint NOT NULL AUTO_INCREMENT,
  `room_id` bigint NOT NULL,
  `sender_id` bigint NOT NULL,
  `message_type` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'TEXT' COMMENT 'TEXT, IMAGE, VIDEO, SYSTEM',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_message_id` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'í´ë¼ì´ì–¸íŠ¸ ìƒì„± ì‹ë³„ìž (ì¤‘ë³µ ì „ì†¡ ë°©ì§€)',
  `deleted_at` datetime DEFAULT NULL COMMENT 'ì‚­ì œ soft',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`message_id`),
  UNIQUE KEY `uk_dm_messages_client` (`room_id`,`sender_id`,`client_message_id`),
  KEY `idx_dm_messages_room_created` (`room_id`,`created_at`),
  KEY `fk_dm_messages_sender` (`sender_id`),
  CONSTRAINT `fk_dm_messages_room` FOREIGN KEY (`room_id`) REFERENCES `dm_rooms` (`room_id`),
  CONSTRAINT `fk_dm_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dm_messages`
--

LOCK TABLES `dm_messages` WRITE;
/*!40000 ALTER TABLE `dm_messages` DISABLE KEYS */;
INSERT INTO `dm_messages` VALUES (1,3,4,'TEXT','ㅎㅇㅎㅇ','c-1785736833179-roo0e4',NULL,'2026-08-03 15:00:33'),(2,3,5,'TEXT','ㅎㅇㅎㅇ','c-1785736848354-sguipu',NULL,'2026-08-03 15:00:48'),(3,3,4,'TEXT','ㅁㅁㅁ','c-1785736866139-h4wviw',NULL,'2026-08-03 15:01:06'),(4,3,5,'TEXT','ㅁㅁㅁ','c-1785736868395-d1vshl',NULL,'2026-08-03 15:01:08'),(5,3,5,'TEXT','이윤서 바보','c-1785736871765-q7t9yu',NULL,'2026-08-03 15:01:11'),(6,3,4,'TEXT','김재성 바보','c-1785736874834-za5r25',NULL,'2026-08-03 15:01:14'),(7,3,5,'TEXT','박강원 바보','c-1785736922639-nmgyre',NULL,'2026-08-03 15:02:02'),(8,3,5,'TEXT','이정범 바보','c-1785736978626-rn9qnq',NULL,'2026-08-03 15:02:58'),(9,3,5,'TEXT','손정민 바보','c-1785736981079-2cxrnf',NULL,'2026-08-03 15:03:01'),(10,3,4,'TEXT','권영민은 바보 아님','c-1785737020341-o4qkgy','2026-08-04 10:12:26','2026-08-03 15:03:40'),(11,3,5,'TEXT','ㅁㅁㅁ','c-1785741677669-t4hsu6',NULL,'2026-08-03 16:21:17'),(12,5,4,'TEXT','ㅁㅁㅁ','c-1785743625130-uy404u',NULL,'2026-08-03 16:53:45'),(13,5,4,'TEXT','4','c-1785743625383-6hlkqh',NULL,'2026-08-03 16:53:45'),(14,6,4,'TEXT','어이','c-1785804580265-bmp8m9',NULL,'2026-08-04 09:49:40'),(15,3,5,'TEXT','asdf','c-1785805805454-o8mxqc',NULL,'2026-08-04 10:10:05'),(16,3,4,'TEXT','asdf af asdf','c-1785806780605-73x2e0',NULL,'2026-08-04 10:26:20'),(17,8,4,'TEXT','asdfasdfasdfasdf','c-1785807770983-z4kw4k',NULL,'2026-08-04 10:42:50'),(18,8,4,'TEXT','asdfasdf','c-1785807984017-vzgp8q',NULL,'2026-08-04 10:46:24'),(19,8,5,'TEXT','adsf','c-1785809241091-lfhjfu',NULL,'2026-08-04 11:07:21'),(20,8,4,'TEXT','123231','c-1785810164411-j73xig',NULL,'2026-08-04 11:22:44'),(21,4,6,'TEXT','읽음 테스트 메시지','test-1785810970257',NULL,'2026-08-04 11:36:10'),(22,8,4,'TEXT','asdfasdf','c-1785811090821-9hykop',NULL,'2026-08-04 11:38:10'),(23,8,5,'TEXT','asdfasdf','c-1785811094809-gfb3bz',NULL,'2026-08-04 11:38:14'),(24,8,4,'TEXT','afdadsf','c-1785811098161-cnrvfv',NULL,'2026-08-04 11:38:18'),(25,8,4,'TEXT','afdasdf','c-1785811110426-bt6wrr',NULL,'2026-08-04 11:38:30'),(26,8,4,'TEXT','afda sdf','c-1785811112610-mw4t2f',NULL,'2026-08-04 11:38:32'),(27,3,4,'TEXT','qwerqwer','c-1785811428026-vcddml',NULL,'2026-08-04 11:43:48'),(28,3,5,'TEXT','qqwerqwer','c-1785811431003-3uwf6r',NULL,'2026-08-04 11:43:51'),(29,4,7,'TEXT','개인큐 테스트','pq-test-1785812269116',NULL,'2026-08-04 11:57:49'),(30,4,7,'TEXT','개인큐 테스트','pq-test-1785812300815',NULL,'2026-08-04 11:58:20'),(31,4,7,'TEXT','개인큐 재검증2','pq3-1785812670228',NULL,'2026-08-04 12:04:30'),(32,3,5,'TEXT','asdfadsf','c-1785812713096-96fit0',NULL,'2026-08-04 12:05:13'),(33,3,5,'TEXT','asdf asdfsadf adf','c-1785813465926-17gp39',NULL,'2026-08-04 12:17:45'),(34,3,5,'TEXT','32321432','c-1785813471981-r8ftb5',NULL,'2026-08-04 12:17:51'),(35,3,5,'TEXT','asdfasdf','c-1785813805163-k6qs0n',NULL,'2026-08-04 12:23:25'),(36,3,5,'TEXT','asdfasdf','c-1785813809737-2sq3mm',NULL,'2026-08-04 12:23:29'),(37,8,5,'TEXT','adsfasdf','c-1785813822524-z0664h',NULL,'2026-08-04 12:23:42'),(38,3,5,'TEXT','asdfasdf','c-1785814562365-sunqio',NULL,'2026-08-04 12:36:02'),(39,9,8,'TEXT','읽음 검증용 메시지','verify-1',NULL,'2026-08-04 13:31:59'),(40,3,5,'TEXT','18181','c-1785818081950-mq3rsz',NULL,'2026-08-04 13:34:41'),(41,8,5,'TEXT','18181','c-1785818105412-whjd0c',NULL,'2026-08-04 13:35:05'),(42,8,5,'TEXT','호포휴','c-1785818118897-og6b5m',NULL,'2026-08-04 13:35:18'),(43,8,5,'TEXT','놋ㄱㄴㄳㄱㄴ소','c-1785818507208-byo1as',NULL,'2026-08-04 13:41:47'),(44,8,5,'TEXT','ㅁㄴㄻ','c-1785818975317-vhqvem',NULL,'2026-08-04 13:49:35'),(45,8,4,'TEXT','ㅂㅂㅂㅂㅂㅂㅂㅂ','c-1785819017350-1miix6',NULL,'2026-08-04 13:50:17'),(46,3,4,'TEXT','ㅁㅇㄴㅇㅁㅇㄴㅁ','c-1785819029405-672cic',NULL,'2026-08-04 13:50:29'),(47,3,5,'TEXT','ㅁㄴㅊㅁㄴㅇㅁㄴㅇ','c-1785819038833-zr908b',NULL,'2026-08-04 13:50:38'),(48,8,5,'TEXT','ㅁㄴㅇㅁㄴㅁㄴㅇ','c-1785819043722-k2hk8y',NULL,'2026-08-04 13:50:43'),(49,10,8,'TEXT','그룹 읽음 검증용 메시지','verify-group-1',NULL,'2026-08-04 13:52:55'),(50,8,5,'TEXT','ㅁㅇㄹ ㅁㅇㄻ ㄴㅇㄹ','c-1785819578830-58fn6m',NULL,'2026-08-04 13:59:38'),(51,8,4,'TEXT','ㅂㅈㄷㄱ','c-1785819611385-ek39jk',NULL,'2026-08-04 14:00:11'),(52,8,4,'TEXT','ㅂㄷㄱ','c-1785819615924-s5yiny',NULL,'2026-08-04 14:00:15'),(53,8,4,'TEXT','ㅁ ㄴㅇㄻㄴㅇㄹ','c-1785819629183-jswhi5',NULL,'2026-08-04 14:00:29'),(54,8,5,'TEXT','ㅂ ㅈㄷㄱㅂㅈㄷㄱ','c-1785819650721-9etani',NULL,'2026-08-04 14:00:50'),(55,8,4,'TEXT','ㅁㅇㄹㅇㅁㄴㄹ','c-1785820191781-axc4bm',NULL,'2026-08-04 14:09:51'),(56,8,5,'TEXT','ㅁㅇㄻㄴㅇㄹ','c-1785820207581-1joajm',NULL,'2026-08-04 14:10:07'),(57,8,5,'TEXT','ㅁㄷㅎ43ㅎ','c-1785820221618-b9gp1x',NULL,'2026-08-04 14:10:21'),(58,8,5,'TEXT','ㅇㄴㄻㅇㄹ','c-1785820500197-mni23i',NULL,'2026-08-04 14:15:00'),(59,3,5,'TEXT','arebrebare','c-1785820874063-cj72gl',NULL,'2026-08-04 14:21:14'),(60,9,8,'TEXT','셀프에코 재검증용','self-echo-retest',NULL,'2026-08-04 14:31:12'),(61,10,8,'TEXT','그룹 셀프에코 재검증용','group-self-echo-retest',NULL,'2026-08-04 14:32:01'),(62,8,5,'TEXT','테스트','c-1785821682408-qfhicf',NULL,'2026-08-04 14:34:42'),(63,8,5,'TEXT','테스트1','c-1785821797674-v6eghy',NULL,'2026-08-04 14:36:37'),(64,8,5,'TEXT','테테ㅔ테ㅔ테테','c-1785821889968-fpad64',NULL,'2026-08-04 14:38:09'),(65,8,5,'TEXT','ㅁㄴㅇㄻㅇㄴㄹㄹ','c-1785821893945-bcd9hi',NULL,'2026-08-04 14:38:13'),(66,11,4,'TEXT','ㅎㅇ','c-1785917360617-hd065x',NULL,'2026-08-05 17:09:20');
/*!40000 ALTER TABLE `dm_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dm_rooms`
--

DROP TABLE IF EXISTS `dm_rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dm_rooms` (
  `room_id` bigint NOT NULL AUTO_INCREMENT,
  `room_type` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'DIRECT, GROUP',
  `title` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ê·¸ë£¹ë°©ëª… (DIRECTì€ NULL)',
  `created_by` bigint DEFAULT NULL COMMENT 'ê°œì„¤ìž',
  `pair_key` varchar(65) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'DIRECT ì¤‘ë³µë°© ë°©ì§€ (minId_maxId)',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`room_id`),
  UNIQUE KEY `uk_dm_rooms_pair_key` (`pair_key`),
  KEY `fk_dm_rooms_creator` (`created_by`),
  CONSTRAINT `fk_dm_rooms_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dm_rooms`
--

LOCK TABLES `dm_rooms` WRITE;
/*!40000 ALTER TABLE `dm_rooms` DISABLE KEYS */;
INSERT INTO `dm_rooms` VALUES (1,'DIRECT',NULL,1,'1_2','2026-07-31 17:32:22'),(3,'DIRECT',NULL,4,'4_5','2026-08-03 14:31:24'),(4,'DIRECT',NULL,6,'6_7','2026-08-03 16:20:41'),(5,'DIRECT',NULL,4,'4_7','2026-08-03 16:50:01'),(6,'DIRECT',NULL,4,'4_6','2026-08-04 09:49:36'),(7,'GROUP',NULL,4,NULL,'2026-08-04 10:42:21'),(8,'GROUP',NULL,4,NULL,'2026-08-04 10:42:46'),(9,'DIRECT',NULL,8,'8_9','2026-08-04 13:30:40'),(10,'GROUP',NULL,8,NULL,'2026-08-04 13:52:35'),(11,'DIRECT',NULL,4,'4_13','2026-08-05 17:09:16');
/*!40000 ALTER TABLE `dm_rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `follows`
--

DROP TABLE IF EXISTS `follows`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `follows` (
  `follow_id` bigint NOT NULL AUTO_INCREMENT,
  `follower_id` bigint NOT NULL COMMENT 'íŒ”ë¡œìš° ê±°ëŠ” ì‚¬ëžŒ',
  `following_id` bigint NOT NULL COMMENT 'íŒ”ë¡œìš° ë°›ëŠ” ì‚¬ëžŒ',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`follow_id`),
  UNIQUE KEY `uk_follows` (`follower_id`,`following_id`),
  KEY `idx_follows_following` (`following_id`),
  CONSTRAINT `fk_follows_follower` FOREIGN KEY (`follower_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `fk_follows_following` FOREIGN KEY (`following_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `follows`
--

LOCK TABLES `follows` WRITE;
/*!40000 ALTER TABLE `follows` DISABLE KEYS */;
INSERT INTO `follows` VALUES (4,4,13,'2026-08-05 08:09:11');
/*!40000 ALTER TABLE `follows` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `github_accounts`
--

DROP TABLE IF EXISTS `github_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `github_accounts` (
  `github_account_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `github_id` bigint NOT NULL COMMENT 'GitHub ì‚¬ìš©ìž ê³ ìœ  ID (login ë³€ê²½ì—ë„ ë¶ˆë³€)',
  `github_login` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'GitHub ì‚¬ìš©ìžëª…. ë³€ê²½ë  ìˆ˜ ìžˆì–´ ë™ê¸°í™” ë•Œë§ˆë‹¤ ê°±ì‹ ',
  `access_token` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'GitHub OAuth access token (AES-GCM ì•”í˜¸í™” ì €ìž¥, í‰ë¬¸ ê¸ˆì§€)',
  `last_synced_at` datetime DEFAULT NULL COMMENT 'ë§ˆì§€ë§‰ ë™ê¸°í™” ì™„ë£Œ ì‹œê°. NULLì´ë©´ ì•„ì§ í•œ ë²ˆë„ ì„±ê³µ ëª» í•¨',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`github_account_id`),
  UNIQUE KEY `uk_github_accounts_user` (`user_id`),
  UNIQUE KEY `uk_github_accounts_github_id` (`github_id`),
  CONSTRAINT `fk_github_accounts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `github_accounts`
--

LOCK TABLES `github_accounts` WRITE;
/*!40000 ALTER TABLE `github_accounts` DISABLE KEYS */;
INSERT INTO `github_accounts` VALUES (1,18,999999,'test-octocat','dummy-token','2026-08-06 10:48:46','2026-08-06 10:48:46','2026-08-06 10:48:46'),(2,19,999919,'demo-achiever','dummy-token','2026-08-06 11:34:36','2026-08-06 11:34:36','2026-08-06 11:34:36');
/*!40000 ALTER TABLE `github_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `github_stats`
--

DROP TABLE IF EXISTS `github_stats`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `github_stats` (
  `user_id` bigint NOT NULL,
  `daily_commits` json NOT NULL COMMENT '{"YYYY-MM-DD":[ê³µê°œ,ë¹„ê³µê°œ]} â€” ì»¤ë°‹í•œ ë‚ ë§Œ',
  `languages` json NOT NULL COMMENT '{"ì–¸ì–´ëª…":ë°”ì´íŠ¸ìˆ˜} â€” ë³¸ì¸ ì†Œìœ Â·í¬í¬ ì œì™¸ ì €ìž¥ì†Œ í•©ì‚°',
  `active_days` int NOT NULL DEFAULT '0' COMMENT 'ì»¤ë°‹í•œ ë‚  ìˆ˜ (= daily_commits í•­ëª© ìˆ˜). ë°°ì§€ ê¸°ì¤€',
  `total_commits` int NOT NULL DEFAULT '0' COMMENT 'êµ¬ê°„ ì „ì²´ ì»¤ë°‹ í•©ê³„',
  `period_from` date NOT NULL COMMENT 'êµ¬ê°„ ì‹œìž‘(ì¼ìš”ì¼ë¡œ ë§žì¶¤ â€” ìž”ë”” ê²©ìž ì²« ì—´)',
  `period_to` date NOT NULL COMMENT 'êµ¬ê°„ ë(ë™ê¸°í™” ë‹¹ì¼)',
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `idx_github_stats_active_days` (`active_days`),
  CONSTRAINT `fk_github_stats_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `github_stats`
--

LOCK TABLES `github_stats` WRITE;
/*!40000 ALTER TABLE `github_stats` DISABLE KEYS */;
INSERT INTO `github_stats` VALUES (18,'{\"2025-08-11\": [1, 0], \"2025-08-12\": [3, 0], \"2025-08-13\": [6, 0], \"2025-08-14\": [9, 0], \"2025-08-15\": [13, 2], \"2026-08-01\": [2, 0], \"2026-08-05\": [4, 0]}','{\"CSS\": 15000, \"HTML\": 5000, \"Java\": 80000, \"TypeScript\": 120000}',7,40,'2025-08-10','2026-08-06','2026-08-06 10:49:31'),(19,'{\"2026-08-01\": [2, 0], \"2026-08-05\": [3, 0]}','{\"Python\": 30000, \"TypeScript\": 90000}',2,5,'2025-08-10','2026-08-06','2026-08-06 11:34:36');
/*!40000 ALTER TABLE `github_stats` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` bigint NOT NULL AUTO_INCREMENT,
  `recipient_id` bigint NOT NULL COMMENT 'ì•Œë¦¼ ë°›ëŠ” ì‚¬ëžŒ',
  `actor_id` bigint NOT NULL COMMENT 'ì•Œë¦¼ ë°œìƒì‹œí‚¨ ì‚¬ëžŒ',
  `type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'LIKE, COMMENT, FOLLOW',
  `target_post_id` bigint DEFAULT NULL,
  `target_comment_id` bigint DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `idx_notifications_recipient` (`recipient_id`,`is_read`,`created_at`),
  KEY `fk_notifications_actor` (`actor_id`),
  KEY `fk_notifications_post` (`target_post_id`),
  KEY `fk_notifications_comment` (`target_comment_id`),
  CONSTRAINT `fk_notifications_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `fk_notifications_comment` FOREIGN KEY (`target_comment_id`) REFERENCES `comments` (`comment_id`),
  CONSTRAINT `fk_notifications_post` FOREIGN KEY (`target_post_id`) REFERENCES `posts` (`post_id`),
  CONSTRAINT `fk_notifications_recipient` FOREIGN KEY (`recipient_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `post_bookmarks`
--

DROP TABLE IF EXISTS `post_bookmarks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `post_bookmarks` (
  `bookmark_id` bigint NOT NULL AUTO_INCREMENT,
  `post_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`bookmark_id`),
  UNIQUE KEY `uk_post_bookmarks` (`post_id`,`user_id`),
  KEY `idx_post_bookmarks_user` (`user_id`),
  CONSTRAINT `fk_post_bookmarks_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`post_id`),
  CONSTRAINT `fk_post_bookmarks_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `post_bookmarks`
--

LOCK TABLES `post_bookmarks` WRITE;
/*!40000 ALTER TABLE `post_bookmarks` DISABLE KEYS */;
/*!40000 ALTER TABLE `post_bookmarks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `post_likes`
--

DROP TABLE IF EXISTS `post_likes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `post_likes` (
  `like_id` bigint NOT NULL AUTO_INCREMENT,
  `post_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`like_id`),
  UNIQUE KEY `uk_post_likes` (`post_id`,`user_id`),
  KEY `idx_post_likes_user` (`user_id`),
  CONSTRAINT `fk_post_likes_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`post_id`),
  CONSTRAINT `fk_post_likes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `post_likes`
--

LOCK TABLES `post_likes` WRITE;
/*!40000 ALTER TABLE `post_likes` DISABLE KEYS */;
INSERT INTO `post_likes` VALUES (3,4,18,'2026-08-06 11:33:15'),(4,5,20,'2026-08-06 11:34:18'),(5,5,21,'2026-08-06 11:34:19'),(6,5,22,'2026-08-06 11:34:20'),(7,5,23,'2026-08-06 11:34:20'),(8,5,24,'2026-08-06 11:34:21'),(9,5,25,'2026-08-06 11:34:22'),(10,5,26,'2026-08-06 11:34:22'),(11,5,27,'2026-08-06 11:34:23'),(12,5,28,'2026-08-06 11:34:23'),(13,5,29,'2026-08-06 11:34:24');
/*!40000 ALTER TABLE `post_likes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `post_medias`
--

DROP TABLE IF EXISTS `post_medias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `post_medias` (
  `media_id` bigint NOT NULL AUTO_INCREMENT,
  `post_id` bigint NOT NULL,
  `media_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'IMAGE, VIDEO, CODE_SNIPPET',
  `media_url` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'S3 ì£¼ì†Œ ë˜ëŠ” ì½”ë“œ ì›ë¬¸',
  `display_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`media_id`),
  KEY `idx_post_medias_post` (`post_id`),
  CONSTRAINT `fk_post_medias_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`post_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `post_medias`
--

LOCK TABLES `post_medias` WRITE;
/*!40000 ALTER TABLE `post_medias` DISABLE KEYS */;
INSERT INTO `post_medias` VALUES (1,6,'IMAGE','http://localhost:9000/helloworld/2026/08/f8d8a5d9-74d9-4e9c-b6e4-07dc3d41ed50.png',0,'2026-08-06 17:20:41');
/*!40000 ALTER TABLE `post_medias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `post_tags`
--

DROP TABLE IF EXISTS `post_tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `post_tags` (
  `post_tag_id` bigint NOT NULL AUTO_INCREMENT,
  `post_id` bigint NOT NULL,
  `tag_id` bigint NOT NULL,
  PRIMARY KEY (`post_tag_id`),
  UNIQUE KEY `uk_post_tags` (`post_id`,`tag_id`),
  KEY `idx_post_tags_tag` (`tag_id`),
  CONSTRAINT `fk_post_tags_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`post_id`),
  CONSTRAINT `fk_post_tags_tag` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`tag_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `post_tags`
--

LOCK TABLES `post_tags` WRITE;
/*!40000 ALTER TABLE `post_tags` DISABLE KEYS */;
INSERT INTO `post_tags` VALUES (1,2,1),(2,2,2),(3,3,3),(4,4,4),(5,5,5);
/*!40000 ALTER TABLE `post_tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `posts`
--

DROP TABLE IF EXISTS `posts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `posts` (
  `post_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL COMMENT 'ìž‘ì„±ìž',
  `post_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'PROJECT, CARD_NEWS',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Markdown',
  `thumbnail_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `github_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'GitHub Repository URL (PROJECT ê²Œì‹œë¬¼)',
  `project_link` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'iframe ì‹œì—° URL (= ë°°í¬ deploy_url)',
  `ai_summary` text COLLATE utf8mb4_unicode_ci COMMENT 'AI ë˜ëŠ” ì‚¬ìš©ìž ìž‘ì„± í”„ë¡œì íŠ¸ ìš”ì•½',
  `view_count` int NOT NULL DEFAULT '0',
  `like_count` int NOT NULL DEFAULT '0' COMMENT 'Redis ì •ë³¸ì˜ ë°±ì—… ìºì‹œ',
  `comment_count` int NOT NULL DEFAULT '0',
  `is_public` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`post_id`),
  KEY `idx_posts_user` (`user_id`),
  KEY `idx_posts_created` (`created_at`),
  FULLTEXT KEY `ft_posts_content` (`content`) /*!50100 WITH PARSER `ngram` */ ,
  CONSTRAINT `fk_posts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `posts`
--

LOCK TABLES `posts` WRITE;
/*!40000 ALTER TABLE `posts` DISABLE KEYS */;
INSERT INTO `posts` VALUES (1,13,'PROJECT','aaaa',NULL,'https://github.com/devplay/hello-world-frontend',NULL,NULL,0,0,0,1,'2026-08-05 15:29:30','2026-08-05 15:29:30'),(2,15,'PROJECT','post for matched_stacks badge test',NULL,NULL,NULL,NULL,3,0,0,1,'2026-08-05 17:47:05','2026-08-05 23:04:24'),(3,16,'PROJECT','post for comment feature test',NULL,NULL,NULL,NULL,0,0,1,1,'2026-08-05 23:20:08','2026-08-05 23:20:15'),(4,17,'PROJECT','post for comment e2e pagination test',NULL,NULL,NULL,NULL,4,0,7,1,'2026-08-05 23:38:05','2026-08-06 11:33:15'),(5,19,'PROJECT','post for achievement badge demo',NULL,NULL,NULL,NULL,1,0,0,1,'2026-08-06 11:34:06','2026-08-06 11:34:24'),(6,4,'CARD_NEWS','adfasdf',NULL,NULL,NULL,NULL,56,0,0,1,'2026-08-06 17:20:41','2026-08-07 14:45:05');
/*!40000 ALTER TABLE `posts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `search_histories`
--

DROP TABLE IF EXISTS `search_histories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `search_histories` (
  `search_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `keyword` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `search_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ALL' COMMENT 'ALL, POST, USER, TECH_STACK',
  `searched_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`search_id`),
  UNIQUE KEY `uk_search_histories` (`user_id`,`keyword`,`search_type`),
  KEY `idx_search_histories_user` (`user_id`,`searched_at`),
  CONSTRAINT `fk_search_histories_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=72 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `search_histories`
--

LOCK TABLES `search_histories` WRITE;
/*!40000 ALTER TABLE `search_histories` DISABLE KEYS */;
INSERT INTO `search_histories` VALUES (1,8,'aa','ALL','2026-08-05 11:44:22'),(4,8,'aa','POST','2026-08-05 11:07:27'),(5,8,'aa','USER','2026-08-05 11:07:27'),(46,13,'aaa','ALL','2026-08-05 15:07:40'),(47,13,'aaaa','ALL','2026-08-05 15:26:06'),(54,4,'aa','ALL','2026-08-05 17:20:03'),(55,4,'aa','POST','2026-08-05 17:27:08'),(56,4,'aa','USER','2026-08-05 15:51:31'),(63,15,'MatchedStacksProbe9576','TECH_STACK','2026-08-05 17:47:12'),(64,15,'MatchedStacksProbe9576','POST','2026-08-05 17:47:23'),(65,15,'MatchedStacksProbe9576','ALL','2026-08-05 17:47:23'),(66,4,'post','ALL','2026-08-05 23:04:26'),(67,4,'post','TECH_STACK','2026-08-05 23:03:52'),(69,4,'post','USER','2026-08-05 23:03:54');
/*!40000 ALTER TABLE `search_histories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tags`
--

DROP TABLE IF EXISTS `tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tags` (
  `tag_id` bigint NOT NULL AUTO_INCREMENT,
  `tag_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'TECH, POSITION, DOMAIN',
  `tag_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`tag_id`),
  UNIQUE KEY `uk_tags_name` (`tag_name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tags`
--

LOCK TABLES `tags` WRITE;
/*!40000 ALTER TABLE `tags` DISABLE KEYS */;
INSERT INTO `tags` VALUES (1,'TECH','MatchedStacksProbe9576'),(2,'TECH','OtherTag'),(3,'TECH','CommentTest'),(4,'TECH','E2E'),(5,'TECH','Demo');
/*!40000 ALTER TABLE `tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tech_stack_cards`
--

DROP TABLE IF EXISTS `tech_stack_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tech_stack_cards` (
  `card_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `tech_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `proficiency` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'ì´ˆê¸‰/ì¤‘ê¸‰/ê³ ê¸‰',
  `usage_count` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`card_id`),
  KEY `idx_tech_stack_cards_user` (`user_id`),
  CONSTRAINT `fk_tech_stack_cards_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tech_stack_cards`
--

LOCK TABLES `tech_stack_cards` WRITE;
/*!40000 ALTER TABLE `tech_stack_cards` DISABLE KEYS */;
/*!40000 ALTER TABLE `tech_stack_cards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_badges`
--

DROP TABLE IF EXISTS `user_badges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_badges` (
  `badge_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `badge_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `badge_color` varchar(7) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#FFFFFF',
  `acquired_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`badge_id`),
  KEY `idx_user_badges_user` (`user_id`),
  CONSTRAINT `fk_user_badges_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_badges`
--

LOCK TABLES `user_badges` WRITE;
/*!40000 ALTER TABLE `user_badges` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_badges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_interests`
--

DROP TABLE IF EXISTS `user_interests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_interests` (
  `interest_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `tag_id` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`interest_id`),
  UNIQUE KEY `uk_user_interests` (`user_id`,`tag_id`),
  KEY `idx_user_interests_tag` (`tag_id`),
  CONSTRAINT `fk_user_interests_tag` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`tag_id`),
  CONSTRAINT `fk_user_interests_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_interests`
--

LOCK TABLES `user_interests` WRITE;
/*!40000 ALTER TABLE `user_interests` DISABLE KEYS */;
INSERT INTO `user_interests` VALUES (6,4,1,'2026-08-07 16:25:25'),(7,4,2,'2026-08-07 16:25:25');
/*!40000 ALTER TABLE `user_interests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` bigint NOT NULL AUTO_INCREMENT,
  `auth_provider` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'LOCAL, GOOGLE',
  `social_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `login_id` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ì•”í˜¸í™” ì €ìž¥',
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nickname` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ë‹‰ë„¤ìž„ (í”„ë¡œí•„ ìƒì„± ë‹¨ê³„ì—ì„œ ì„¤ì •, ê²€ìƒ‰ ëŒ€ìƒ). UNIQUE ìœ ì§€',
  `profile_image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `introduce` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'í•œì¤„ì†Œê°œ (í”„ë¡œí•„ ìƒì„± ë‹¨ê³„ì—ì„œ ì„¤ì •)',
  `github_username` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ìž”ë”” ì—°ë™ìš©',
  `role` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'USER',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_users_social_id` (`social_id`),
  UNIQUE KEY `uk_users_login_id` (`login_id`),
  UNIQUE KEY `uk_users_nickname` (`nickname`),
  UNIQUE KEY `uk_users_github_username` (`github_username`),
  UNIQUE KEY `uk_users_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=34 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'LOCAL',NULL,NULL,'$2a$10$ONothccw9PGU3a3DzMblW.GpBY7kCIMsvv3jLamuZwCI8iOvi/YYG','chattest-a@example.com',NULL,NULL,NULL,NULL,'USER','2026-07-31 17:32:08','2026-07-31 17:32:08'),(2,'LOCAL',NULL,NULL,'$2a$10$JOWEN273AqQ.reb6JMMB7uqh79KtrYJHtX7f07gcFhdbSQkY6fWDy','chattest-b@example.com',NULL,NULL,NULL,NULL,'USER','2026-07-31 17:32:09','2026-07-31 17:32:09'),(3,'LOCAL',NULL,NULL,'$2a$10$Qh8wmMUBZkK7EKR5Iva9LeecH4U.pd2PwRkOnpcf0De77fOGjebje','123@123',NULL,NULL,NULL,NULL,'USER','2026-07-31 17:33:35','2026-07-31 17:33:35'),(4,'GOOGLE','115477966905027504381',NULL,NULL,'bong8sky@gmail.com','0민',NULL,'ㅎㅇㅎㅇ',NULL,'USER','2026-08-03 14:21:30','2026-08-07 16:25:25'),(5,'LOCAL',NULL,NULL,'$2a$10$KpV2yrdKOUPJgzEdrZZlQ.WlvSFRu7f1xvBiNZT/d2pVN8XvBOHca','asdf@asdf','asdf',NULL,'asdfasdf',NULL,'USER','2026-08-03 14:22:33','2026-08-03 14:22:47'),(6,'LOCAL',NULL,NULL,'$2a$10$kLN3/c.uDls0dO5kLoqX6O54gzA4wOeGrcJxfBhaIOvjDLNzrX9rG','chat-me@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-03 16:20:02','2026-08-03 16:20:02'),(7,'LOCAL',NULL,NULL,'$2a$10$nQuv/RftPmDaMVFmeTaqK.K/gPkyIsL6N4j2S93z8v9gUvUmOYzua','chat-you@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-03 16:20:28','2026-08-03 16:20:28'),(8,'LOCAL',NULL,NULL,'$2a$10$cXvGa5ik3mpOUW2do9Z1kOagGJa3s6SGzhD5chDmeU03K78B7QzdW','verify-read-a@test.com','minio-test-a','http://localhost:9000/helloworld/2026/08/0bf0620f-4abf-4b13-a163-e8c46e17ce6a.png',NULL,NULL,'USER','2026-08-04 13:30:26','2026-08-04 16:49:06'),(9,'LOCAL',NULL,NULL,'$2a$10$G4GMPrGPyG6GOcIC6JpFNeE/giKNPA9eygeyjUp8Q0UDLt6ojQAyy','verify-read-b@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-04 13:30:26','2026-08-04 13:30:26'),(10,'LOCAL',NULL,NULL,'$2a$10$TWFjLgY0lmDwNvwhTSVHm.pHfuk2/P/qmQUyXcNcC5s4IcLe8M/p.','verify-read-c@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-04 13:52:35','2026-08-04 13:52:35'),(11,'LOCAL',NULL,NULL,'$2a$10$PTnaWqxfjngr.TFrs9S8AewW6RcXzRKkHf39.pIO4lDJImBWhO2K.','zzz@zzz',NULL,NULL,NULL,NULL,'USER','2026-08-04 16:52:37','2026-08-04 16:52:37'),(12,'LOCAL',NULL,NULL,'$2a$10$DMQH47lTQb9VxKDJf8hhu.FJh6XmQ864g/0d6tKrnYn6WCn4dTln6','12@12','ㅁㅁ',NULL,'ㅁㅁ',NULL,'USER','2026-08-05 08:56:43','2026-08-05 09:54:52'),(13,'LOCAL',NULL,NULL,'$2a$10$s6./8A9wAAX1Qhk.E1s//u1sAckBaqrpE3pfMYo/Kf0jluYzLN9Pi','aaaa@aaaa','aaaa',NULL,NULL,NULL,'USER','2026-08-05 10:49:28','2026-08-05 10:49:36'),(14,'LOCAL',NULL,NULL,'$2a$10$upVvlfBMDTEktfm.B4yhFOQbmeVgpHxu3S89loTlkS7r75K8.kLlu','s@s','ss',NULL,NULL,NULL,'USER','2026-08-05 10:56:12','2026-08-05 10:56:18'),(15,'LOCAL',NULL,NULL,'$2a$10$qEJ2gvAOfxuMS.lyE88lTOnqz71fshE.VuMlZ6djAc8tYL2anAwsS','msearch_test_1785919549@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-05 17:45:49','2026-08-05 17:45:49'),(16,'LOCAL',NULL,NULL,'$2a$10$8J5K/RkL0OTdQYyksLdOVOTcZEoi1ft3QEla9DaDvQXAaWvRmcf5G','comment_test_1785939599@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-05 23:20:00','2026-08-05 23:20:00'),(17,'LOCAL',NULL,NULL,'$2a$10$WzROWLnOmWnBGynErmCmeulo/DlRLtiYiIeixNYXvL3Tkw1.YuORS','comment_e2e_1785940685@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-05 23:38:05','2026-08-05 23:38:05'),(18,'LOCAL',NULL,NULL,'$2a$10$IEuK1CGfQa862DmAUa4u7OHfvewKmomZbPpwmupaIr6GUdLX8sxqC','github_test_1785974336@test.com','test',NULL,NULL,NULL,'USER','2026-08-06 08:58:56','2026-08-06 10:54:31'),(19,'LOCAL',NULL,NULL,'$2a$10$Vy4DO96/pEDxv1BdtrM9deCb9lWacIMyZpBl2crZfiCmv0Nlg5Lh2','achievement_test_1785983622@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:33:42','2026-08-06 11:33:42'),(20,'LOCAL',NULL,NULL,'$2a$10$VlmWfPfXeAayWRDmvQhrG.Q7unExVb7TyFwWl74NoT2y5SzyehRfe','liker1_1785983658@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:18','2026-08-06 11:34:18'),(21,'LOCAL',NULL,NULL,'$2a$10$mpK2nQm1KDHULT4oWvHI9uvNq2lexPhDTJPj8.wDyEyMfXpmDJSUy','liker2_1785983659@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:19','2026-08-06 11:34:19'),(22,'LOCAL',NULL,NULL,'$2a$10$dzVjW7N9tUWjXNogyTZ//ujey2E5gvHUlEZKkZSVWy/.m3K.2St6m','liker3_1785983659@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:20','2026-08-06 11:34:20'),(23,'LOCAL',NULL,NULL,'$2a$10$6vLs01HahJeoTNIu5CtV7O8hFV.XZ22cQQDXFfNfMvBYNbY5sOlsu','liker4_1785983660@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:20','2026-08-06 11:34:20'),(24,'LOCAL',NULL,NULL,'$2a$10$aHAvpE3JB39aettz9mYP1.OY5wd4tza6Pya.uv0D0.8b7v.NEOhs6','liker5_1785983661@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:21','2026-08-06 11:34:21'),(25,'LOCAL',NULL,NULL,'$2a$10$IaNP3S5jFowwkNQE9qPPWeonQe3vS7U8/hFSC3X7qqb09LxMi9ABi','liker6_1785983661@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:21','2026-08-06 11:34:21'),(26,'LOCAL',NULL,NULL,'$2a$10$oeb5u.VHVqmHVH4ACZMPUuAU.Po7BkgA4CmTP21Qch3RHSgSBQRBa','liker7_1785983662@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:22','2026-08-06 11:34:22'),(27,'LOCAL',NULL,NULL,'$2a$10$Gn0xWjbnvkdbY/0mldOn8u9085cB81NkyXuCBd4o2.l9ADmY7Cz2m','liker8_1785983663@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:23','2026-08-06 11:34:23'),(28,'LOCAL',NULL,NULL,'$2a$10$gepa2fr94ifcukBaGzN2ke3yT7Qc8H3mQpr28wxa3G5.WmlIHrvwu','liker9_1785983663@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:23','2026-08-06 11:34:23'),(29,'LOCAL',NULL,NULL,'$2a$10$crdvRR3P1RYTE5hdvvisZuaSwRV0hUPs3yV6W1Z4aqAI/KnH05P4C','liker10_1785983664@test.com',NULL,NULL,NULL,NULL,'USER','2026-08-06 11:34:24','2026-08-06 11:34:24'),(31,'LOCAL',NULL,NULL,'$2a$10$FyQ9nhiUg0HrDhw1ybABguf9fnDFGA0WgBBzeNiKPxOF29T3MZYb2','a@a','aa',NULL,'',NULL,'USER','2026-08-07 12:04:17','2026-08-07 12:04:46'),(32,'LOCAL',NULL,NULL,'$2a$10$RnfOye9.M2JDvMOkWCb02OyLjEfKtv9YY09hfkhOjrtlY2oIC0i3K','b@b','bb',NULL,'',NULL,'USER','2026-08-07 12:23:20','2026-08-07 12:23:32'),(33,'LOCAL',NULL,NULL,'$2a$10$ZFry.1Ah6F.jnA/PV2NR4ujauGpcmiUBNh1mgDGq9GBtSg.z77k82','c@c','cc',NULL,'',NULL,'USER','2026-08-07 12:38:46','2026-08-07 12:38:54');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'helloworld'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-08-10 11:49:02
