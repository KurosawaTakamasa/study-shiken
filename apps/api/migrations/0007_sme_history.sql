CREATE TABLE IF NOT EXISTS SmeHistory (
  userId TEXT NOT NULL,
  eventId TEXT NOT NULL,
  questionId TEXT NOT NULL,
  correct INTEGER NOT NULL CHECK (correct IN (0,1)),
  answeredAt TEXT NOT NULL,
  PRIMARY KEY (userId,eventId)
);
CREATE INDEX IF NOT EXISTS sme_history_question ON SmeHistory(userId,questionId,answeredAt);
