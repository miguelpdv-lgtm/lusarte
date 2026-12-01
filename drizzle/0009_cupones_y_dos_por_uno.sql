CREATE TABLE IF NOT EXISTS `coupons` (
	`code` varchar(32) NOT NULL,
	`kind` varchar(16) NOT NULL,
	`amount` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`redeemed_at` timestamp,
	`order_code` varchar(20),
	CONSTRAINT `coupons_code` PRIMARY KEY(`code`)
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `coupon_code` varchar(32);--> statement-breakpoint
ALTER TABLE `orders` ADD `coupon_discount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `two_for_one` boolean DEFAULT false NOT NULL;