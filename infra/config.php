<?php
// Deployment configuration for unmodified Easy!Appointments 1.6.1.
define('BEAUTY_BASE_URL', rtrim(getenv('BEAUTY_BASE_URL') ?: 'http://localhost:8080', '/'));
define('BEAUTY_DB_HOST', getenv('DB_HOST') ?: 'db');
define('BEAUTY_DB_NAME', getenv('DB_NAME') ?: 'easyappointments');
define('BEAUTY_DB_USER', getenv('DB_USER') ?: 'beauty');
define('BEAUTY_DB_PASSWORD', getenv('DB_PASSWORD') ?: '');
class Config
{
    const BASE_URL = BEAUTY_BASE_URL;
    const LANGUAGE = 'italian';
    const DEBUG_MODE = false;
    const DB_HOST = BEAUTY_DB_HOST;
    const DB_NAME = BEAUTY_DB_NAME;
    const DB_USERNAME = BEAUTY_DB_USER;
    const DB_PASSWORD = BEAUTY_DB_PASSWORD;
}
