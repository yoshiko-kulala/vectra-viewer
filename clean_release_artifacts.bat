@echo off
setlocal
cd /d "%~dp0"

if exist dist rmdir /s /q dist
if exist test-results rmdir /s /q test-results
if exist playwright-report rmdir /s /q playwright-report
if exist coverage rmdir /s /q coverage

echo Removed: dist test-results playwright-report coverage
