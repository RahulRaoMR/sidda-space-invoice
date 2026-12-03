CREATE TABLE "organization_details" (
  "id" INTEGER NOT NULL DEFAULT 1 PRIMARY KEY CHECK ("id" = 1),
  "name" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "gstin" TEXT NOT NULL,
  "msme" TEXT NOT NULL,
  "website" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 0
);

INSERT INTO "organization_details" ("name", "address", "email", "phone", "gstin", "msme", "website")
VALUES (
  'Sidda Space',
  'Gowru, # 244A, 34th A Cross Rd, 6th Main, 4th Block, Jayanagar, Bengaluru, Karnataka 560011, India',
  'Bizz@siddaspace.com',
  '+91 6364309878',
  '29CASPB7308A1ZT',
  'UDYAM-KR-03-0356630',
  'www.siddaspace.com'
);
