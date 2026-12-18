CREATE TYPE "ReservationStatus" AS ENUM (
  'PENDING',
  'CONFIRMED',
  'READY_FOR_COLLECTION',
  'COMPLETED',
  'CANCELLED'
);

CREATE TABLE "medicines" (
  "id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "generic" VARCHAR(160),
  "category" VARCHAR(80) NOT NULL,
  "description" VARCHAR(500) NOT NULL,
  "form" VARCHAR(120) NOT NULL,
  "image" VARCHAR(40) NOT NULL DEFAULT 'tablet',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "medicines_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "inventory_listings" (
  "id" UUID NOT NULL,
  "pharmacyProfileId" UUID NOT NULL,
  "medicineId" UUID NOT NULL,
  "price" INTEGER NOT NULL,
  "quantity" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "inventory_listings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "reservations" (
  "id" UUID NOT NULL,
  "patientId" UUID NOT NULL,
  "listingId" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "status" "ReservationStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "reservations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "medicines_name_form_key" ON "medicines"("name", "form");
CREATE INDEX "medicines_category_idx" ON "medicines"("category");
CREATE UNIQUE INDEX "inventory_listings_pharmacyProfileId_medicineId_key" ON "inventory_listings"("pharmacyProfileId", "medicineId");
CREATE INDEX "inventory_listings_medicineId_isActive_idx" ON "inventory_listings"("medicineId", "isActive");
CREATE INDEX "inventory_listings_pharmacyProfileId_isActive_idx" ON "inventory_listings"("pharmacyProfileId", "isActive");
CREATE INDEX "reservations_patientId_createdAt_idx" ON "reservations"("patientId", "createdAt");
CREATE INDEX "reservations_listingId_status_idx" ON "reservations"("listingId", "status");
CREATE INDEX "reservations_createdAt_idx" ON "reservations"("createdAt");

ALTER TABLE "inventory_listings" ADD CONSTRAINT "inventory_listings_pharmacyProfileId_fkey"
  FOREIGN KEY ("pharmacyProfileId") REFERENCES "pharmacy_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inventory_listings" ADD CONSTRAINT "inventory_listings_medicineId_fkey"
  FOREIGN KEY ("medicineId") REFERENCES "medicines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_listingId_fkey"
  FOREIGN KEY ("listingId") REFERENCES "inventory_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
