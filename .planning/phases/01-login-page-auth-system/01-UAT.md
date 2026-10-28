---
status: testing
phase: 01-login-page-auth-system
started: 2026-10-29T00:24:00Z
updated: 2026-10-29T00:24:00Z
---

## Current Test

number: 1
name: Page Load & Visual Branding
expected: |
  Navigate to http://localhost:5173/login.
  You see the "Campus Connect" header and the "Campus Atlas · Teal & Sky" split view on desktop:
  - Left panel: Illustrated campus atlas map with paths, buildings, destination pins ("Study", "Clubs", "Events", "Conversations"), and "Your campus. Your community." headline.
  - Right card: Form with "Create your account" or "Sign in to your account".
awaiting: user response

## Tests

### 1. Page Load & Visual Branding
expected: |
  Navigate to http://localhost:5173/login.
  You see the "Campus Connect" header and the "Campus Atlas · Teal & Sky" split view on desktop:
  - Left panel: Illustrated campus atlas map with paths, buildings, destination pins ("Study", "Clubs", "Events", "Conversations"), and "Your campus. Your community." headline.
  - Right card: Form with "Create your account" or "Sign in to your account".
result: pending

### 2. Form Alignment & Field Cleanliness
expected: |
  Inspect the input fields and layout:
  - Input fields ("Full name", "College email", "Department", "Password", "Confirm password") have uniform 48px height and clean padding without decorative interior icons.
  - "Role on Campus" selector is completely removed (users never choose a role).
  - Quick demo pre-fill buttons are completely removed.
result: pending

### 3. Password Visibility Toggle
expected: |
  Enter a password in the Password field.
  Click the eye icon button on the right edge of the input.
  The password text toggles between masked dots and readable plain text.
result: pending

### 4. Mode Toggle (Sign In <-> Create Account)
expected: |
  Click the "Sign in" or "Create an account" switch button below the submit button.
  The form seamlessly toggles between Register mode (showing Name, Department, Confirm password, Terms checkbox) and Login mode (showing Email and Password only).
result: pending

### 5. Google Sign-In Button Alignment & Placement
expected: |
  Look at the bottom of the form card:
  - The Google Sign-In button is positioned at the very bottom, below the main submit button and the switch prompt.
  - An "or" divider sits cleanly above it.
  - The button is full width (48px tall) with the official 4-color Google vector mark, displaying "Continue with Google" (in Sign In mode) or "Sign up with Google" (in Register mode).
result: pending

### 6. Google Sign-In OAuth Flow
expected: |
  Click the "Continue with Google" button.
  The button updates to "Redirecting to Google..." and initiates the OAuth 2.0 PKCE flow, opening Google's sign-in consent screen.
result: pending

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0

## Gaps

[none yet]

