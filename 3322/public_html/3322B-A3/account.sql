CREATE TABLE `account` (
  `id` smallint NOT NULL AUTO_INCREMENT,
  `useremail` varchar(60) NOT NULL,
  `password` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_useremail` (`useremail`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
