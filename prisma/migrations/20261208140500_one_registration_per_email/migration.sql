-- One registration per email per event
CREATE UNIQUE INDEX "Registration_eventId_email_key" ON "Registration"("eventId", "email");
