-- Add named PDF attachments without changing existing resources or files.
CREATE TABLE IF NOT EXISTS tml_resource_attachments (
 resource_id BIGINT UNSIGNED NOT NULL,
 media_id BIGINT UNSIGNED NOT NULL,
 label VARCHAR(200) NOT NULL,
 sort_order INT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY (resource_id,media_id),
 INDEX idx_attachment_media (media_id),
 FOREIGN KEY (resource_id) REFERENCES tml_resources(id) ON DELETE CASCADE,
 FOREIGN KEY (media_id) REFERENCES tml_media(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
