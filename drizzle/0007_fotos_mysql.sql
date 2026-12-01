CREATE TABLE IF NOT EXISTS `media_files` (
	`file` varchar(200) NOT NULL,
	`data` mediumblob NOT NULL,
	CONSTRAINT `media_files_file` PRIMARY KEY(`file`)
);
