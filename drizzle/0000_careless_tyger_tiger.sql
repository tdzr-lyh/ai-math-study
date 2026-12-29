CREATE TABLE `progress` (
	`owner` text NOT NULL,
	`field` text NOT NULL,
	`value` text NOT NULL,
	`changed` integer NOT NULL,
	PRIMARY KEY(`owner`, `field`)
);
