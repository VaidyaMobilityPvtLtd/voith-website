-- Runs once, when the Postgres volume is first created.
-- A separate database for the server's automated tests (wiped between tests).
CREATE DATABASE voith_cms_test OWNER voith;
