
-- Inventory quantities cannot be negative.
ALTER TABLE inventories
ADD CONSTRAINT inventories_quantity_available_nonnegative
CHECK (quantity_available >= 0);

-- Cart item quantities must be positive.
ALTER TABLE cart_items
ADD CONSTRAINT cart_items_quantity_positive
CHECK (quantity > 0);

-- Inventory movement quantities must be positive.
ALTER TABLE inventory_movements
ADD CONSTRAINT inventory_movements_quantity_positive
CHECK (quantity > 0);

-- A cart must belong to either a customer or a guest.
ALTER TABLE carts
ADD CONSTRAINT carts_owner_required
CHECK (
    (customer_id IS NOT NULL AND guest_token IS NULL)
    OR
    (customer_id IS NULL AND guest_token IS NOT NULL)
);

-- One active cart per customer.
CREATE UNIQUE INDEX carts_one_active_per_customer
ON carts (customer_id)
WHERE customer_id IS NOT NULL AND status = 'ACTIVE';

-- One primary image per product.
CREATE UNIQUE INDEX product_images_one_primary_per_product
ON product_images (product_id)
WHERE is_primary = TRUE;

-- Case-insensitive customer email uniqueness.
CREATE UNIQUE INDEX customers_email_lower_unique
ON customers (LOWER(email));

-- Store settings must contain at most one record.
ALTER TABLE store_settings
ADD CONSTRAINT store_settings_singleton
CHECK (setting_id = '00000000-0000-0000-0000-000000000001');
